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
}