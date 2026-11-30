import request from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';

const {
  findMock,
  findByIdMock,
  findOneAndUpdateMock,
  findConflictMock,
  findVehicleByIdMock,
  updateVehicleMock,
} = vi.hoisted(() => ({
  findMock: vi.fn(),
  findByIdMock: vi.fn(),
  findOneAndUpdateMock: vi.fn(),
  findConflictMock: vi.fn(),
  findVehicleByIdMock: vi.fn(),
  updateVehicleMock: vi.fn(),
}));

vi.mock('../models/locacao.model.js', () => ({
  LocacaoModel: {
    find: findMock,
    findById: findByIdMock,
    findOne: findConflictMock,
    findOneAndUpdate: findOneAndUpdateMock,
  },
}));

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
const findOneAndUpdate = findOneAndUpdateMock;
const findConflict = findConflictMock;
const findVehicleById = findVehicleByIdMock;
const updateVehicle = updateVehicleMock;
const transaction = vi.spyOn(mongoose.connection, 'transaction');
const session = { id: 'test-session' } as never;
const id = '507f1f77bcf86cd799439013';
const userId = '507f1f77bcf86cd799439011';
const otherUserId = '507f1f77bcf86cd799439099';
const adminId = '507f1f77bcf86cd799439098';
const testSecret = 'locacao-test-secret';
const previousSecret = process.env.ACCESS_TOKEN_SECRET;
const cookieFor = (id: string, role: string) => {
  const token = jwt.sign(
    { _id: id, email: `${role.toLowerCase()}@example.com`, role },
    testSecret
  );
  return `token=${token}`;
};
const userCookie = cookieFor(userId, 'USER');
const otherUserCookie = cookieFor(otherUserId, 'USER');
const adminCookie = cookieFor(adminId, 'ADMIN');
const veiculoId = '507f1f77bcf86cd799439012';
const locacao = {
  _id: id,
  userId,
  veiculoId,
  createdBy: userId,
  updatedBy: userId,
  dataRetirada: new Date('2026-01-01T10:00:00.000Z'),
  dataPrevisaoDevolucao: new Date('2026-01-04T10:00:00.000Z'),
  valorDiaria: 100,
  valorTotal: 300,
  status: LocacaoStatus.PENDENTE,
};

const sessionQuery = (result: unknown) => ({
  session: vi.fn().mockResolvedValue(result),
});

describe('GET /locacao', () => {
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

  it('lista apenas as locações do cliente autenticado', async () => {
    find.mockResolvedValue([locacao] as never);

    const res = await request(app)
      .get('/locacao')
      .set('Cookie', userCookie);

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject([{ _id: id }]);
    expect(find).toHaveBeenCalledWith({ userId });
  });

  it('permite que ADMIN liste todas as locações', async () => {
    find.mockResolvedValue([locacao] as never);

    const res = await request(app)
      .get('/locacao')
      .set('Cookie', adminCookie);

    expect(res.status).toBe(200);
    expect(find).toHaveBeenCalledWith({});
  });

  it('consulta a própria locação pelo ID', async () => {
    findById.mockResolvedValue(locacao as never);

    const res = await request(app)
      .get(`/locacao/${id}`)
      .set('Cookie', userCookie);

    expect(res.status).toBe(200);
    expect(res.body.data).toMatchObject({ _id: id });
    expect(findById).toHaveBeenCalledWith(id);
  });

  it('não revela locações de outro cliente', async () => {
    findById.mockResolvedValue(locacao as never);

    const res = await request(app)
      .get(`/locacao/${id}`)
      .set('Cookie', otherUserCookie);

    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Locação não encontrada');
  });

  it('retorna 404 para locação inexistente', async () => {
    findById.mockResolvedValue(null as never);

    const res = await request(app)
      .get(`/locacao/${id}`)
      .set('Cookie', userCookie);

    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Locação não encontrada');
  });
});

