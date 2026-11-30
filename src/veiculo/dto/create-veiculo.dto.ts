import { Transform, Type } from 'class-transformer';
import { Types } from 'mongoose';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { VeiculoStatus } from '../../enum/veiculo-status.enum.js';
import type { IVeiculoDocument } from '../interfaces/veiculo-model.interface.js';
import { VeiculoModel } from '../models/veiculo.model.js';

export class CreateVeiculoDto {
  @IsNotEmpty({ message: 'Nome é obrigatório' })
  @MaxLength(100, { message: 'Nome deve ter no máximo 100 caracteres' })
  @Transform(({ value }) => value.trim())
  name: string;

  @IsNotEmpty({ message: 'Modelo é obrigatório' })
  @MaxLength(100, { message: 'Modelo deve ter no máximo 100 caracteres' })
  @Transform(({ value }) => value.trim())
  modelo: string;

  @IsNotEmpty({ message: 'Ano é obrigatório' })
  @Type(() => Number)
  @IsInt({ message: 'Ano deve ser um número inteiro' })
  ano: number;

  @IsNotEmpty({ message: 'Cor é obrigatória' })
  @MaxLength(100, { message: 'Cor deve ter no máximo 100 caracteres' })
  @Transform(({ value }) => value.trim())
  cor: string;

  @IsNotEmpty({ message: 'Tipo é obrigatório' })
  @MaxLength(100, { message: 'Tipo deve ter no máximo 100 caracteres' })
  @Transform(({ value }) => value.trim())
  tipo: string;

  @IsNotEmpty({ message: 'Placa é obrigatória' })
  //minimo e maximo de 7 caracteres
  @MinLength(7, { message: 'Placa deve ter no mínimo 7 caracteres' })
  @MaxLength(7, { message: 'Placa deve ter no máximo 7 caracteres' })
  @Transform(({ value }) => value.trim().toLowerCase())
  placa: string;

  @IsNotEmpty({ message: 'Preço é obrigatório' })
  @Min(0, { message: 'Preço deve ser um valor positivo' })
  preco: number;

  @IsOptional()
  @IsEnum(VeiculoStatus, { message: 'Status do veículo inválido' })
  status?: VeiculoStatus;

  constructor(init?: Partial<CreateVeiculoDto>) {
    Object.assign(this, init);
  }

  asEntity(
    data: Date,
    userId: string,
    entidadeReferencia: IVeiculoDocument = new VeiculoModel()
  ): IVeiculoDocument {
    const entidade = entidadeReferencia;

    if (entidade.isNew) {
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

