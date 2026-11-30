import { body, error, ref, success } from '../helpers.js';

const paginationResponse = {
  type: 'object',
  properties: {
    content: { type: 'array', items: ref('Veiculo') },
    totalRecords: { type: 'integer', example: 18 },
    totalPages: { type: 'integer', example: 2 },
    currentPage: { type: 'integer', example: 0 },
    pageSize: { type: 'integer', example: 10 },
  },
};

export const veiculoPaths = {
  '/veiculo': {
    post: {
      tags: ['Veículo'],
      summary: 'Cria um novo veículo',
      description:
        'Somente ADMIN pode cadastrar veículos. Devolve os detalhes do veículo criado.',
      security: [{ cookieAuth: [] }],
      ...body('CreateVeiculoDto'),
      responses: {
        201: success('Veículo criado', ref('Veiculo')),
        400: error('ValidationError'),
        401: error('Unauthorized'),
        403: error('Forbidden'),
        409: error('VehicleConflict'),
        500: error('InternalError'),
      },
    },
    get: {
      tags: ['Veículo'],
      summary: 'Lista veículos com paginação',
      description: 'Devolve uma página dos veículos cadastrados.',
      parameters: [
        {
          name: 'pageStart',
          in: 'query',
          required: true,
          schema: { type: 'integer', minimum: 0 },
          description: 'Índice da página, começando em zero',
        },
        {
          name: 'pageSize',
          in: 'query',
          required: true,
          schema: { type: 'integer', minimum: 5, maximum: 100 },
          description: 'Quantidade de veículos por página',
        },
        {
          name: 'pageSort',
          in: 'query',
          required: false,
          schema: {
            type: 'string',
            enum: [
              'name',
              'modelo',
              'ano',
              'cor',
              'tipo',
              'placa',
              'preco',
              'status',
              'createdAt',
              'updatedAt',
            ],
          },
        },
        {
          name: 'pageOrder',
          in: 'query',
          required: false,
          schema: { type: 'string', enum: ['ASC', 'DESC'] },
        },
      ],
      responses: {
        200: success('Página de veículos', paginationResponse),
        400: error('ValidationError'),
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
      security: [{ cookieAuth: [] }],
      description: 'Somente ADMIN pode atualizar veículos.',
      ...body('CreateVeiculoDto'),
      responses: {
        200: success('Veículo atualizado', ref('Veiculo')),
        400: error('BadRequest'),
        401: error('Unauthorized'),
        403: error('Forbidden'),
        404: error('NotFound'),
        409: error('VehicleConflict'),
        500: error('InternalError'),
      },
    },
    delete: {
      tags: ['Veículo'],
      summary: 'Desativa um veículo',
      security: [{ cookieAuth: [] }],
      description: 'Somente ADMIN pode desativar veículos.',
      responses: {
        200: success('Veículo desativado'),
        400: error('BadRequest'),
        401: error('Unauthorized'),
        403: error('Forbidden'),
        404: error('NotFound'),
        500: error('InternalError'),
      },
    },
  },
};
