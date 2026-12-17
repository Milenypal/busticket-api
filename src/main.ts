import 'reflect-metadata';
import 'dotenv/config';
import {ValidationPipe} from '@nestjs/common';
import {NestFactory} from '@nestjs/core';
import {DocumentBuilder, SwaggerModule} from '@nestjs/swagger';
import {AppModule} from './app.module';
import {ErroresFilter} from './common/filters/errores.filter';
import {puerto} from './config/env';

async function main() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api');
  app.useGlobalPipes(new ValidationPipe({whitelist: true, forbidNonWhitelisted: true, transform: true}));
  app.useGlobalFilters(new ErroresFilter());
  app.enableShutdownHooks();
  // Documentación OpenAPI (Swagger UI) en /api/docs; la página de demostración está en /api/demo.
  const doc = new DocumentBuilder().setTitle('BusTicket API')
    .setDescription('Backend de reserva y venta de pasajes interprovinciales. Las rutas de taquilla requieren un JWT de Keycloak con el rol taquilla.')
    .setVersion('1.0').addBearerAuth().build();
  SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, doc));
  // El servidor escucha en la variable de entorno PORT.
  await app.listen(puerto(), '0.0.0.0');
}
main().catch(() => { console.error('No se pudo iniciar BusTicket. Revise las conexiones y el entorno.'); process.exit(1); });
