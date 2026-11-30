import type { Request, Response } from 'express';
import { CreateVeiculoDto } from './dto/create-veiculo.dto.js';
import type { ApiResponse } from '../common/interfaces/api-response.interface.js';
import type { IVeiculoDocument } from './interfaces/veiculo-model.interface.js';
import { VeiculoService } from './veiculo.service.js';
import { VeiculoServiceError } from './veiculo-service.error.js';

export class VeiculoController {
  static async create(
    req: Request<unknown, unknown, CreateVeiculoDto>,
    res: Response<ApiResponse<IVeiculoDocument>>
  ): Promise<void> {
    try {
      const veiculo = await VeiculoService.create(req.body);

      res.status(201).json({
        success: true,
        message: 'Veículo criado com sucesso',
        data: veiculo,
      });
    } catch (error) {
      if (error instanceof VeiculoServiceError) {
        res.status(409).json({ success: false, message: error.message });
        return;
      }

      throw error;
    }
  }

  static async list(
    _req: Request,
    res: Response<ApiResponse<IVeiculoDocument[]>>
  ): Promise<void> {
    const veiculos = await VeiculoService.list();

    res.status(200).json({
      success: true,
      message: 'Veículos listados com sucesso',
      data: veiculos,
    });
  }
}
