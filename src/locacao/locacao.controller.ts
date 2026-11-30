import type { Request, Response } from 'express';
import type { ApiResponse } from '../common/interfaces/api-response.interface.js';
import type { ILocacaoDocument } from './interfaces/locacao-model.interface.js';
import { CreateLocacaoDto } from './dto/create-locacao.dto.js';
import { UpdateLocacaoStatusDto } from './dto/update-locacao-status.dto.js';
import { LocacaoService } from './locacao.service.js';
import { LocacaoServiceError } from './locacao-service.error.js';

export class LocacaoController {
  private static sendServiceError<T>(
    res: Response<ApiResponse<T>>,
    error: LocacaoServiceError
  ): void {
    res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });
  }

  static async create(
    req: Request<unknown, unknown, CreateLocacaoDto>,
    res: Response<ApiResponse<ILocacaoDocument>>
  ): Promise<void> {
    try {
      const locacao = await LocacaoService.create(req.body, req.userId!);

      res.status(201).json({
        success: true,
        message: 'Locação criada com sucesso',
        data: locacao,
      });
    } catch (error) {
      if (error instanceof LocacaoServiceError) {
        LocacaoController.sendServiceError(res, error);
        return;
      }

      throw error;
    }
  }

  static async list(
    req: Request,
    res: Response<ApiResponse<ILocacaoDocument[]>>
  ): Promise<void> {
    const locacoes = await LocacaoService.list(req.userId!, req.userRole!);

    res.status(200).json({
      success: true,
      message: 'Locações listadas com sucesso',
      data: locacoes,
    });
  }

  static async getById(
    req: Request<{ id: string }>,
    res: Response<ApiResponse<ILocacaoDocument>>
  ): Promise<void> {
    try {
      const locacao = await LocacaoService.getById(
        req.params.id,
        req.userId!,
        req.userRole!
      );

      res.status(200).json({
        success: true,
        message: 'Locação encontrada com sucesso',
        data: locacao,
      });
    } catch (error) {
      if (error instanceof LocacaoServiceError) {
        LocacaoController.sendServiceError(res, error);
        return;
      }

      throw error;
    }
  }

  static async updateStatus(
    req: Request<{ id: string }, unknown, UpdateLocacaoStatusDto>,
    res: Response<ApiResponse<ILocacaoDocument>>
  ): Promise<void> {
    try {
      const locacao = await LocacaoService.updateStatus(
        req.params.id,
        req.body,
        req.userId!,
        req.userRole!
      );

      res.status(200).json({
        success: true,
        message: 'Status da locação atualizado com sucesso',
        data: locacao,
      });
    } catch (error) {
      if (error instanceof LocacaoServiceError) {
        LocacaoController.sendServiceError(res, error);
        return;
      }

      throw error;
    }
  }

  static async delete(
    req: Request<{ id: string }>,
    res: Response<ApiResponse<ILocacaoDocument>>
  ): Promise<void> {
    try {
      await LocacaoService.delete(
        req.params.id,
        req.userId!,
        req.userRole!
      );

      res.status(200).json({
        success: true,
        message: 'Locação cancelada com sucesso',
      });
    } catch (error) {
      if (error instanceof LocacaoServiceError) {
        LocacaoController.sendServiceError(res, error);
        return;
      }

      throw error;
    }
  }
}
