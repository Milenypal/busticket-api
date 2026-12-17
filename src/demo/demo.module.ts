import {BadGatewayException, Body, UnauthorizedException, Controller, Get, Header, Module, Post} from '@nestjs/common';
import {ApiExcludeController} from '@nestjs/swagger';
import {IsOptional, IsString, Length} from 'class-validator';
import {PAGINA_DEMO} from './pagina';

export class TokenDemoDto {
  @IsOptional() @IsString() @Length(1, 100) clientId?: string;
  @IsString() @Length(1, 200) clientSecret!: string;
}

/**
 * Página de demostración: muestra el estado del sistema y recorre el flujo de venta
 * (token de Keycloak, viajes, asientos, pasajero, reserva, pago y comprobante).
 * El token se pide desde el servidor para no depender de CORS en Keycloak; el secreto
 * lo escribe la persona que hace la demostración y no se guarda.
 */
@ApiExcludeController()
@Controller('demo')
export class DemoController {
  @Get() @Header('Content-Type', 'text/html; charset=utf-8') @Header('Cache-Control', 'no-store')
  pagina() { return PAGINA_DEMO; }

  @Post('token')
  async token(@Body() d: TokenDemoDto) {
    const jwks = process.env.OIDC_JWKS_URL || '';
    const url = jwks.replace(/\/certs$/, '/token');
    if (!url.endsWith('/token')) throw new BadGatewayException('Keycloak no está configurado.');
    const r = await fetch(url, {
      method: 'POST',
      headers: {'Content-Type': 'application/x-www-form-urlencoded'},
      body: new URLSearchParams({grant_type: 'client_credentials', client_id: d.clientId || 'taquilla-demo', client_secret: d.clientSecret}),
    }).catch(() => undefined);
    if (!r) throw new BadGatewayException('Keycloak no respondió.');
    const datos = await r.json().catch(() => ({})) as {access_token?: string; expires_in?: number; error_description?: string};
    if (r.status === 400 || r.status === 401) throw new UnauthorizedException('Secreto de la taquilla incorrecto.');
    if (!r.ok || !datos.access_token) throw new BadGatewayException(datos.error_description || 'Credenciales rechazadas por Keycloak.');
    return {access_token: datos.access_token, expires_in: datos.expires_in};
  }
}

@Module({controllers: [DemoController]})
export class DemoModule {}
