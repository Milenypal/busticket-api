import {ApiProperty} from '@nestjs/swagger';
import {IsString, Length, Matches} from 'class-validator';
import {Transform} from 'class-transformer';

export class PasajeroDto {
  @ApiProperty({example: 'DNI45871236', description: 'De 6 a 16 caracteres A-Z y 0-9'})
  @Matches(/^[A-Z0-9]{6,16}$/) documento!: string;
  @ApiProperty({example: 'Ana de Prueba', minLength: 2, maxLength: 100})
  @Transform(({value}) => typeof value === 'string' ? value.trim() : value)
  @IsString() @Length(2, 100) @Matches(/\S/) nombre!: string;
}
