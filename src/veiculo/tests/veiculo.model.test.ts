import { describe, expect, it } from 'vitest';
import { VeiculoStatus } from '../../enum/veiculo-status.enum.js';
import { VeiculoModel } from '../models/veiculo.model.js';

describe('VeiculoModel', () => {
  it('define DISPONIVEL como status padrão', () => {
    const veiculo = new VeiculoModel();

    expect(veiculo.status).toBe(VeiculoStatus.DISPONIVEL);
  });
});
