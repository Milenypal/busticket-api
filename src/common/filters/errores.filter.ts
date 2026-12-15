import {ArgumentsHost, Catch, ExceptionFilter, HttpException} from '@nestjs/common';
import type {Response} from 'express';

/** Traduce los errores de negocio de SQL Server (THROW 51004/51009) y duplicados a códigos HTTP. */
@Catch()
export class ErroresFilter implements ExceptionFilter {
  catch(err: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    if (err instanceof HttpException) { res.status(err.getStatus()).json(err.getResponse()); return; }
    const e = err as {number?: number; message?: string};
    if (e?.number === 51004 || e?.number === 51009) {
      res.status(e.number === 51004 ? 404 : 409).json({message: e.message}); return;
    }
    if (e?.number === 2627 || e?.number === 2601) { res.status(409).json({message: 'Registro duplicado.'}); return; }
    console.error('Fallo en la operación', e?.number ?? 'sin código');
    res.status(500).json({message: 'No se pudo completar la operación.'});
  }
}
