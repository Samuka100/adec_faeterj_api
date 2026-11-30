import { body, error, ref, success } from '../helpers.js';

export const veiculoPaths = {
  '/veiculo': {
    post: {
      tags: ['Veículo'],
      summary: 'Cria um novo veículo',
      description:
        'Cria um veículo e devolve os detalhes do veículo criado.',
      ...body('CreateVeiculoDto'),
      responses: {
        201: success('Veículo criado', ref('Veiculo')),
        400: error('ValidationError'),
        409: error('VehicleConflict'),
        500: error('InternalError'),
      },
    },
    get: {
      tags: ['Veículo'],
      summary: 'Lista os veículos cadastrados',
      description: 'Devolve todos os veículos cadastrados.',
      responses: {
        200: success('Lista de veículos', { type: 'array', items: ref('Veiculo') }),
        500: error('InternalError'),
      },
    },
  },
  '/veiculo/{id}': {
    parameters: [
      {
        name: 'id',
        in: 'path',
        required: true,
        schema: { type: 'string' },
        description: 'Identificador MongoDB do veículo',
      },
    ],
    get: {
      tags: ['Veículo'],
      summary: 'Consulta um veículo',
      responses: {
        200: success('Veículo encontrado', ref('Veiculo')),
        400: error('BadRequest'),
        404: error('NotFound'),
        500: error('InternalError'),
      },
    },
    put: {
      tags: ['Veículo'],
      summary: 'Atualiza um veículo',
      ...body('CreateVeiculoDto'),
      responses: {
        200: success('Veículo atualizado', ref('Veiculo')),
        400: error('BadRequest'),
        404: error('NotFound'),
        409: error('VehicleConflict'),
        500: error('InternalError'),
      },
    },
    delete: {
      tags: ['Veículo'],
      summary: 'Exclui um veículo',
      responses: {
        200: success('Veículo excluído'),
        400: error('BadRequest'),
        404: error('NotFound'),
        500: error('InternalError'),
      },
    },
  },
};
