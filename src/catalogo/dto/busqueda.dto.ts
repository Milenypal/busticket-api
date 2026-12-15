import {IsOptional, IsString, Length, Matches} from 'class-validator';

export class BusquedaDto {
  @IsOptional() @IsString() @Length(1, 70) origen?: string;
  @IsOptional() @IsString() @Length(1, 70) destino?: string;
  @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/) fecha?: string;
}
