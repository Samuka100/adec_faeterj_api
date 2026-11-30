import type { Request, Response } from 'express';
import { CreateVeiculoDto } from './dto/create-veiculo.dto.js';
import type { ListVeiculoQueryDto } from './dto/list-veiculo-query.dto.js';
import type { ApiResponse } from '../common/interfaces/api-response.interface.js';
import type { IVeiculoDocument } from './interfaces/veiculo-model.interface.js';
import type { PaginationQueryResponseDto } from '../common/dto/pagination-query-response.dto.js';
import { VeiculoService } from './veiculo.service.js';
import { VeiculoServiceError } from './veiculo-service.error.js';

type VeiculoListLocals = { query: ListVeiculoQueryDto };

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
      const veiculo = await VeiculoService.create(req.body, req.userId!);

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
    res: Response<
      ApiResponse<PaginationQueryResponseDto<IVeiculoDocument>>,
      VeiculoListLocals
    >
  ): Promise<void> {
    const veiculos = await VeiculoService.list(res.locals.query);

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
      const veiculo = await VeiculoService.update(
        req.params.id,
        req.body,
        req.userId!
      );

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
      await VeiculoService.delete(req.params.id, req.userId!);

      res.status(200).json({
        success: true,
        message: 'Veículo desativado com sucesso',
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
