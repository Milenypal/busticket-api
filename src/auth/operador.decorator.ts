import {createParamDecorator, ExecutionContext} from '@nestjs/common';

/** Entrega al controlador el identificador (sub) de la taquilla autenticada. */
export const Operador = createParamDecorator((_data: unknown, ctx: ExecutionContext): string =>
  ctx.switchToHttp().getRequest().operador);
