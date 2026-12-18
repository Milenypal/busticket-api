import {CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException} from '@nestjs/common';
import {createRemoteJWKSet, jwtVerify} from 'jose';
import {required} from '../config/env';
import {SesionService} from './sesion.service';

/**
 * Valida el JWT emitido por el proveedor de identidad (Keycloak, OpenID Connect):
 * firma RS256 con las claves publicadas (JWKS), emisor, audiencia y rol "taquilla".
 * El token llega como Bearer (request.http, Postman) o desde la sesión del panel (cookie),
 * en cuyo caso se toma de Redis y se renueva automáticamente si está por vencer.
 */
@Injectable()
export class OperadorGuard implements CanActivate {
  private issuer = required('OIDC_ISSUER');
  private keys = createRemoteJWKSet(new URL(process.env.OIDC_JWKS_URL || this.issuer + '/protocol/openid-connect/certs'));
  constructor(private sesiones: SesionService) {}
  async canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest();
    let match = /^Bearer ([^ ]+)$/.exec(req.headers.authorization || '');
    const idSesion = this.sesiones.leerCookie(req.headers.cookie);
    if (!match && idSesion) match = ['', (await this.sesiones.obtener(idSesion)).accessToken] as unknown as RegExpExecArray;
    if (!match) throw new UnauthorizedException('Se requiere un token de taquilla.');
    let claims;
    try {
      claims = (await jwtVerify(match[1], this.keys, {issuer: this.issuer, audience: required('OIDC_AUDIENCE'), algorithms: ['RS256']})).payload;
    } catch { throw new UnauthorizedException('Token inválido o vencido.'); }
    const roles = (claims.realm_access as {roles?: string[]} | undefined)?.roles ?? [];
    if (!claims.sub || !roles.includes('taquilla')) throw new ForbiddenException('Se requiere el rol taquilla.');
    req.operador = claims.sub;
    return true;
  }
}
