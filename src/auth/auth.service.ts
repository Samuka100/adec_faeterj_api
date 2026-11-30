import bcryptjs from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import { LoginDto } from './dto/login-user.dto.js';
import { RegisterDto } from './dto/register-user.dto.js';
import { UserRole } from '../enum/user-role.enum.js';
import { StatusRegisterEnum } from '../enum/status-register.enum.js';
import { UserModel } from './models/user.model.js';
import type { AuthResult, AuthUserData } from './interfaces/auth-service.interface.js';
import type { IUserDocument } from '../common/interfaces/user-model.interface.js';
import { AuthServiceError } from './auth-service.error.js';

export class AuthService {
  static async register(input: RegisterDto): Promise<AuthResult> {
    const email = input.email.toLowerCase();
    const userExists = await UserModel.findOne({ email });

    if (userExists) {
      throw new AuthServiceError('USER_EXISTS', 'Usuário já cadastrado!');
    }

    try {
      const password = await bcryptjs.hash(input.password, 10);
      const user = await UserModel.create({
        name: input.name,
        email,
        password,
        role: UserRole.USER,
      });

      return {
        token: this.createToken(user),
        user: this.toUserData(user),
      };
    } catch (error) {
      if (this.isDuplicateKeyError(error)) {
        throw new AuthServiceError('USER_EXISTS', 'Usuário já cadastrado!');
      }

      throw error;
    }
  }

  static async login(input: LoginDto): Promise<AuthResult> {
    const user = await UserModel.findOne({
      email: input.email.toLowerCase(),
    }).select('+password');

    if (!user) {
      throw new AuthServiceError(
        'USER_NOT_FOUND',
        'Email ou senha inválidos!'
      );
    }

    const isMatch = bcryptjs.compareSync(input.password, user.password);
    if (!isMatch) {
      throw new AuthServiceError(
        'PASSWORD_MISMATCH',
        'Email ou senha inválidos!'
      );
    }

    if (user.status === StatusRegisterEnum.INATIVO) {
      throw new AuthServiceError(
        'PASSWORD_MISMATCH',
        'Email ou senha inválidos!'
      );
    }

    return {
      token: this.createToken(user),
      user: this.toUserData(user),
    };
  }

  private static createToken(user: IUserDocument): string {
    const secret = process.env.ACCESS_TOKEN_SECRET;
    if (!secret) {
      throw new Error('ACCESS_TOKEN_SECRET não definido');
    }

    return jwt.sign(
      {
        _id: user._id.toString(),
        email: user.email,
        role: user.role,
      },
      secret,
      {
        expiresIn: process.env.TOKEN_EXPIRATION as SignOptions['expiresIn'],
      }
    );
  }

  private static toUserData(user: IUserDocument): AuthUserData {
    return {
      _id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
    };
  }

  private static isDuplicateKeyError(
    error: unknown
  ): error is { code: number } {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === 11000
    );
  }
}