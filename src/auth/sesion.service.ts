import {Inject, Injectable, UnauthorizedException} from '@nestjs/common';
import {createHash, randomBytes} from 'node:crypto';
import {CACHE, Cache} from '../infra/infra.module';
import {required} from '../config/env';

/** Datos de una sesión de taquillero guardados en Redis (nunca se envían al navegador). */
export interface Sesion {
  accessToken: string;
  refreshToken: string;
  idToken: string;
  expira: number;         // vencimiento del access token (ms)
  refreshExpira: number;  // vencimiento del refresh token (ms)
  usuario: string;
  nombre: string;
}

interface RespuestaToken {
  access_token: string; refresh_token: string; id_token?: string;
  expires_in: number; refresh_expires_in: number;
}

const COOKIE = 'bt_sesion';
const RENOVAR_ANTES_MS = 60_000;
const b64url = (b: Buffer) => b.toString('base64url');
const claims = (jwt: string) => JSON.parse(Buffer.from(jwt.split('.')[1], 'base64url').toString()) as Record<string, unknown>;

/**
 * Backend-for-Frontend (BFF) con Keycloak:
 * 1. login(): redirige a la pantalla de Keycloak (Authorization Code + PKCE).
 * 2. callback(): canjea el código con el secreto del cliente, que solo existe en el servidor.
 * 3. Los tokens se guardan en Redis; el navegador solo recibe una cookie HttpOnly con un id aleatorio.
 * 4. obtener(): usa el refresh_token para renovar el access token 60 s antes de que venza.
 * 5. cerrar(): revoca la sesión en Keycloak y borra la sesión de Redis.
 */
@Injectable()
export class SesionService {
  readonly cookie = COOKIE;
  private issuer = required('OIDC_ISSUER');
  private interno = (process.env.OIDC_JWKS_URL || this.issuer + '/protocol/openid-connect/certs').replace(/\/certs$/, '');
  private publica = (process.env.API_PUBLIC_URL || 'http://localhost:' + (process.env.PORT || 3000)).replace(/\/$/, '');
  private clientId = process.env.WEB_CLIENT_ID || 'busticket-web';
  constructor(@Inject(CACHE) private cache: Cache) {}

  get seguro() { return this.publica.startsWith('https://'); }
  get callbackUrl() { return this.publica + '/api/auth/callback'; }
  get panelUrl() { return this.publica + '/api/demo'; }

  /** Paso 1: prepara state, nonce y PKCE, y devuelve la URL de la pantalla de login de Keycloak. */
  async iniciarLogin() {
    const state = b64url(randomBytes(24));
    const verifier = b64url(randomBytes(32));
    const challenge = b64url(createHash('sha256').update(verifier).digest());
    await this.cache.set('login:' + state, verifier, {EX: 300});
    const url = new URL(this.issuer + '/protocol/openid-connect/auth');
    url.search = new URLSearchParams({
      client_id: this.clientId, response_type: 'code', scope: 'openid profile', redirect_uri: this.callbackUrl,
      state, code_challenge: challenge, code_challenge_method: 'S256',
    }).toString();
    return {state, url: url.toString()};
  }

  /** Paso 2: canjea el código por tokens (secreto solo en el backend) y crea la sesión. */
  async completarLogin(code: string, state: string, stateCookie?: string) {
    if (!code || !state || state !== stateCookie) throw new UnauthorizedException('Inicio de sesión inválido.');
    const verifier = await this.cache.get('login:' + state);
    await this.cache.del('login:' + state);
    if (!verifier) throw new UnauthorizedException('El inicio de sesión expiró. Vuelva a intentarlo.');
    const t = await this.token({grant_type: 'authorization_code', code, redirect_uri: this.callbackUrl, code_verifier: verifier});
    const id = b64url(randomBytes(32));
    await this.guardar(id, this.armar(t));
    return id;
  }

  /** Devuelve la sesión vigente; si al access token le quedan menos de 60 s, lo renueva. */
  async obtener(id?: string, forzar = false): Promise<Sesion> {
    if (!id) throw new UnauthorizedException('Inicie sesión.');
    const texto = await this.cache.get('sesion:' + id);
    if (!texto) throw new UnauthorizedException('La sesión terminó. Inicie sesión de nuevo.');
    let s = JSON.parse(texto) as Sesion;
    if (forzar || s.expira - Date.now() < RENOVAR_ANTES_MS) {
      try {
        s = this.armar(await this.token({grant_type: 'refresh_token', refresh_token: s.refreshToken}), s.idToken);
      } catch {
        await this.cache.del('sesion:' + id);
        throw new UnauthorizedException('La sesión expiró en Keycloak. Inicie sesión de nuevo.');
      }
      await this.guardar(id, s);
    }
    return s;
  }

  /** Cierra la sesión en Keycloak (revoca el refresh token) y la borra de Redis. */
  async cerrar(id?: string) {
    if (!id) return undefined;
    const texto = await this.cache.get('sesion:' + id);
    await this.cache.del('sesion:' + id);
    if (!texto) return undefined;
    const s = JSON.parse(texto) as Sesion;
    await fetch(this.interno + '/logout', {method: 'POST', headers: {'Content-Type': 'application/x-www-form-urlencoded'},
      body: new URLSearchParams({client_id: this.clientId, client_secret: required('WEB_CLIENT_SECRET'), refresh_token: s.refreshToken})}).catch(() => undefined);
    const fin = new URL(this.issuer + '/protocol/openid-connect/logout');
    fin.search = new URLSearchParams({id_token_hint: s.idToken, post_logout_redirect_uri: this.panelUrl}).toString();
    return fin.toString();
  }

  /** Lee la cookie de sesión de la cabecera Cookie. */
  leerCookie(header: string | undefined, nombre = COOKIE) {
    for (const parte of (header || '').split(';')) {
      const [k, ...v] = parte.trim().split('=');
      if (k === nombre) return decodeURIComponent(v.join('='));
    }
    return undefined;
  }

  private async token(datos: Record<string, string>): Promise<RespuestaToken> {
    const r = await fetch(this.interno + '/token', {method: 'POST', headers: {'Content-Type': 'application/x-www-form-urlencoded'},
      body: new URLSearchParams({...datos, client_id: this.clientId, client_secret: required('WEB_CLIENT_SECRET')})});
    if (!r.ok) throw new UnauthorizedException('Keycloak rechazó la solicitud de token.');
    return await r.json() as RespuestaToken;
  }

  private armar(t: RespuestaToken, idAnterior = ''): Sesion {
    const c = claims(t.access_token);
    const ahora = Date.now();
    return {
      accessToken: t.access_token, refreshToken: t.refresh_token, idToken: t.id_token || idAnterior,
      expira: ahora + t.expires_in * 1000, refreshExpira: ahora + (t.refresh_expires_in || t.expires_in) * 1000,
      usuario: String(c.preferred_username || c.sub), nombre: String(c.name || c.preferred_username || ''),
    };
  }

  private async guardar(id: string, s: Sesion) {
    const ttl = Math.max(60, Math.ceil((s.refreshExpira - Date.now()) / 1000));
    await this.cache.set('sesion:' + id, JSON.stringify(s), {EX: ttl});
  }
}
