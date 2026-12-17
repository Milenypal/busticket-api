import {Controller, Get, Inject, Injectable, Module} from '@nestjs/common';
import {ApiTags} from '@nestjs/swagger';
import sql from 'mssql';
import {CACHE, Cache, DB} from '../infra/infra.module';

@Injectable()
export class SaludService {
  constructor(@Inject(DB) private db: sql.ConnectionPool, @Inject(CACHE) private cache: Cache) {}
  async estado() {
    await Promise.all([this.db.request().query('SELECT 1'), this.cache.ping()]);
    return {estado: 'disponible', sql: 'ok', redis: 'ok'};
  }
}

@ApiTags('Salud')
@Controller('salud')
export class SaludController {
  constructor(private service: SaludService) {}
  @Get() salud() { return this.service.estado(); }
}

@Module({controllers: [SaludController], providers: [SaludService]})
export class SaludModule {}
