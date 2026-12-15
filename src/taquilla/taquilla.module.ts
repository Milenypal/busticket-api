import {Module} from '@nestjs/common';
import {OperadorGuard} from '../auth/operador.guard';
import {PasajerosService} from './pasajeros.service';
import {TaquillaController} from './taquilla.controller';
import {TaquillaRepository} from './taquilla.repository';
import {VentasService} from './ventas.service';

@Module({
  controllers: [TaquillaController],
  providers: [TaquillaRepository, PasajerosService, VentasService, OperadorGuard],
})
export class TaquillaModule {}
