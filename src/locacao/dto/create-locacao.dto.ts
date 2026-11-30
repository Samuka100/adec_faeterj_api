import { Type } from 'class-transformer';
import { Types } from 'mongoose';
import {
  IsDate,
  IsEnum,
  IsMongoId,
  IsNumber,
  IsOptional,
  Min,
} from 'class-validator';
import { LocacaoStatus } from '../../enum/locacao-status.enum.js';
import type { ILocacaoDocument } from '../interfaces/locacao-model.interface.js';
import { LocacaoModel } from '../models/locacao.model.js';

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

  constructor(init?: Partial<CreateLocacaoDto>) {
    Object.assign(this, init);
  }

  asEntity(
    data: Date,
    userId: string,
    entidadeReferencia: ILocacaoDocument = new LocacaoModel()
  ): ILocacaoDocument {
    const entidade = entidadeReferencia;

    if (entidade.isNew) {
      entidade.userId = new Types.ObjectId(userId);
      entidade.createdBy = new Types.ObjectId(userId);
      entidade.createdAt = data;
    }

    entidade.updatedBy = new Types.ObjectId(userId);
    entidade.updatedAt = data;

    const properties = Object.fromEntries(
      Object.entries(this).filter(([, value]) => value !== undefined)
    );
    Object.assign(entidade, properties);

    return entidade;
  }
}
