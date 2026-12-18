import {MiddlewareConsumer, Module, NestModule} from '@nestjs/common';
import {InfraModule} from './infra/infra.module';
import {SaludModule} from './salud/salud.module';
import {CatalogoModule} from './catalogo/catalogo.module';
import {TaquillaModule} from './taquilla/taquilla.module';
import {DemoModule} from './demo/demo.module';
import {AuthModule} from './auth/auth.module';
import {LoggingMiddleware} from './common/middleware/logging.middleware';
import {JsonMiddleware} from './common/middleware/json.middleware';

@Module({imports: [InfraModule, AuthModule, SaludModule, CatalogoModule, TaquillaModule, DemoModule]})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(LoggingMiddleware, JsonMiddleware).forRoutes('{*ruta}');
  }
}
