import {Injectable} from '@nestjs/common';
import {PasajeroDto} from './dto/pasajero.dto';
import {TaquillaRepository} from './taquilla.repository';

/** Service Layer: casos de uso de pasajeros de la taquilla. */
@Injectable()
export class PasajerosService {
  constructor(private repo: TaquillaRepository) {}
  crear(op: string, d: PasajeroDto) { return this.repo.crearPasajero(op, d); }
  listar(op: string) { return this.repo.listarPasajeros(op); }
  editar(op: string, id: number, d: PasajeroDto) { return this.repo.editarPasajero(op, id, d); }
}
