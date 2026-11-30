import type { Request, Response } from 'express';
import { CreateVeiculoDto } from './dto/create-veiculo.dto.js';
import type { ApiResponse } from '../common/interfaces/api-response.interface.js';
import type { IVeiculoDocument } from './interfaces/veiculo-model.interface.js';
import { VeiculoService } from './veiculo.service.js';
import { VeiculoServiceError } from './veiculo-service.error.js';

export class VeiculoController {
  private static sendServiceError<T>(
    res: Response<ApiResponse<T>>,
    error: VeiculoServiceError
  ): void {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });
  }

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
        VeiculoController.sendServiceError(res, error);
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

  static async getById(
    req: Request<{ id: string }>,
    res: Response<ApiResponse<IVeiculoDocument>>
  ): Promise<void> {
    try {
      const veiculo = await VeiculoService.getById(req.params.id);

      res.status(200).json({
        success: true,
        message: 'Veículo encontrado com sucesso',
        data: veiculo,
      });
    } catch (error) {
      if (error instanceof VeiculoServiceError) {
        VeiculoController.sendServiceError(res, error);
        return;
      }

      throw error;
    }
  }

  static async update(
    req: Request<{ id: string }, unknown, CreateVeiculoDto>,
    res: Response<ApiResponse<IVeiculoDocument>>
  ): Promise<void> {
    try {
      const veiculo = await VeiculoService.update(req.params.id, req.body);

      res.status(200).json({
        success: true,
        message: 'Veículo atualizado com sucesso',
        data: veiculo,
      });
    } catch (error) {
      if (error instanceof VeiculoServiceError) {
        VeiculoController.sendServiceError(res, error);
        return;
      }

      throw error;
    }
  }

  static async delete(
    req: Request<{ id: string }>,
    res: Response<ApiResponse<IVeiculoDocument>>
  ): Promise<void> {
    try {
      await VeiculoService.delete(req.params.id);

      res.status(200).json({
        success: true,
        message: 'Veículo excluído com sucesso',
      });
    } catch (error) {
      if (error instanceof VeiculoServiceError) {
        VeiculoController.sendServiceError(res, error);
        return;
      }

      throw error;
    }
  }
}
