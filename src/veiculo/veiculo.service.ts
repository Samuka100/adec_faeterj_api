import mongoose from 'mongoose';
import type { ListVeiculoQueryDto } from './dto/list-veiculo-query.dto.js';
import type { PaginationQueryResponseDto } from '../common/dto/pagination-query-response.dto.js';
import type { CreateVeiculoDto } from './dto/create-veiculo.dto.js';
import type { IVeiculoDocument } from './interfaces/veiculo-model.interface.js';
import { VeiculoModel } from './models/veiculo.model.js';
import { VeiculoServiceError } from './veiculo-service.error.js';
import { VeiculoStatus } from '../enum/veiculo-status.enum.js';

export class VeiculoService {
  static async create(
    input: CreateVeiculoDto,
    userId: string
  ): Promise<IVeiculoDocument> {
    const veiculoExists = await VeiculoModel.findOne({ placa: input.placa });

    if (veiculoExists) {
      throw new VeiculoServiceError('Veículo já existe');
    }

    return input.asEntity(new Date(), userId).save();
  }

  static async list(
    filtros: ListVeiculoQueryDto
  ): Promise<PaginationQueryResponseDto<IVeiculoDocument>> {
    const query = VeiculoModel.find();

    if (filtros.pageSort && filtros.pageOrder) {
      query.sort({
        [filtros.pageSort]: filtros.pageOrder === 'DESC' ? -1 : 1,
        _id: 1,
      });
    } else {
      query.sort({ name: 1, _id: 1 });
    }

    if (filtros.pageSize) {
      query
        .skip(filtros.pageStart * filtros.pageSize)
        .limit(filtros.pageSize);
    }

    const [content, totalRecords] = await Promise.all([
      query,
      VeiculoModel.countDocuments(),
    ]);

    return {
      content,
      totalRecords,
      totalPages: Math.ceil(totalRecords / filtros.pageSize),
      currentPage: filtros.pageStart,
      pageSize: filtros.pageSize,
    };
  }

  static async getById(id: string): Promise<IVeiculoDocument> {
    this.validateId(id);

    const veiculo = await VeiculoModel.findById(id);
    if (!veiculo) {
      throw new VeiculoServiceError('Veículo não encontrado', 404);
    }

    return veiculo;
  }

  static async update(
    id: string,
    input: CreateVeiculoDto,
    userId: string
  ): Promise<IVeiculoDocument> {
    this.validateId(id);

    const veiculoExists = await VeiculoModel.findOne({
      placa: input.placa,
      _id: { $ne: id },
    });

    if (veiculoExists) {
      throw new VeiculoServiceError('Veículo já existe');
    }

    const veiculo = await VeiculoModel.findById(id);
    if (!veiculo) {
      throw new VeiculoServiceError('Veículo não encontrado', 404);
    }

    return input.asEntity(new Date(), userId, veiculo).save();
  }

  static async delete(id: string, userId: string): Promise<IVeiculoDocument> {
    this.validateId(id);

    const veiculo = await VeiculoModel.findByIdAndUpdate(
      id,
      { status: VeiculoStatus.INATIVO, updatedBy: userId },
      { new: true, runValidators: true }
    );
    if (!veiculo) {
      throw new VeiculoServiceError('Veículo não encontrado', 404);
    }

    return veiculo;
  }

  private static validateId(id: string): void {
    if (!mongoose.isValidObjectId(id)) {
      throw new VeiculoServiceError('Identificador de veículo inválido', 400);
    }
  }
}