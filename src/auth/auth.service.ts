import { timingSafeEqual } from 'node:crypto';
import bcryptjs from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import { LoginDto } from './dto/login-user.dto.js';
import { RegisterAdminDto } from './dto/register-admin.dto.js';
import { RegisterDto } from './dto/register-user.dto.js';
import { UserRole } from '../enum/user-role.enum.js';
import { StatusRegisterEnum } from '../enum/status-register.enum.js';
import { UserModel } from './models/user.model.js';
import type { AuthResult, AuthUserData } from './interfaces/auth-service.interface.js';
import type { IUserDocument } from '../common/interfaces/user-model.interface.js';
import { AuthServiceError } from './auth-service.error.js';

export class AuthService {
  static async register(input: RegisterDto): Promise<AuthResult> {
    const user = await this.createUser(input, UserRole.USER);
    return {
      token: this.createToken(user),
      user: this.toUserData(user),
    };
  }

  static async getListUser(): Promise<AuthUserData[]> {
    const users = await UserModel.find().select('-password');
    return users.map((user) => this.toUserData(user));
  }

  static async deleteUser(userId: string): Promise<void> {
    const user = await UserModel.findById(userId);
    if (!user) {
      throw new AuthServiceError(
        'USER_NOT_FOUND',
        'Usuário não encontrado',
        404
      );
    }
    await user.deleteOne();
  }

  static async registerAdmin(
    input: RegisterAdminDto,
    actorRole?: UserRole
  ): Promise<AuthUserData> {
    if (actorRole !== UserRole.ADMIN) {
      const adminCount = await UserModel.countDocuments({
        role: UserRole.ADMIN,
      });
      if (adminCount > 0) {
        throw new AuthServiceError(
          'ADMIN_REQUIRED',
          'Somente um administrador pode cadastrar outro administrador',
          403
        );
      }

      const bootstrapSecret = process.env.ADMIN_BOOTSTRAP_SECRET;
      if (!bootstrapSecret) {
        throw new AuthServiceError(
          'ADMIN_BOOTSTRAP_NOT_CONFIGURED',
          'Cadastro inicial de administrador não está configurado',
          503
        );
      }

      if (!this.matchesBootstrapSecret(input.bootstrapSecret, bootstrapSecret)) {
        throw new AuthServiceError(
          'ADMIN_BOOTSTRAP_INVALID',
          'Segredo de bootstrap inválido',
          403
        );
      }
    }

    const user = await this.createUser(input, UserRole.ADMIN);
    return this.toUserData(user);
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

  private static async createUser(
    input: RegisterDto,
    role: UserRole
  ): Promise<IUserDocument> {
    const email = input.email.toLowerCase();
    const userExists = await UserModel.findOne({ email });

    if (userExists) {
      throw new AuthServiceError(
        'USER_EXISTS',
        'Usuário já cadastrado!',
        409
      );
    }

    try {
      const password = await bcryptjs.hash(input.password, 10);
      return await UserModel.create({
        name: input.name,
        email,
        password,
        role,
      });
    } catch (error) {
      if (this.isDuplicateKeyError(error)) {
        throw new AuthServiceError(
          'USER_EXISTS',
          'Usuário já cadastrado!',
          409
        );
      }

      throw error;
    }
  }

  private static matchesBootstrapSecret(
    candidate: string | undefined,
    expected: string
  ): boolean {
    if (candidate === undefined) {
      return false;
    }

    const candidateBuffer = Buffer.from(candidate);
    const expectedBuffer = Buffer.from(expected);
    return (
      candidateBuffer.length === expectedBuffer.length &&
      timingSafeEqual(candidateBuffer, expectedBuffer)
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