import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../models/veiculo.model.js', () => ({
  VeiculoModel: {
    findById: vi.fn(),
    findByIdAndUpdate: vi.fn(),
    findByIdAndDelete: vi.fn(),
    findOne: vi.fn(),
  },
}));

import { app } from '../../app.js';
import { VeiculoModel } from '../models/veiculo.model.js';

const findById = vi.mocked(VeiculoModel.findById);
const findByIdAndUpdate = vi.mocked(VeiculoModel.findByIdAndUpdate);
const findByIdAndDelete = vi.mocked(VeiculoModel.findByIdAndDelete);
const findOne = vi.mocked(VeiculoModel.findOne);

const id = '507f1f77bcf86cd799439011';
const veiculoInput = {
  name: 'Toyota Corolla',
  modelo: 'XEi 2.0',
  ano: '2022-01-01',
  cor: 'Prata',
  tipo: 'Sedan',
  placa: 'ABC1D23',
  preco: 135000,
};
const veiculo = {
  _id: id,
  ...veiculoInput,
  ano: new Date(veiculoInput.ano),
  placa: 'abc1d23',
};

describe('CRUD /veiculo/:id', () => {
  beforeEach(() => {
    vi.clearAllMocks();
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
    findByIdAndUpdate.mockResolvedValue(veiculo as never);

    const res = await request(app).put(`/veiculo/${id}`).send(veiculoInput);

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
    expect(findByIdAndUpdate).toHaveBeenCalledWith(
      id,
      { ...veiculoInput, ano: new Date(veiculoInput.ano), placa: 'abc1d23' },
      { new: true, runValidators: true }
    );
  });

  it('não atualiza o veículo quando a placa pertence a outro registro', async () => {
    findOne.mockResolvedValue({ _id: 'outro' } as never);

    const res = await request(app).put(`/veiculo/${id}`).send(veiculoInput);

    expect(res.status).toBe(409);
    expect(res.body.message).toBe('Veículo já existe');
    expect(findByIdAndUpdate).not.toHaveBeenCalled();
  });

  it('devolve 404 se o veículo a atualizar não existe', async () => {
    findOne.mockResolvedValue(null as never);
    findByIdAndUpdate.mockResolvedValue(null as never);

    const res = await request(app).put(`/veiculo/${id}`).send(veiculoInput);

    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Veículo não encontrado');
  });

  it('exclui um veículo', async () => {
    findByIdAndDelete.mockResolvedValue(veiculo as never);

    const res = await request(app).delete(`/veiculo/${id}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      success: true,
      message: 'Veículo excluído com sucesso',
    });
    expect(findByIdAndDelete).toHaveBeenCalledWith(id);
  });

  it('devolve 404 ao excluir um veículo inexistente', async () => {
    findByIdAndDelete.mockResolvedValue(null as never);

    const res = await request(app).delete(`/veiculo/${id}`);

    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Veículo não encontrado');
  });
});
