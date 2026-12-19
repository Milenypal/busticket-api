import {ApiPropertyOptional} from '@nestjs/swagger';
import {IsOptional, IsString, Length, Matches} from 'class-validator';

export class BusquedaDto {
  @ApiPropertyOptional({example: 'Lima'}) @IsOptional() @IsString() @Length(1, 70) origen?: string;
  @ApiPropertyOptional({example: 'Arequipa'}) @IsOptional() @IsString() @Length(1, 70) destino?: string;
  @ApiPropertyOptional({example: '2026-12-20', description: 'Fecha en horario de Lima (AAAA-MM-DD)'})
  @IsOptional() @Matches(/^\d{4}-\d{2}-\d{2}$/) fecha?: string;
}
