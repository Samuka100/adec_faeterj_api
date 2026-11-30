import { Type } from 'class-transformer';
import {
  IsDate,
  IsEnum,
  IsMongoId,
  IsNumber,
  IsOptional,
  Min,
} from 'class-validator';
import { LocacaoStatus } from '../../enum/locacao-status.enum.js';

export class CreateLocacaoDto {
  @IsMongoId({ message: 'Identificador de veículo inválido' })
  veiculoId: string;

  @Type(() => Date)
  @IsDate({ message: 'Data de retirada inválida' })
  dataRetirada: Date;

  @Type(() => Date)
  @IsDate({ message: 'Data prevista de devolução inválida' })
  dataPrevisaoDevolucao: Date;

  @IsOptional()
  @Type(() => Date)
  @IsDate({ message: 'Data de devolução real inválida' })
  dataDevolucaoReal?: Date;

  @Type(() => Number)
  @IsNumber({}, { message: 'Valor da diária deve ser um número' })
  @Min(0, { message: 'Valor da diária não pode ser negativo' })
  valorDiaria: number;

  @IsEnum(LocacaoStatus, { message: 'Status de locação inválido' })
  status: LocacaoStatus;
}
