import request from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

const {
  saveMock,
  findOneMock,
  findVehicleByIdMock,
  updateVehicleMock,
} = vi.hoisted(() => ({
  saveMock: vi.fn(),
  findOneMock: vi.fn(),
  findVehicleByIdMock: vi.fn(),
  updateVehicleMock: vi.fn(),
}));

vi.mock('../models/locacao.model.js', () => {
  class MockLocacaoModel {
    isNew = true;

    constructor(init: object = {}) {
      Object.assign(this, init);
    }

    save(options?: unknown) {
      return saveMock(this, options);
    }

    static findOne = findOneMock;
  }

  return { LocacaoModel: MockLocacaoModel };
});

vi.mock('../../veiculo/models/veiculo.model.js', () => ({
  VeiculoModel: {
    findById: findVehicleByIdMock,
    updateOne: updateVehicleMock,
  },
}));

import { app } from '../../app.js';
import { LocacaoStatus } from '../../enum/locacao-status.enum.js';
import { VeiculoStatus } from '../../enum/veiculo-status.enum.js';

const save = saveMock;
const findOne = findOneMock;
const findVehicleById = findVehicleByIdMock;
const updateVehicle = updateVehicleMock;
const transaction = vi.spyOn(mongoose.connection, 'transaction');
const session = { id: 'test-session' } as never;
const userId = '507f1f77bcf86cd799439011';
const testSecret = 'locacao-test-secret';
const previousSecret = process.env.ACCESS_TOKEN_SECRET;
const veiculoId = '507f1f77bcf86cd799439012';
const veiculo = {
  _id: veiculoId,
  status: VeiculoStatus.DISPONIVEL,
  preco: 100,
};
const locacaoInput = {
  veiculoId,
  dataRetirada: '2026-01-01T10:00:00.000Z',
  dataPrevisaoDevolucao: '2026-01-03T11:00:00.000Z',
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
    findVehicleById.mockReturnValue({
      session: vi.fn().mockResolvedValue(veiculo),
    });
    updateVehicle.mockResolvedValue({ matchedCount: 1 });
    findOne.mockReturnValue({
      session: vi.fn().mockResolvedValue(null),
    });
  });

  afterAll(() => {
    if (previousSecret === undefined) {
      delete process.env.ACCESS_TOKEN_SECRET;
    } else {
      process.env.ACCESS_TOKEN_SECRET = previousSecret;
    }
  });

  it('cria locação e calcula valorTotal arredondando períodos parciais', async () => {
    save.mockResolvedValue({
      _id: '507f1f77bcf86cd799439013',
      ...locacaoInput,
      userId,
      createdBy: userId,
      updatedBy: userId,
      valorDiaria: veiculo.preco,
      status: LocacaoStatus.PENDENTE,
      valorTotal: 300,
    } as never);

    const res = await createRequest(locacaoInput);

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      success: true,
      message: 'Locação criada com sucesso',
      data: { valorTotal: 300 },
    });
    expect(transaction).toHaveBeenCalledOnce();
    expect(findVehicleById).toHaveBeenCalledWith(veiculoId);
    expect(updateVehicle).toHaveBeenCalledWith(
      {
        _id: veiculoId,
        $or: [
          { status: VeiculoStatus.DISPONIVEL },
          { status: { $exists: false } },
        ],
      },
      {
        $set: { status: VeiculoStatus.DISPONIVEL },
        $inc: { __v: 1 },
      },
      { session, timestamps: false }
    );
    expect(findOne).toHaveBeenCalledWith({
      veiculoId,
      status: {
        $in: [
          LocacaoStatus.PENDENTE,
          LocacaoStatus.CONFIRMADA,
          LocacaoStatus.EM_ANDAMENTO,
        ],
      },
      dataRetirada: { $lt: new Date(locacaoInput.dataPrevisaoDevolucao) },
      dataPrevisaoDevolucao: { $gt: new Date(locacaoInput.dataRetirada) },
    });
    expect(save).toHaveBeenCalledOnce();
    expect(save.mock.calls[0][1]).toEqual({ session });
    const [createdLocacao] = save.mock.calls[0];
    expect(createdLocacao).toMatchObject({
      ...locacaoInput,
      dataRetirada: new Date(locacaoInput.dataRetirada),
      dataPrevisaoDevolucao: new Date(locacaoInput.dataPrevisaoDevolucao),
      valorDiaria: veiculo.preco,
      status: LocacaoStatus.PENDENTE,
      valorTotal: 300,
      createdAt: expect.any(Date),
      updatedAt: expect.any(Date),
    });
    expect(createdLocacao.createdBy.toString()).toBe(userId);
    expect(createdLocacao.userId.toString()).toBe(userId);
    expect(createdLocacao.updatedBy.toString()).toBe(userId);
  });

  it('rejeita valorTotal enviado pelo cliente', async () => {
    const res = await createRequest({ ...locacaoInput, valorTotal: 100 });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Erro de validação');
    expect(save).not.toHaveBeenCalled();
  });

  it('não permite que o cliente determine o status ou a diária', async () => {
    const res = await createRequest({
      ...locacaoInput,
      valorDiaria: 1,
      status: LocacaoStatus.CONFIRMADA,
    });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Erro de validação');
    expect(save).not.toHaveBeenCalled();
  });

  it('rejeita locação quando o veículo não existe', async () => {
    findVehicleById.mockReturnValue({
      session: vi.fn().mockResolvedValue(null),
    });

    const res = await createRequest(locacaoInput);

    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Veículo não encontrado');
    expect(updateVehicle).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
  });

  it.each([VeiculoStatus.INDISPONIVEL, VeiculoStatus.INATIVO])(
    'rejeita locação quando o veículo está %s',
    async (status) => {
      findVehicleById.mockReturnValue({
        session: vi.fn().mockResolvedValue({ ...veiculo, status }),
      });

      const res = await createRequest(locacaoInput);

      expect(res.status).toBe(409);
      expect(res.body.message).toBe('Veículo indisponível para locação');
      expect(updateVehicle).not.toHaveBeenCalled();
      expect(save).not.toHaveBeenCalled();
    }
  );

  it('rejeita locação quando já existe conflito no período', async () => {
    findOne.mockReturnValue({
      session: vi.fn().mockResolvedValue({ _id: 'locacao-existente' }),
    });

    const res = await createRequest(locacaoInput);

    expect(res.status).toBe(409);
    expect(res.body.message).toBe(
      'Veículo já possui locação no período informado'
    );
    expect(save).not.toHaveBeenCalled();
  });

  it('rejeita userId enviado no corpo da requisição', async () => {
    const res = await createRequest({ ...locacaoInput, userId });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('Erro de validação');
    expect(save).not.toHaveBeenCalled();
  });

  it('exige autenticação para associar a locação a um usuário', async () => {
    const res = await request(app).post('/locacao').send(locacaoInput);

    expect(res.status).toBe(401);
    expect(save).not.toHaveBeenCalled();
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
    expect(save).not.toHaveBeenCalled();
  });
});
