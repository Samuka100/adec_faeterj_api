import mongoose from 'mongoose';
import type { CreateVeiculoDto } from './dto/create-veiculo.dto.js';
import type { IVeiculoDocument } from './interfaces/veiculo-model.interface.js';
import { VeiculoModel } from './models/veiculo.model.js';
import { VeiculoServiceError } from './veiculo-service.error.js';

export class VeiculoService {
  static async create(input: CreateVeiculoDto): Promise<IVeiculoDocument> {
    const veiculoExists = await VeiculoModel.findOne({ placa: input.placa });

    if (veiculoExists) {
      throw new VeiculoServiceError('Veículo já existe');
    }

    return VeiculoModel.create(input);
  }

  static async list(): Promise<IVeiculoDocument[]> {
    return VeiculoModel.find();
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
    input: CreateVeiculoDto
  ): Promise<IVeiculoDocument> {
    this.validateId(id);

    const veiculoExists = await VeiculoModel.findOne({
      placa: input.placa,
      _id: { $ne: id },
    });

    if (veiculoExists) {
      throw new VeiculoServiceError('Veículo já existe');
    }

    const veiculo = await VeiculoModel.findByIdAndUpdate(id, input, {
      new: true,
      runValidators: true,
    });

    if (!veiculo) {
      throw new VeiculoServiceError('Veículo não encontrado', 404);
    }

    return veiculo;
  }

  static async delete(id: string): Promise<IVeiculoDocument> {
    this.validateId(id);

    const veiculo = await VeiculoModel.findByIdAndDelete(id);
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