import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import type { NextFunction, Request, Response } from 'express';
import type { ApiResponse } from '../common/interfaces/api-response.interface.js';

export const validateDto =
  <T extends object>(dtoClass: new () => T) =>
    async (
      req: Request,
      res: Response<ApiResponse>,
      next: NextFunction
    ): Promise<void> => {
      const dto = plainToInstance(dtoClass, req.body);
      const errors = await validate(dto, {
        whitelist: true,
        forbidNonWhitelisted: true,
      });

      if (errors.length > 0) {
        res.status(400).json({
          success: false,
          message: 'Erro de validação',
          errors: errors.flatMap((e) => Object.values(e.constraints ?? {})),
        });
        return;
      }

      req.body = dto;
      next();
    };