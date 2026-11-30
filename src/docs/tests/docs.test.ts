import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { app } from '../../app.js';

describe('Swagger', () => {
  it('GET /docs.json devolve a especificação OpenAPI', async () => {
    const res = await request(app).get('/docs.json');

    expect(res.status).toBe(200);
    expect(res.body.openapi).toMatch(/^3\./);
    expect(res.body.paths).toHaveProperty('/auth/register');
    expect(res.body.paths).toHaveProperty('/auth/register-admin');
    expect(res.body.paths).toHaveProperty('/auth/login');
    expect(
      res.body.paths['/auth/register-admin'].post.security
    ).toEqual([{ cookieAuth: [] }, {}]);
    expect(res.body.components.schemas.RegisterAdminDto.properties).toHaveProperty(
      'bootstrapSecret'
    );
    expect(res.body.paths).toHaveProperty('/veiculo/{id}');
    expect(res.body.paths['/veiculo/{id}']).toHaveProperty('get');
    expect(res.body.paths['/veiculo/{id}']).toHaveProperty('put');
    expect(res.body.paths['/veiculo/{id}']).toHaveProperty('delete');
    expect(res.body.paths).toHaveProperty('/locacao');
    expect(res.body.paths['/locacao/{id}']).toHaveProperty('get');
    expect(res.body.paths['/locacao/{id}']).toHaveProperty('delete');
    expect(res.body.paths).toHaveProperty('/locacao/{id}/status');
    expect(res.body.paths['/locacao/{id}/status']).toHaveProperty('patch');
    expect(res.body.components.schemas).toHaveProperty('CreateVeiculoDto');
    expect(res.body.components.schemas).toHaveProperty('Veiculo');
    expect(res.body.components.schemas).toHaveProperty('CreateLocacaoDto');
    expect(res.body.components.schemas).toHaveProperty(
      'UpdateLocacaoStatusDto'
    );
    expect(res.body.components.schemas).toHaveProperty('Locacao');
    expect(res.body.components.schemas.CreateLocacaoDto.properties).not.toHaveProperty(
      'userId'
    );
    expect(res.body.components.schemas.CreateLocacaoDto.properties).not.toHaveProperty(
      'status'
    );
    expect(res.body.components.schemas.CreateLocacaoDto.properties).not.toHaveProperty(
      'valorDiaria'
    );
    expect(res.body.paths['/locacao'].post.security).toEqual([
      { cookieAuth: [] },
    ]);
    expect(res.body.components.responses).toHaveProperty('BadRequest');
    expect(res.body.components.responses).toHaveProperty('NotFound');
    expect(res.body.components.responses).toHaveProperty('VehicleConflict');
  });

  it('GET /docs/ serve a interface do Swagger UI', async () => {
    const res = await request(app).get('/docs/');

    expect(res.status).toBe(200);
    expect(res.text).toContain('swagger-ui');
  });
});
