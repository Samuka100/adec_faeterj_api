import request from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../models/locacao.model.js', () => ({
  LocacaoModel: { create: vi.fn() },
}));

import { app } from '../../app.js';
import { LocacaoModel } from '../models/locacao.model.js';

const create = vi.mocked(LocacaoModel.create);
const transaction = vi.spyOn(mongoose.connection, 'transaction');
const session = { id: 'test-session' } as never;
const userId = '507f1f77bcf86cd799439011';
const testSecret = 'locacao-test-secret';
const previousSecret = process.env.ACCESS_TOKEN_SECRET;
const veiculoId = '507f1f77bcf86cd799439012';
const locacaoInput = {
  veiculoId,
  dataRetirada: '2026-01-01T10:00:00.000Z',
  dataPrevisaoDevolucao: '2026-01-03T11:00:00.000Z',
  valorDiaria: 100,
  status: 'PENDENTE',
};

const createRequest = (body: object) => {
  const token = jwt.sign(
    { _id: userId, email: 'cliente@example.com', role: 'USER' },
    testSecret
  );

  return request(app)
    .post('/locacao')
    .set('Cookie', `token=${token}`)
    .send(body);
};

describe('POST /locacao', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.ACCESS_TOKEN_SECRET = testSecret;
    transaction.mockImplementation(async (callback) => callback(session));
  });

  afterAll(() => {
    if (previousSecret === undefined) {
      delete process.env.ACCESS_TOKEN_SECRET;
    } else {
      process.env.ACCESS_TOKEN_SECRET = previousSecret;
    }
  });

  it('cria locação e calcula valorTotal arredondando períodos parciais', async () => {
    create.mockResolvedValue([{
      _id: '507f1f77bcf86cd799439013',
      ...locacaoInput,
      userId,
      valorTotal: 300,
    }] as never);

    const res = await createRequest(locacaoInput);

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      success: true,
      message: 'Locação criada com sucesso',
      data: { valorTotal: 300 },
    });
    expect(transaction).toHaveBeenCalledOnce();
    expect(create).toHaveBeenCalledWith(
      [
        {
          ...locacaoInput,
          dataRetirada: new Date(locacaoInput.dataRetirada),
          dataPrevisaoDevolucao: new Date(locacaoInput.dataPrevisaoDevolucao),
          dataDevolucaoReal: undefined,
          userId,
          valorTotal: 300,
        },
      ],
      { session }
    );
    expect(create.mock.calls[0][0]).toMatchObject([
      { dataDevolucaoReal: undefined },
    ]);
  });

  it('rejeita valorTotal enviado pelo cliente', async () => {
    const res = await createRequest({ ...locacaoInput, valorTotal: 100 });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Erro de validação');
    expect(create).not.toHaveBeenCalled();
  });

  it('rejeita userId enviado no corpo da requisição', async () => {
    const res = await createRequest({ ...locacaoInput, userId });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Erro de validação');
    expect(create).not.toHaveBeenCalled();
  });

  it('exige autenticação para associar a locação a um usuário', async () => {
    const res = await request(app).post('/locacao').send(locacaoInput);

    expect(res.status).toBe(401);
    expect(create).not.toHaveBeenCalled();
  });

  it('rejeita devolução prevista anterior ou igual à retirada', async () => {
    const res = await createRequest({
      ...locacaoInput,
      dataPrevisaoDevolucao: locacaoInput.dataRetirada,
    });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe(
      'A previsão de devolução deve ser posterior à retirada'
    );
    expect(create).not.toHaveBeenCalled();
  });
});
