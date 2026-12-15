import {Injectable, Logger, NestMiddleware} from '@nestjs/common';
import type {NextFunction, Request, Response} from 'express';

/** Middleware de registro: anota método, ruta, estado HTTP y duración de cada petición. */
@Injectable()
export class LoggingMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP');
  use(req: Request, res: Response, next: NextFunction) {
    const inicio = Date.now();
    res.once('finish', () => {
      this.logger.log(`${req.method} ${req.originalUrl.split('?')[0]} ${res.statusCode} ${Date.now() - inicio}ms`);
    });
    next();
  }
}
