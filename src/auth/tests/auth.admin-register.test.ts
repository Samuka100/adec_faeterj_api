import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../models/user.model.js', () => ({
  UserModel: {
    countDocuments: vi.fn(),
    findOne: vi.fn(),
    create: vi.fn(),
  },
}));

import { app } from '../../app.js';
import { UserRole } from '../../enum/user-role.enum.js';
import { UserModel } from '../models/user.model.js';

const countAdmins = vi.mocked(UserModel.countDocuments);
const findOne = vi.mocked(UserModel.findOne);
const create = vi.mocked(UserModel.create);
const accessTokenSecret = 'admin-registration-test-secret';
const bootstrapSecret = 'bootstrap-test-secret-with-at-least-32-chars';
const previousAccessTokenSecret = process.env.ACCESS_TOKEN_SECRET;
const previousBootstrapSecret = process.env.ADMIN_BOOTSTRAP_SECRET;
const adminToken = jwt.sign(
  {
    _id: '507f1f77bcf86cd799439011',
    email: 'admin@example.com',
    role: UserRole.ADMIN,
  },
  accessTokenSecret
);
const userToken = jwt.sign(
  {
    _id: '507f1f77bcf86cd799439012',
    email: 'user@example.com',
    role: UserRole.USER,
  },
  accessTokenSecret
);
const payload = {
  name: 'Novo administrador',
  email: 'ADMIN@example.com',
  password: 'senha-segura',
};

describe('POST /auth/register-admin', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.ACCESS_TOKEN_SECRET = accessTokenSecret;
    process.env.ADMIN_BOOTSTRAP_SECRET = bootstrapSecret;
    countAdmins.mockResolvedValue(0 as never);
    findOne.mockResolvedValue(null as never);
    create.mockResolvedValue({
      _id: { toString: () => '507f1f77bcf86cd799439013' },
      name: payload.name,
      email: 'admin@example.com',
      role: UserRole.ADMIN,
    } as never);
  });

  afterAll(() => {
    if (previousAccessTokenSecret === undefined) {
      delete process.env.ACCESS_TOKEN_SECRET;
    } else {
      process.env.ACCESS_TOKEN_SECRET = previousAccessTokenSecret;
    }

    if (previousBootstrapSecret === undefined) {
      delete process.env.ADMIN_BOOTSTRAP_SECRET;
    } else {
      process.env.ADMIN_BOOTSTRAP_SECRET = previousBootstrapSecret;
    }
  });

  it('cadastra o primeiro ADMIN com o segredo de bootstrap', async () => {
    const res = await request(app)
      .post('/auth/register-admin')
      .send({ ...payload, bootstrapSecret });

    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({
      email: 'admin@example.com',
      role: UserRole.ADMIN,
    });
    expect(res.headers['set-cookie']).toBeUndefined();
    expect(countAdmins).toHaveBeenCalledWith({ role: UserRole.ADMIN });
    expect(create).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'admin@example.com',
        role: UserRole.ADMIN,
      })
    );
  });

  it('permite a um ADMIN autenticado cadastrar outro ADMIN', async () => {
    countAdmins.mockResolvedValue(1 as never);

    const res = await request(app)
      .post('/auth/register-admin')
      .set('Cookie', `token=${adminToken}`)
      .send(payload);

    expect(res.status).toBe(201);
    expect(res.body.data.role).toBe(UserRole.ADMIN);
    expect(countAdmins).not.toHaveBeenCalled();
  });

  it('não permite que um USER cadastre ADMIN depois do bootstrap', async () => {
    countAdmins.mockResolvedValue(1 as never);

    const res = await request(app)
      .post('/auth/register-admin')
      .set('Cookie', `token=${userToken}`)
      .send({ ...payload, bootstrapSecret });

    expect(res.status).toBe(403);
    expect(create).not.toHaveBeenCalled();
  });

  it('rejeita segredo de bootstrap inválido', async () => {
    const res = await request(app)
      .post('/auth/register-admin')
      .send({ ...payload, bootstrapSecret: 'segredo-invalido-com-mais-de-32-caracteres' });

    expect(res.status).toBe(403);
    expect(create).not.toHaveBeenCalled();
  });

  it('informa quando o segredo de bootstrap não está configurado', async () => {
    delete process.env.ADMIN_BOOTSTRAP_SECRET;

    const res = await request(app)
      .post('/auth/register-admin')
      .send({ ...payload, bootstrapSecret });

    expect(res.status).toBe(503);
    expect(create).not.toHaveBeenCalled();
  });

  it('não aceita role enviada no corpo', async () => {
    const res = await request(app)
      .post('/auth/register-admin')
      .send({ ...payload, bootstrapSecret, role: UserRole.ADMIN });

    expect(res.status).toBe(400);
    expect(create).not.toHaveBeenCalled();
  });
});
