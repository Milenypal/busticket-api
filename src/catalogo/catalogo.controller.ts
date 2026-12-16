import {ApiTags} from '@nestjs/swagger';
import {Controller, Get, Param, ParseIntPipe, Query} from '@nestjs/common';
import {BusquedaDto} from './dto/busqueda.dto';
import {CatalogoService} from './catalogo.service';

/** Consultas públicas: rutas, viajes futuros y mapa de asientos. */
@ApiTags('Catálogo público')
@Controller()
export class CatalogoController {
  constructor(private service: CatalogoService) {}
  @Get('rutas') rutas() { return this.service.rutas(); }
  @Get('viajes') viajes(@Query() q: BusquedaDto) { return this.service.viajes(q); }
  @Get('viajes/:id/asientos') asientos(@Param('id', ParseIntPipe) id: number) { return this.service.asientos(id); }
}
