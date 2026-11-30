import type { Request, Response } from 'express';
import type { ParamsDictionary } from 'express-serve-static-core';
import { LoginDto } from './dto/login-user.dto.js';
import { RegisterAdminDto } from './dto/register-admin.dto.js';
import { RegisterDto } from './dto/register-user.dto.js';
import { AuthServiceError } from './auth-service.error.js';
import { AuthService } from './auth.service.js';
import type { ApiResponse } from '../common/interfaces/api-response.interface.js';
import { AuthUserData } from './interfaces/auth-service.interface.js';

export class AuthController {
  static async register(
    req: Request<ParamsDictionary, unknown, RegisterDto>,
    res: Response<ApiResponse<AuthUserData>>
  ): Promise<void> {
    try {
      const result = await AuthService.register(req.body);
      AuthController.setAuthCookie(res, result.token);

      res.status(201).json({
        success: true,
        message: 'Usuário cadastrado com sucesso!',
        data: result.user,
      });
    } catch (error) {
      AuthController.handleError(error, req, res);
    }
  }

  static async getListUser(
    req: Request,
    res: Response<ApiResponse<AuthUserData[]>>
  ): Promise<void> {
    try {
      const users = await AuthService.getListUser();
      res.status(200).json({
        success: true,
        message: 'Lista de usuários obtida com sucesso!',
        data: users,
      });
    } catch (error) {
      AuthController.handleError(error, req, res);
    }
  }

  static async deleteUser(
    req: Request<{userId: string}>,
    res: Response<ApiResponse<AuthUserData>>
  ): Promise<void> {
    try {
      const { userId } = req.params;
      await AuthService.deleteUser(userId);

      res.status(200).json({
        success: true,
        message: 'Usuário deletado com sucesso!',
      });
    } catch (error) {
      AuthController.handleError(error, req, res);
    }
  }

  static async registerAdmin(
    req: Request<ParamsDictionary, unknown, RegisterAdminDto>,
    res: Response<ApiResponse<AuthUserData>>
  ): Promise<void> {
    try {
      const user = await AuthService.registerAdmin(req.body, req.userRole);

      res.status(201).json({
        success: true,
        message: 'Administrador cadastrado com sucesso!',
        data: user,
      });
    } catch (error) {
      AuthController.handleError(error, req, res);
    }
  }

  static async login(
    req: Request<ParamsDictionary, unknown, LoginDto>,
    res: Response<ApiResponse<AuthUserData>>
  ): Promise<void> {
    try {
      const result = await AuthService.login(req.body);
      AuthController.setAuthCookie(res, result.token);

      res.status(200).json({
        success: true,
        message: 'Login realizado com sucesso!',
        data: result.user,
      });
    } catch (error) {
      AuthController.handleError(error, req, res);
    }
  }

  private static setAuthCookie(res: Response, token: string): void {
    res.cookie('token', token, {
      path: '/',
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: 24 * 60 * 60 * 1000,
    });
  }

  private static handleError<T>(
    error: unknown,
    req: Request,
    res: Response<ApiResponse<T>>
  ): void {
    if (error instanceof AuthServiceError) {
      req.log.warn({ reason: error.code }, 'Authentication request rejected');
      res
        .status(error.statusCode)
        .json({ success: false, message: error.message });
      return;
    }

    req.log.error(
      {
        errorName: error instanceof Error ? error.name : 'UnknownError',
      },
      'Authentication request failed'
    );
    res.status(500).json({ success: false, message: 'Algo deu errado!' });
  }
}