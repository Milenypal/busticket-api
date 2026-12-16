import {ApiProperty} from '@nestjs/swagger';
import {IsInt, IsPositive, IsUUID, Max} from 'class-validator';

export class ReservaDto {
  @ApiProperty({format: 'uuid', description: 'Identificador de la solicitud; repetirlo recupera la misma reserva'})
  @IsUUID('4') solicitud!: string;
  @ApiProperty({example: 1}) @IsInt() @IsPositive() @Max(2147483647) pasajeroId!: number;
  @ApiProperty({example: 1}) @IsInt() @IsPositive() @Max(2147483647) viajeId!: number;
  @ApiProperty({example: 1}) @IsInt() @IsPositive() @Max(2147483647) asientoId!: number;
}
