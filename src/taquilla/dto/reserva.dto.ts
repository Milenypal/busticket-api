import {IsInt, IsPositive, IsUUID, Max} from 'class-validator';

export class ReservaDto {
  @IsUUID('4') solicitud!: string;
  @IsInt() @IsPositive() @Max(2147483647) pasajeroId!: number;
  @IsInt() @IsPositive() @Max(2147483647) viajeId!: number;
  @IsInt() @IsPositive() @Max(2147483647) asientoId!: number;
}
