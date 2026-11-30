import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../models/veiculo.model.js', () => ({
  VeiculoModel: {
    find: vi.fn(),
    countDocuments: vi.fn(),
  },
}));

import { app } from '../../app.js';
import { VeiculoModel } from '../models/veiculo.model.js';

const find = vi.mocked(VeiculoModel.find);
const countDocuments = vi.mocked(VeiculoModel.countDocuments);

const veiculo = {
  _id: 'veiculo123',
  name: 'Toyota Corolla',
  modelo: 'XEi 2.0',
  ano: 2022,
  cor: 'Prata',
  tipo: 'Sedan',
  placa: 'abc1d23',
  preco: 135000,
};

const findQuery = {
  sort: vi.fn(),
  skip: vi.fn(),
  limit: vi.fn(),
  then: (resolve: (value: typeof veiculo[]) => unknown) =>
    Promise.resolve([veiculo]).then(resolve),
};

describe('GET /veiculo', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    findQuery.sort.mockReturnValue(findQuery);
    findQuery.skip.mockReturnValue(findQuery);
    findQuery.limit.mockReturnValue(findQuery);
    find.mockReturnValue(findQuery as never);
    countDocuments.mockResolvedValue(8 as never);
  });

  it('pagina os veículos, ordena e devolve os metadados', async () => {
    const res = await request(app).get(
      '/veiculo?pageStart=1&pageSize=5&pageSort=ano&pageOrder=DESC'
    );

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      success: true,
      message: 'Veículos listados com sucesso',
      data: {
        content: [{ _id: 'veiculo123', placa: 'abc1d23' }],
        totalRecords: 8,
        totalPages: 2,
        currentPage: 1,
        pageSize: 5,
      },
    });
    expect(find).toHaveBeenCalledWith();
    expect(findQuery.sort).toHaveBeenCalledWith({ ano: -1, _id: 1 });
    expect(findQuery.skip).toHaveBeenCalledWith(5);
    expect(findQuery.limit).toHaveBeenCalledWith(5);
    expect(countDocuments).toHaveBeenCalledWith();
  });

  it('usa ordenação padrão quando não é informada', async () => {
    const res = await request(app).get('/veiculo?pageStart=0&pageSize=5');

    expect(res.status).toBe(200);
    expect(findQuery.sort).toHaveBeenCalledWith({ name: 1, _id: 1 });
  });

  it('rejeita parâmetros de filtro que não fazem parte da listagem', async () => {
    const res = await request(app).get(
      '/veiculo?pageStart=0&pageSize=5&tipo=Sedan'
    );

    expect(res.status).toBe(400);
    expect(find).not.toHaveBeenCalled();
  });

  it('rejeita paginação fora dos limites e campos de ordenação desconhecidos', async () => {
    const invalidPage = await request(app).get(
      '/veiculo?pageStart=-1&pageSize=101'
    );
    const invalidSort = await request(app).get(
      '/veiculo?pageStart=0&pageSize=5&pageSort=__proto__&pageOrder=ASC'
    );

    expect(invalidPage.status).toBe(400);
    expect(invalidSort.status).toBe(400);
    expect(find).not.toHaveBeenCalled();
  });
});
