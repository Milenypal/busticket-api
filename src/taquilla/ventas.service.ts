import {Injectable} from '@nestjs/common';
import {ComprobanteFactory} from '../comprobante/comprobante.factory';
import {PagoDto} from './dto/pago.dto';
import {ReservaDto} from './dto/reserva.dto';
import {TaquillaRepository} from './taquilla.repository';

/** Service Layer: reserva, pago, cancelación y comprobante (Factory Pattern). */
@Injectable()
export class VentasService {
  constructor(private repo: TaquillaRepository) {}
  reservar(op: string, d: ReservaDto) { return this.repo.reservar(op, d); }
  consultar(op: string, id: number) { return this.repo.reserva(op, id); }
  cancelar(op: string, id: number) { return this.repo.cancelar(op, id); }
  pagar(op: string, id: number, d: PagoDto) { return this.repo.pagar(op, id, d); }
  async comprobante(op: string, id: number) { return ComprobanteFactory.crear(await this.repo.filaComprobante(op, id)); }
}
