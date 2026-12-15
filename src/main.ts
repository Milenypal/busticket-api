import 'reflect-metadata';
import 'dotenv/config';
import {ValidationPipe} from '@nestjs/common';
import {NestFactory} from '@nestjs/core';
import {AppModule} from './app.module';
import {ErroresFilter} from './common/filters/errores.filter';
import {puerto} from './config/env';

async function main() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api');
  app.useGlobalPipes(new ValidationPipe({whitelist: true, forbidNonWhitelisted: true, transform: true}));
  app.useGlobalFilters(new ErroresFilter());
  app.enableShutdownHooks();
  // El servidor escucha en la variable de entorno PORT.
  await app.listen(puerto(), '0.0.0.0');
}
main().catch(() => { console.error('No se pudo iniciar BusTicket. Revise las conexiones y el entorno.'); process.exit(1); });
