import {Inject, Injectable} from '@nestjs/common';
import {CACHE, Cache} from '../infra/infra.module';
import {claveRutas} from '../domain/fechas';
import {BusquedaDto} from './dto/busqueda.dto';
import {CatalogoRepository} from './catalogo.repository';

/** Service Layer: aplica la caché en Redis (60 s) antes de consultar SQL Server. */
@Injectable()
export class CatalogoService {
  constructor(private repo: CatalogoRepository, @Inject(CACHE) private cache: Cache) {}

  async rutas() {
    try { const hit = await this.cache.get(claveRutas()); if (hit) return JSON.parse(hit); } catch {}
    const rutas = await this.repo.rutas();
    try { await this.cache.setEx(claveRutas(), 60, JSON.stringify(rutas)); } catch {}
    return rutas;
  }
  viajes(q: BusquedaDto) { return this.repo.viajes(q); }
  asientos(id: number) { return this.repo.asientos(id); }
}
