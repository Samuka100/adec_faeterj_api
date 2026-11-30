import type { NextFunction, Request, Response } from 'express';
import type { ApiResponse } from '../common/interfaces/api-response.interface.js';
import tokenRequired from './token-required.middleware.js';

export default (
  req: Request,
  res: Response<ApiResponse>,
  next: NextFunction
): void => {
  if (!req.cookies?.token) {
    next();
    return;
  }

  tokenRequired(req, res, next);
};