describe('PATCH /locacao/:id/status', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.ACCESS_TOKEN_SECRET = testSecret;
    transaction.mockImplementation(async (callback) => callback(session));
  });

  it('permite ADMIN confirmar e revalida o período', async () => {
    findById.mockReturnValue(sessionQuery(locacao) as never);
    findVehicleById.mockReturnValue(
      sessionQuery({
        _id: veiculoId,
        status: VeiculoStatus.DISPONIVEL,
        preco: 100,
      })
    );
    updateVehicle.mockResolvedValue({ matchedCount: 1 });
    findConflict.mockReturnValue(sessionQuery(null));
    findOneAndUpdate.mockResolvedValue({
      ...locacao,
      status: LocacaoStatus.CONFIRMADA,
    } as never);

    const res = await request(app)
      .patch(`/locacao/${id}/status`)
      .set('Cookie', adminCookie)
      .send({ status: LocacaoStatus.CONFIRMADA });

    expect(res.status).toBe(200);
    expect(res.body.data.status).toBe(LocacaoStatus.CONFIRMADA);
    expect(findConflict).toHaveBeenCalledWith({
      veiculoId,
      status: {
        $in: [
          LocacaoStatus.PENDENTE,
          LocacaoStatus.CONFIRMADA,
          LocacaoStatus.EM_ANDAMENTO,
        ],
      },
      dataRetirada: { $lt: locacao.dataPrevisaoDevolucao },
      dataPrevisaoDevolucao: { $gt: locacao.dataRetirada },
      _id: { $ne: id },
    });
    expect(findOneAndUpdate).toHaveBeenCalledWith(
      { _id: id, status: LocacaoStatus.PENDENTE },
      { status: LocacaoStatus.CONFIRMADA, updatedBy: adminId },
      { new: true, runValidators: true, session }
    );
  });

  it('impede cliente de aprovar locação', async () => {
    findById.mockReturnValue(sessionQuery(locacao) as never);

    const res = await request(app)
      .patch(`/locacao/${id}/status`)
      .set('Cookie', userCookie)
      .send({ status: LocacaoStatus.CONFIRMADA });

    expect(res.status).toBe(403);
    expect(findOneAndUpdate).not.toHaveBeenCalled();
  });

  it('exige data de devolução real para concluir', async () => {
    const res = await request(app)
      .patch(`/locacao/${id}/status`)
      .set('Cookie', adminCookie)
      .send({ status: LocacaoStatus.CONCLUIDA });

    expect(res.status).toBe(400);
    expect(findById).not.toHaveBeenCalled();
  });

  it('grava data real ao concluir locação em andamento', async () => {
    const currentLocacao = {
      ...locacao,
      status: LocacaoStatus.EM_ANDAMENTO,
    };
    const dataDevolucaoReal = '2026-01-03T10:00:00.000Z';
    findById.mockReturnValue(sessionQuery(currentLocacao) as never);
    findOneAndUpdate.mockResolvedValue({
      ...currentLocacao,
      status: LocacaoStatus.CONCLUIDA,
      dataDevolucaoReal: new Date(dataDevolucaoReal),
    } as never);

    const res = await request(app)
      .patch(`/locacao/${id}/status`)
      .set('Cookie', adminCookie)
      .send({
        status: LocacaoStatus.CONCLUIDA,
        dataDevolucaoReal,
      });

    expect(res.status).toBe(200);
    expect(findOneAndUpdate).toHaveBeenCalledWith(
      { _id: id, status: LocacaoStatus.EM_ANDAMENTO },
      {
        status: LocacaoStatus.CONCLUIDA,
        updatedBy: adminId,
        dataDevolucaoReal: new Date(dataDevolucaoReal),
      },
      { new: true, runValidators: true, session }
    );
  });

  it('rejeita transição administrativa não permitida', async () => {
    findById.mockReturnValue(
      sessionQuery({ ...locacao, status: LocacaoStatus.CONCLUIDA }) as never
    );

    const res = await request(app)
      .patch(`/locacao/${id}/status`)
      .set('Cookie', adminCookie)
      .send({ status: LocacaoStatus.CONFIRMADA });

    expect(res.status).toBe(409);
    expect(findOneAndUpdate).not.toHaveBeenCalled();
  });
});

describe('DELETE /locacao/:id', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.ACCESS_TOKEN_SECRET = testSecret;
    transaction.mockImplementation(async (callback) => callback(session));
  });

  it('permite ao cliente cancelar a própria locação pendente', async () => {
    findById.mockReturnValue(sessionQuery(locacao) as never);
    findOneAndUpdate.mockResolvedValue({
      ...locacao,
      status: LocacaoStatus.CANCELADA,
    } as never);

    const res = await request(app)
      .delete(`/locacao/${id}`)
      .set('Cookie', userCookie);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      success: true,
      message: 'Locação cancelada com sucesso',
    });
    expect(findOneAndUpdate).toHaveBeenCalledWith(
      { _id: id, status: LocacaoStatus.PENDENTE },
      { status: LocacaoStatus.CANCELADA, updatedBy: userId },
      { new: true, runValidators: true, session }
    );
  });

  it('não permite ao cliente cancelar locação de outra pessoa', async () => {
    findById.mockReturnValue(
      sessionQuery({ ...locacao, userId: otherUserId }) as never
    );

    const res = await request(app)
      .delete(`/locacao/${id}`)
      .set('Cookie', userCookie);

    expect(res.status).toBe(403);
    expect(findOneAndUpdate).not.toHaveBeenCalled();
  });
});
