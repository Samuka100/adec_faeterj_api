import request from 'supertest';
import jwt from 'jsonwebtoken';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

const { findOneMock, saveMock } = vi.hoisted(() => ({
  findOneMock: vi.fn(),
  saveMock: vi.fn(),
}));

vi.mock('../models/veiculo.model.js', () => {
  class MockVeiculoModel {
    isNew = true;

    constructor(init: object = {}) {
      Object.assign(this, init);
    }

    save(options?: unknown) {
      return saveMock(this, options);
    }

    static findOne = findOneMock;
  }

  return { VeiculoModel: MockVeiculoModel };
});

import { app } from '../../app.js';
import { VeiculoStatus } from '../../enum/veiculo-status.enum.js';

const findOne = findOneMock;
const save = saveMock;

const userId = '507f1f77bcf86cd799439019';
const testSecret = 'veiculo-test-secret';
const previousSecret = process.env.ACCESS_TOKEN_SECRET;
const token = jwt.sign(
  { _id: userId, email: 'admin@example.com', role: 'ADMIN' },
  testSecret
);
const cookie = `token=${token}`;

const veiculo = {
  name: 'Toyota Corolla',
  modelo: 'XEi 2.0',
  ano: 2022,
  cor: 'Prata',
  tipo: 'Sedan',
  placa: 'ABC1D23',
  preco: 135000,
  status: VeiculoStatus.DISPONIVEL,
};

describe('POST /veiculo', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.ACCESS_TOKEN_SECRET = testSecret;
  });

  afterAll(() => {
    if (previousSecret === undefined) {
      delete process.env.ACCESS_TOKEN_SECRET;
    } else {
      process.env.ACCESS_TOKEN_SECRET = previousSecret;
    }
  });

  it('cadastra veículo e devolve 201', async () => {
    findOne.mockResolvedValue(null as never);
    save.mockResolvedValue({
      _id: 'veiculo123',
      ...veiculo,
      placa: 'abc1d23',
      createdBy: userId,
      updatedBy: userId,
    } as never);

    const res = await request(app)
      .post('/veiculo')
      .set('Cookie', cookie)
      .send(veiculo);

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      success: true,
      message: 'Veículo criado com sucesso',
      data: { _id: 'veiculo123', placa: 'abc1d23' },
    });
    expect(findOne).toHaveBeenCalledWith({ placa: 'abc1d23' });
    expect(save).toHaveBeenCalledOnce();
    const [createdVeiculo] = save.mock.calls[0];
    expect(createdVeiculo).toMatchObject({
      ...veiculo,
      placa: 'abc1d23',
      createdAt: expect.any(Date),
      updatedAt: expect.any(Date),
    });
    expect(createdVeiculo.createdBy.toString()).toBe(userId);
    expect(createdVeiculo.updatedBy.toString()).toBe(userId);
  });

  it('devolve 409 quando a placa já está cadastrada', async () => {
    findOne.mockResolvedValue({ _id: 'existente' } as never);

    const res = await request(app)
      .post('/veiculo')
      .set('Cookie', cookie)
      .send(veiculo);

    expect(res.status).toBe(409);
    expect(res.body).toEqual({
      success: false,
      message: 'Veículo já existe',
    });
    expect(save).not.toHaveBeenCalled();
  });

  it('devolve 400 quando a placa não tem sete caracteres', async () => {
    const res = await request(app)
      .post('/veiculo')
      .set('Cookie', cookie)
      .send({ ...veiculo, placa: 'ABC123' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe('Erro de validação');
    expect(res.body.errors).toEqual(expect.any(Array));
    expect(findOne).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
  });

  it('devolve 400 para um status inválido', async () => {
    const res = await request(app)
      .post('/veiculo')
      .set('Cookie', cookie)
      .send({ ...veiculo, status: 'ALUGADO' });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Erro de validação');
    expect(save).not.toHaveBeenCalled();
  });

  it('rejeita ano que não seja inteiro', async () => {
    const res = await request(app)
      .post('/veiculo')
      .set('Cookie', cookie)
      .send({ ...veiculo, ano: 2022.5 });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Erro de validação');
    expect(save).not.toHaveBeenCalled();
  });

  it('devolve erro no formato padrão quando ocorre uma falha inesperada', async () => {
    findOne.mockRejectedValue(new Error('falha no banco'));

    const res = await request(app)
      .post('/veiculo')
      .set('Cookie', cookie)
      .send(veiculo);

    expect(res.status).toBe(500);
    expect(res.body).toEqual({
      success: false,
      message: 'Internal server error',
    });
  });

  it('exige autenticação para cadastrar um veículo', async () => {
    const res = await request(app).post('/veiculo').send(veiculo);

    expect(res.status).toBe(401);
    expect(save).not.toHaveBeenCalled();
  });

  it('impede USER de cadastrar veículos', async () => {
    const userToken = jwt.sign(
      { _id: userId, email: 'user@example.com', role: 'USER' },
      testSecret
    );
    const res = await request(app)
      .post('/veiculo')
      .set('Cookie', `token=${userToken}`)
      .send(veiculo);

    expect(res.status).toBe(403);
    expect(save).not.toHaveBeenCalled();
  });
});
