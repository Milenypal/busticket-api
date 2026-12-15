import {IsString, Length, Matches} from 'class-validator';
import {Transform} from 'class-transformer';

export class PasajeroDto {
  @Matches(/^[A-Z0-9]{6,16}$/) documento!: string;
  @Transform(({value}) => typeof value === 'string' ? value.trim() : value)
  @IsString() @Length(2, 100) @Matches(/\S/) nombre!: string;
}
