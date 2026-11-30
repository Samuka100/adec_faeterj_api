import dotenv from 'dotenv';
dotenv.config();

import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { UserRole } from '../enum/user-role.enum.js';
import type { TokenPayload } from '../common/interfaces/token-payload.interface.js';
import type { ApiResponse } from '../common/interfaces/api-response.interface.js';
import { logger } from '../config/logger.js';

export default (
  req: Request,
  res: Response<ApiResponse>,
  next: NextFunction
): void => {
  const token: string | undefined = req.cookies?.token;

  if (!token) {
    res.status(401).json({
      success: false,
      message: 'Usuário não autorizado [!TOKEN]',
    });
    return;
  }

  const secret = process.env.ACCESS_TOKEN_SECRET ;

  if (!secret) {
    console.error('ACCESS_TOKEN_SECRET  não definido');
    res.status(500).json({ success: false, message: 'Algo deu errado!' });
    return;
  }

  try {
    const data = jwt.verify(token, secret) as TokenPayload;
    const { _id, email, role } = data;

    req.userId = _id;
    req.userEmail = email;
    req.userRole = role || UserRole.USER;

    next();
  } catch (error) {
    logger.debug(error);
    res.status(401).json({ success: false, message: 'Token inválido' });
  }
};