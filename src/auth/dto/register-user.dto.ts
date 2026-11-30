import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';
import { JSONSchema } from 'class-validator-jsonschema';

export class RegisterDto {
  @IsOptional()
  @IsString({ message: 'Nome deve ser uma string' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @JSONSchema({ example: 'Arnaldo' })
  name?: string;

  @IsNotEmpty({ message: 'E-mail é obrigatório' })
  @IsEmail({}, { message: 'E-mail inválido' })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value
  )
  @JSONSchema({ example: 'arnaldo@gmail.com' })
  email!: string;

  @IsNotEmpty({ message: 'Senha é obrigatória' })
  @IsString()
  @MinLength(6, { message: 'A senha deve ter no mínimo 6 caracteres' })
  @JSONSchema({ example: 'arnaldo@123' })
  password!: string;

  constructor() {}
}
