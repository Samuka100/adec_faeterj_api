import { IsOptional, IsString, MinLength } from 'class-validator';
import { JSONSchema } from 'class-validator-jsonschema';
import { RegisterDto } from './register-user.dto.js';

export class RegisterAdminDto extends RegisterDto {
  @IsOptional()
  @IsString()
  @MinLength(32, {
    message: 'O segredo de bootstrap deve ter no mínimo 32 caracteres',
  })
  @JSONSchema({ example: 'segredo-aleatorio-configurado-no-servidor' })
  bootstrapSecret?: string;
}
