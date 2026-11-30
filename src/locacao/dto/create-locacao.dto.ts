import { Type } from 'class-transformer';
import { Types } from 'mongoose';
import {
  IsDate,
  IsMongoId,
} from 'class-validator';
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
