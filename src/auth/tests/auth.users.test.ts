import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../models/user.model.js', () => ({
  UserModel: {
    find: vi.fn(),
    findById: vi.fn(),
  },
}));

import { app } from '../../app.js';
import { UserRole } from '../../enum/user-role.enum.js';
import { UserModel } from '../models/user.model.js';

const find = vi.mocked(UserModel.find);
const findById = vi.mocked(UserModel.findById);
const accessTokenSecret = 'auth-users-test-secret';
const previousAccessTokenSecret = process.env.ACCESS_TOKEN_SECRET;
const token = jwt.sign(
  {
    _id: '507f1f77bcf86cd799439011',
    email: 'admin@example.com',
    role: UserRole.ADMIN,
  },
  accessTokenSecret
);

describe('Rotas de usuários autenticados', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.ACCESS_TOKEN_SECRET = accessTokenSecret;
  });

  afterAll(() => {
    if (previousAccessTokenSecret === undefined) {
      delete process.env.ACCESS_TOKEN_SECRET;
    } else {
      process.env.ACCESS_TOKEN_SECRET = previousAccessTokenSecret;
    }
  });

  describe('GET /auth', () => {
    it('lista os usuários sem devolver a senha', async () => {
      const select = vi.fn().mockResolvedValue([
        {
          _id: { toString: () => '507f1f77bcf86cd799439012' },
          name: 'Usuário Teste',
          email: 'user@example.com',
          role: UserRole.USER,
        },
      ]);
      find.mockReturnValue({ select } as never);

      const res = await request(app)
        .get('/auth')
        .set('Cookie', `token=${token}`);

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        success: true,
        message: 'Lista de usuários obtida com sucesso!',
        data: [
          {
            _id: '507f1f77bcf86cd799439012',
            name: 'Usuário Teste',
            email: 'user@example.com',
            role: UserRole.USER,
          },
        ],
      });
      expect(select).toHaveBeenCalledWith('-password');
      expect(res.body.data[0]).not.toHaveProperty('password');
    });

    it('rejeita a listagem sem autenticação', async () => {
      const res = await request(app).get('/auth');

      expect(res.status).toBe(401);
      expect(find).not.toHaveBeenCalled();
    });
  });

  describe('DELETE /auth/:userId', () => {
    it('deleta o usuário informado', async () => {
      const deleteOne = vi.fn().mockResolvedValue(undefined);
      findById.mockResolvedValue({
        _id: { toString: () => '507f1f77bcf86cd799439012' },
        deleteOne,
      } as never);

      const res = await request(app)
        .delete('/auth/507f1f77bcf86cd799439012')
        .set('Cookie', `token=${token}`);

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        success: true,
        message: 'Usuário deletado com sucesso!',
      });
      expect(findById).toHaveBeenCalledWith('507f1f77bcf86cd799439012');
      expect(deleteOne).toHaveBeenCalledOnce();
    });

    it('devolve 404 quando o usuário não existe', async () => {
      findById.mockResolvedValue(null as never);

      const res = await request(app)
        .delete('/auth/507f1f77bcf86cd799439099')
        .set('Cookie', `token=${token}`);

      expect(res.status).toBe(404);
      expect(res.body).toMatchObject({
        success: false,
        message: 'Usuário não encontrado',
      });
    });

    it('rejeita a exclusão sem autenticação', async () => {
      const res = await request(app).delete(
        '/auth/507f1f77bcf86cd799439012'
      );

      expect(res.status).toBe(401);
      expect(findById).not.toHaveBeenCalled();
    });
  });
});
