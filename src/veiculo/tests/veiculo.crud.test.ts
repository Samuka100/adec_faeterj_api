import request from 'supertest';
import jwt from 'jsonwebtoken';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

const { findByIdMock, findByIdAndUpdateMock, findOneMock, saveMock } =
  vi.hoisted(() => ({
    findByIdMock: vi.fn(),
    findByIdAndUpdateMock: vi.fn(),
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

    static findById = findByIdMock;
    static findByIdAndUpdate = findByIdAndUpdateMock;
    static findOne = findOneMock;
  }

  return { VeiculoModel: MockVeiculoModel };
});

import { app } from '../../app.js';

const findById = findByIdMock;
const findByIdAndUpdate = findByIdAndUpdateMock;
const findOne = findOneMock;
const save = saveMock;

const id = '507f1f77bcf86cd799439011';
const userId = '507f1f77bcf86cd799439019';
const testSecret = 'veiculo-test-secret';
const previousSecret = process.env.ACCESS_TOKEN_SECRET;
const token = jwt.sign(
  { _id: userId, email: 'admin@example.com', role: 'ADMIN' },
  testSecret
);
const cookie = `token=${token}`;
const veiculoInput = {
  name: 'Toyota Corolla',
  modelo: 'XEi 2.0',
  ano: 2022,
  cor: 'Prata',
  tipo: 'Sedan',
  placa: 'ABC1D23',
  preco: 135000,
  status: 'DISPONIVEL',
};
const veiculo = {
  _id: id,
  ...veiculoInput,
  ano: veiculoInput.ano,
  placa: 'abc1d23',
  createdBy: userId,
  updatedBy: userId,
};

const makeVeiculoDocument = () => {
  const document = { ...veiculo, isNew: false };
  return Object.assign(document, {
    save: (options?: unknown) => save(document, options),
  });
};

describe('CRUD /veiculo/:id', () => {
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

  it('consulta um veículo pelo ID', async () => {
    findById.mockResolvedValue(veiculo as never);

    const res = await request(app).get(`/veiculo/${id}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      success: true,
      message: 'Veículo encontrado com sucesso',
      data: { _id: id },
    });
    expect(findById).toHaveBeenCalledWith(id);
  });

  it('devolve 400 para um ID inválido', async () => {
    const res = await request(app).get('/veiculo/invalido');

    expect(res.status).toBe(400);
    expect(res.body).toEqual({
      success: false,
      message: 'Identificador de veículo inválido',
    });
    expect(findById).not.toHaveBeenCalled();
  });

  it('devolve 404 quando o veículo não existe', async () => {
    findById.mockResolvedValue(null as never);

    const res = await request(app).get(`/veiculo/${id}`);

    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Veículo não encontrado');
  });

  it('atualiza todos os dados de um veículo', async () => {
    findOne.mockResolvedValue(null as never);
    findById.mockResolvedValue(makeVeiculoDocument() as never);
    save.mockResolvedValue(veiculo as never);

    const res = await request(app)
      .put(`/veiculo/${id}`)
      .set('Cookie', cookie)
      .send(veiculoInput);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      success: true,
      message: 'Veículo atualizado com sucesso',
      data: { _id: id },
    });
    expect(findOne).toHaveBeenCalledWith({
      placa: 'abc1d23',
      _id: { $ne: id },
    });
    expect(findById).toHaveBeenCalledWith(id);
    expect(save).toHaveBeenCalledOnce();
    const [updatedEntity] = save.mock.calls[0];
    expect(updatedEntity).toMatchObject({
      ...veiculoInput,
      placa: 'abc1d23',
      updatedAt: expect.any(Date),
    });
    expect(updatedEntity.createdBy.toString()).toBe(userId);
    expect(updatedEntity.updatedBy.toString()).toBe(userId);
  });

  it('não atualiza o veículo quando a placa pertence a outro registro', async () => {
    findOne.mockResolvedValue({ _id: 'outro' } as never);

    const res = await request(app)
      .put(`/veiculo/${id}`)
      .set('Cookie', cookie)
      .send(veiculoInput);

    expect(res.status).toBe(409);
    expect(res.body.message).toBe('Veículo já existe');
    expect(findByIdAndUpdate).not.toHaveBeenCalled();
  });

  it('devolve 404 se o veículo a atualizar não existe', async () => {
    findOne.mockResolvedValue(null as never);
    findById.mockResolvedValue(null as never);

    const res = await request(app)
      .put(`/veiculo/${id}`)
      .set('Cookie', cookie)
      .send(veiculoInput);

    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Veículo não encontrado');
  });

  it('exclui um veículo', async () => {
    findByIdAndUpdate.mockResolvedValue({
      ...veiculo,
      status: 'INATIVO',
      updatedBy: userId,
    } as never);

    const res = await request(app)
      .delete(`/veiculo/${id}`)
      .set('Cookie', cookie);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      success: true,
      message: 'Veículo desativado com sucesso',
    });
    expect(findByIdAndUpdate).toHaveBeenCalledWith(
      id,
      { status: 'INATIVO', updatedBy: userId },
      { new: true, runValidators: true }
    );
  });

  it('devolve 404 ao excluir um veículo inexistente', async () => {
    findByIdAndUpdate.mockResolvedValue(null as never);

    const res = await request(app)
      .delete(`/veiculo/${id}`)
      .set('Cookie', cookie);

    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Veículo não encontrado');
  });
});
