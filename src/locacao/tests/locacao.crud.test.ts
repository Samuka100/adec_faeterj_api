import request from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

const {
  findMock,
  findByIdMock,
  findByIdAndUpdateMock,
  findConflictMock,
  findVehicleByIdMock,
  updateVehicleMock,
  saveMock,
} = vi.hoisted(() => ({
  findMock: vi.fn(),
  findByIdMock: vi.fn(),
  findByIdAndUpdateMock: vi.fn(),
  findConflictMock: vi.fn(),
  findVehicleByIdMock: vi.fn(),
  updateVehicleMock: vi.fn(),
  saveMock: vi.fn(),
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

    static find = findMock;
    static findById = findByIdMock;
    static findByIdAndUpdate = findByIdAndUpdateMock;
    static findOne = findConflictMock;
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

const find = findMock;
const findById = findByIdMock;
const findByIdAndUpdate = findByIdAndUpdateMock;
const findConflict = findConflictMock;
const findVehicleById = findVehicleByIdMock;
const updateVehicle = updateVehicleMock;
const save = saveMock;
const transaction = vi.spyOn(mongoose.connection, 'transaction');
const session = { id: 'test-session' } as never;
const id = '507f1f77bcf86cd799439013';
const userId = '507f1f77bcf86cd799439011';
const testSecret = 'locacao-test-secret';
const previousSecret = process.env.ACCESS_TOKEN_SECRET;
const token = jwt.sign(
  { _id: userId, email: 'cliente@example.com', role: 'USER' },
  testSecret
);
const cookie = `token=${token}`;
const locacaoInput = {
  veiculoId: '507f1f77bcf86cd799439012',
  dataRetirada: '2026-01-01T10:00:00.000Z',
  dataPrevisaoDevolucao: '2026-01-04T10:00:00.000Z',
  dataDevolucaoReal: '2026-01-02T11:00:00.000Z',
  valorDiaria: 50,
  status: 'CONCLUIDA',
};
const locacao = {
  _id: id,
  userId,
  createdBy: userId,
  updatedBy: userId,
  ...locacaoInput,
  valorTotal: 100,
};

const makeLocacaoDocument = () => {
  const document = { ...locacao, isNew: false };
  return Object.assign(document, {
    save: (options?: unknown) => save(document, options),
  });
};

describe('CRUD /locacao/:id', () => {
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

  it('lista as locações', async () => {
    find.mockResolvedValue([locacao] as never);

    const res = await request(app)
      .get('/locacao')
      .set('Cookie', cookie);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      success: true,
      message: 'Locações listadas com sucesso',
      data: [{ _id: id }],
    });
    expect(find).toHaveBeenCalledOnce();
  });

  it('consulta uma locação pelo ID', async () => {
    findById.mockResolvedValue(locacao as never);

    const res = await request(app)
      .get(`/locacao/${id}`)
      .set('Cookie', cookie);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      success: true,
      message: 'Locação encontrada com sucesso',
      data: { _id: id },
    });
    expect(findById).toHaveBeenCalledWith(id);
  });

  it('recalcula o total com a data de devolução real ao atualizar', async () => {
    findById.mockReturnValue({
      session: vi.fn().mockResolvedValue(makeLocacaoDocument()),
    } as never);
    save.mockResolvedValue(locacao as never);

    const res = await request(app)
      .put(`/locacao/${id}`)
      .set('Cookie', cookie)
      .send(locacaoInput);

    expect(res.status).toBe(200);
    expect(res.body.data.valorTotal).toBe(100);
    expect(save).toHaveBeenCalledOnce();
    expect(save.mock.calls[0][1]).toEqual({ session });
    const [updatedEntity] = save.mock.calls[0];
    expect(updatedEntity).toMatchObject({
      ...locacaoInput,
      dataRetirada: new Date(locacaoInput.dataRetirada),
      dataPrevisaoDevolucao: new Date(locacaoInput.dataPrevisaoDevolucao),
      dataDevolucaoReal: new Date(locacaoInput.dataDevolucaoReal),
      valorTotal: 100,
      updatedAt: expect.any(Date),
    });
    expect(updatedEntity.createdBy.toString()).toBe(userId);
    expect(updatedEntity.userId.toString()).toBe(userId);
    expect(updatedEntity.updatedBy.toString()).toBe(userId);
    expect(transaction).toHaveBeenCalledOnce();
  });

  it('valida disponibilidade e outros conflitos ao atualizar uma locação ativa', async () => {
    const pendingInput = {
      ...locacaoInput,
      dataDevolucaoReal: undefined,
      status: LocacaoStatus.PENDENTE,
    };
    const conflictQuery = { session: vi.fn().mockResolvedValue(null) };
    findById.mockReturnValue({
      session: vi.fn().mockResolvedValue(makeLocacaoDocument()),
    } as never);
    findVehicleById.mockReturnValue({
      session: vi.fn().mockResolvedValue({
        _id: pendingInput.veiculoId,
        status: VeiculoStatus.DISPONIVEL,
      }),
    });
    updateVehicle.mockResolvedValue({ matchedCount: 1 });
    findConflict.mockReturnValue(conflictQuery);
    save.mockResolvedValue(locacao as never);

    const res = await request(app)
      .put(`/locacao/${id}`)
      .set('Cookie', cookie)
      .send(pendingInput);

    expect(res.status).toBe(200);
    expect(findConflict).toHaveBeenCalledWith({
      veiculoId: pendingInput.veiculoId,
      status: {
        $in: [
          LocacaoStatus.PENDENTE,
          LocacaoStatus.CONFIRMADA,
          LocacaoStatus.EM_ANDAMENTO,
        ],
      },
      dataRetirada: {
        $lt: new Date(pendingInput.dataPrevisaoDevolucao),
      },
      dataPrevisaoDevolucao: {
        $gt: new Date(pendingInput.dataRetirada),
      },
      _id: { $ne: id },
    });
    expect(conflictQuery.session).toHaveBeenCalledWith(session);
    expect(updateVehicle).toHaveBeenCalledWith(
      { _id: pendingInput.veiculoId, status: VeiculoStatus.DISPONIVEL },
      { $inc: { __v: 1 } },
      { session, timestamps: false }
    );
    expect(save).toHaveBeenCalledOnce();
  });

  it('rejeita atualização ativa quando o período conflita com outra locação', async () => {
    findById.mockReturnValue({
      session: vi.fn().mockResolvedValue(makeLocacaoDocument()),
    } as never);
    findVehicleById.mockReturnValue({
      session: vi.fn().mockResolvedValue({
        _id: locacaoInput.veiculoId,
        status: VeiculoStatus.DISPONIVEL,
      }),
    });
    updateVehicle.mockResolvedValue({ matchedCount: 1 });
    findConflict.mockReturnValue({
      session: vi.fn().mockResolvedValue({ _id: 'outra-locacao' }),
    });

    const res = await request(app)
      .put(`/locacao/${id}`)
      .set('Cookie', cookie)
      .send({
        ...locacaoInput,
        dataDevolucaoReal: undefined,
        status: LocacaoStatus.PENDENTE,
      });

    expect(res.status).toBe(409);
    expect(res.body.message).toBe(
      'Veículo já possui locação no período informado'
    );
    expect(save).not.toHaveBeenCalled();
  });

  it('cancela uma locação sem removê-la', async () => {
    findById.mockReturnValue({
      session: vi.fn().mockResolvedValue({
        ...locacao,
        status: 'PENDENTE',
      }),
    } as never);
    findByIdAndUpdate.mockResolvedValue({
      ...locacao,
      status: 'CANCELADA',
      updatedBy: userId,
    } as never);

    const res = await request(app)
      .delete(`/locacao/${id}`)
      .set('Cookie', cookie);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      success: true,
      message: 'Locação cancelada com sucesso',
    });
    expect(findByIdAndUpdate).toHaveBeenCalledWith(
      id,
      { status: 'CANCELADA', updatedBy: userId },
      { new: true, runValidators: true, session }
    );
    expect(transaction).toHaveBeenCalledOnce();
  });

  it('não permite ao cliente cancelar locação de outra pessoa', async () => {
    findById.mockReturnValue({
      session: vi.fn().mockResolvedValue({
        ...locacao,
        userId: '507f1f77bcf86cd799439099',
        status: 'PENDENTE',
      }),
    } as never);

    const res = await request(app)
      .delete(`/locacao/${id}`)
      .set('Cookie', cookie);

    expect(res.status).toBe(403);
    expect(res.body.message).toBe(
      'Usuário não pode cancelar esta locação'
    );
    expect(findByIdAndUpdate).not.toHaveBeenCalled();
  });

  it('retorna 404 para locação inexistente', async () => {
    findById.mockResolvedValue(null as never);

    const res = await request(app)
      .get(`/locacao/${id}`)
      .set('Cookie', cookie);

    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Locação não encontrada');
  });
});
