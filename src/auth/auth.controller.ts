import {Controller, Get, Post, Query, Req, Res, UnauthorizedException} from '@nestjs/common';
import {ApiExcludeEndpoint, ApiTags} from '@nestjs/swagger';
import type {Request, Response} from 'express';
import {SesionService} from './sesion.service';

/** Inicio y cierre de sesión de los taquilleros con la pantalla de login de Keycloak. */
@ApiTags('Autenticación (sesión)')
@Controller('auth')
export class AuthController {
  constructor(private sesiones: SesionService) {}

  private opciones(maxAgeMs?: number) {
    return {httpOnly: true, sameSite: 'lax' as const, secure: this.sesiones.seguro, path: '/api', ...(maxAgeMs ? {maxAge: maxAgeMs} : {})};
  }

  /** Redirige a la pantalla de login de Keycloak. */
  @Get('login')
  async login(@Res() res: Response) {
    const {state, url} = await this.sesiones.iniciarLogin();
    res.cookie('bt_login', state, this.opciones(300_000));
    res.redirect(url);
  }

  /** Keycloak vuelve aquí con el código; se crea la sesión y se vuelve al panel. */
  @ApiExcludeEndpoint()
  @Get('callback')
  async callback(@Query('code') code: string, @Query('state') state: string, @Req() req: Request, @Res() res: Response) {
    let id: string;
    try {
      id = await this.sesiones.completarLogin(code, state, this.sesiones.leerCookie(req.headers.cookie, 'bt_login'));
    } catch (e) {
      // El intento venció (más de 5 min en la pantalla de Keycloak) o no coincide: se vuelve al panel con un aviso.
      if (!(e instanceof UnauthorizedException)) throw e;
      res.clearCookie('bt_login', this.opciones());
      return res.redirect(this.sesiones.panelUrl + '?login=reintentar');
    }
    res.clearCookie('bt_login', this.opciones());
    res.cookie(this.sesiones.cookie, id, this.opciones(12 * 3600_000));
    res.redirect(this.sesiones.panelUrl);
  }

  /** Datos de la sesión actual; renueva el token si está por vencer. Nunca devuelve tokens. */
  @Get('sesion')
  async sesion(@Req() req: Request) {
    const s = await this.sesiones.obtener(this.sesiones.leerCookie(req.headers.cookie));
    return {usuario: s.usuario, nombre: s.nombre, rol: 'taquilla', tokenExpira: new Date(s.expira).toISOString(), sesionExpira: new Date(s.refreshExpira).toISOString()};
  }

  /** Renueva el token en ese momento con el refresh_token (para demostrar la renovación). */
  @Post('renovar')
  async renovar(@Req() req: Request) {
    const s = await this.sesiones.obtener(this.sesiones.leerCookie(req.headers.cookie), true);
    return {usuario: s.usuario, tokenExpira: new Date(s.expira).toISOString()};
  }

  /** Cierra la sesión en BusTicket y en Keycloak, y vuelve al panel. */
  @Post('logout')
  async logout(@Req() req: Request, @Res() res: Response) {
    const fin = await this.sesiones.cerrar(this.sesiones.leerCookie(req.headers.cookie));
    res.clearCookie(this.sesiones.cookie, this.opciones());
    res.redirect(303, fin || this.sesiones.panelUrl);
  }
}
