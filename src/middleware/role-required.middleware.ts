import type { NextFunction, Request, Response } from 'express';
import type { ApiResponse } from '../common/interfaces/api-response.interface.js';
import type { UserRole } from '../enum/user-role.enum.js';

export const roleRequired =
  (...allowedRoles: UserRole[]) =>
    (
      req: Request,
      res: Response<ApiResponse>,
      next: NextFunction
    ): void => {
      if (!req.userRole || !allowedRoles.includes(req.userRole)) {
        res.status(403).json({
          success: false,
          message: 'Usuário sem permissão para executar esta ação',
        });
        return;
      }

      next();
    };
