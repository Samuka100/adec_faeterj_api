import request from 'supertest';
import mongoose from 'mongoose';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../models/locacao.model.js', () => ({
  LocacaoModel: {
    find: vi.fn(),
    findById: vi.fn(),
    findByIdAndUpdate: vi.fn(),
    findByIdAndDelete: vi.fn(),
    create: vi.fn(),
  },
}));

import { app } from '../../app.js';
import { LocacaoModel } from '../models/locacao.model.js';

const find = vi.mocked(LocacaoModel.find);
const findById = vi.mocked(LocacaoModel.findById);
const findByIdAndUpdate = vi.mocked(LocacaoModel.findByIdAndUpdate);
const findByIdAndDelete = vi.mocked(LocacaoModel.findByIdAndDelete);
const transaction = vi.spyOn(mongoose.connection, 'transaction');
const session = { id: 'test-session' } as never;
const id = '507f1f77bcf86cd799439013';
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
  userId: '507f1f77bcf86cd799439011',
  ...locacaoInput,
  valorTotal: 100,
};

describe('CRUD /locacao/:id', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    transaction.mockImplementation(async (callback) => callback(session));
  });

  it('lista as locações', async () => {
    find.mockResolvedValue([locacao] as never);

    const res = await request(app).get('/locacao');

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

    const res = await request(app).get(`/locacao/${id}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      success: true,
      message: 'Locação encontrada com sucesso',
      data: { _id: id },
    });
    expect(findById).toHaveBeenCalledWith(id);
  });

  it('recalcula o total com a data de devolução real ao atualizar', async () => {
    findByIdAndUpdate.mockResolvedValue(locacao as never);

    const res = await request(app).put(`/locacao/${id}`).send(locacaoInput);

    expect(res.status).toBe(200);
    expect(res.body.data.valorTotal).toBe(100);
    expect(findByIdAndUpdate).toHaveBeenCalledWith(
      id,
      {
        ...locacaoInput,
        dataRetirada: new Date(locacaoInput.dataRetirada),
        dataPrevisaoDevolucao: new Date(locacaoInput.dataPrevisaoDevolucao),
        dataDevolucaoReal: new Date(locacaoInput.dataDevolucaoReal),
        valorTotal: 100,
      },
      { new: true, runValidators: true, session }
    );
    expect(transaction).toHaveBeenCalledOnce();
  });

  it('exclui uma locação', async () => {
    findByIdAndDelete.mockResolvedValue(locacao as never);

    const res = await request(app).delete(`/locacao/${id}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      success: true,
      message: 'Locação excluída com sucesso',
    });
    expect(findByIdAndDelete).toHaveBeenCalledWith(id, { session });
    expect(transaction).toHaveBeenCalledOnce();
  });

  it('retorna 404 para locação inexistente', async () => {
    findById.mockResolvedValue(null as never);

    const res = await request(app).get(`/locacao/${id}`);

    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Locação não encontrada');
  });
});
