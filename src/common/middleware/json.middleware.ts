import {Injectable, NestMiddleware, UnsupportedMediaTypeException} from '@nestjs/common';
import type {NextFunction, Request, Response} from 'express';

/**
 * Middleware de validación de la petición: las operaciones que escriben datos
 * (POST, PUT, PATCH) con cuerpo deben enviarlo como JSON. El contenido de cada campo
 * se valida después con los DTO y el ValidationPipe global.
 */
@Injectable()
export class JsonMiddleware implements NestMiddleware {
  use(req: Request, _res: Response, next: NextFunction) {
    const escribe = ['POST', 'PUT', 'PATCH'].includes(req.method);
    const tieneCuerpo = Number(req.headers['content-length'] || 0) > 0 || req.headers['transfer-encoding'] !== undefined;
    if (escribe && tieneCuerpo && !req.is('application/json')) {
      throw new UnsupportedMediaTypeException('El cuerpo debe enviarse como application/json.');
    }
    next();
  }
}
