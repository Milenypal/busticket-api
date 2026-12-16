import {ApiProperty} from '@nestjs/swagger';
import {IsIn} from 'class-validator';

export class PagoDto {
  @ApiProperty({enum: ['EFECTIVO', 'TRANSFERENCIA'], example: 'EFECTIVO'})
  @IsIn(['EFECTIVO', 'TRANSFERENCIA']) metodo!: string;
}
