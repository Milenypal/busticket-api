import {ApiBearerAuth, ApiTags} from '@nestjs/swagger';
import {Body, Controller, Get, Param, ParseIntPipe, Patch, Post, UseGuards} from '@nestjs/common';
import {Operador} from '../auth/operador.decorator';
import {OperadorGuard} from '../auth/operador.guard';
import {PagoDto} from './dto/pago.dto';
import {PasajeroDto} from './dto/pasajero.dto';
import {ReservaDto} from './dto/reserva.dto';
import {PasajerosService} from './pasajeros.service';
import {VentasService} from './ventas.service';

/** Operaciones privadas: requieren un JWT de Keycloak con el rol "taquilla". */
@ApiTags('Taquilla (requiere JWT)')
@ApiBearerAuth()
@Controller()
@UseGuards(OperadorGuard)
export class TaquillaController {
  constructor(private pasajeros: PasajerosService, private ventas: VentasService) {}
  @Post('pasajeros') crear(@Operador() op: string, @Body() d: PasajeroDto) { return this.pasajeros.crear(op, d); }
  @Get('pasajeros') listar(@Operador() op: string) { return this.pasajeros.listar(op); }
  @Patch('pasajeros/:id') editar(@Operador() op: string, @Param('id', ParseIntPipe) id: number, @Body() d: PasajeroDto) { return this.pasajeros.editar(op, id, d); }
  @Post('reservas') reservar(@Operador() op: string, @Body() d: ReservaDto) { return this.ventas.reservar(op, d); }
  @Get('reservas/:id') ver(@Operador() op: string, @Param('id', ParseIntPipe) id: number) { return this.ventas.consultar(op, id); }
  @Patch('reservas/:id/cancelacion') cancelar(@Operador() op: string, @Param('id', ParseIntPipe) id: number) { return this.ventas.cancelar(op, id); }
  @Post('reservas/:id/pagos') pagar(@Operador() op: string, @Param('id', ParseIntPipe) id: number, @Body() d: PagoDto) { return this.ventas.pagar(op, id, d); }
  @Get('reservas/:id/comprobante') comprobante(@Operador() op: string, @Param('id', ParseIntPipe) id: number) { return this.ventas.comprobante(op, id); }
}
