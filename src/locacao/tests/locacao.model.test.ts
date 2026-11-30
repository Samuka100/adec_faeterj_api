import { describe, expect, it } from 'vitest';
import { LocacaoModel } from '../models/locacao.model.js';

describe('LocacaoModel', () => {
  it('uses the locacoes collection', () => {
    expect(LocacaoModel.collection.collectionName).toBe('locacoes');
  });
});
