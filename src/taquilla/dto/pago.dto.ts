import {IsIn} from 'class-validator';

export class PagoDto { @IsIn(['EFECTIVO', 'TRANSFERENCIA']) metodo!: string; }
