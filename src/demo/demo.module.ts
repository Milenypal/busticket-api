import {Controller, Get, Header, Module} from '@nestjs/common';
import {ApiExcludeController} from '@nestjs/swagger';
import {PAGINA_DEMO} from './pagina';

/**
 * Panel de taquilla: muestra el estado del sistema y recorre el flujo de venta
 * (sesión con Keycloak, viajes, asientos, pasajero, reserva, pago y comprobante).
 * La página no maneja secretos ni tokens: usa la cookie de sesión del backend (/api/auth).
 */
@ApiExcludeController()
@Controller('demo')
export class DemoController {
  @Get() @Header('Content-Type', 'text/html; charset=utf-8') @Header('Cache-Control', 'no-store')
  pagina() { return PAGINA_DEMO; }
}

@Module({controllers: [DemoController]})
export class DemoModule {}
