import { body, error, ref, success } from '../helpers.js';

export const locacaoPaths = {
  '/locacao': {
    post: {
      tags: ['Locação'],
      summary: 'Cria uma nova locação',
      description:
        'Obtém userId do JWT no cookie de autenticação e calcula valorTotal no backend.',
      security: [{ cookieAuth: [] }],
      ...body('CreateLocacaoDto'),
      responses: {
        201: success('Locação criada', ref('Locacao')),
        400: error('ValidationError'),
        401: error('Unauthorized'),
        500: error('InternalError'),
      },
    },
    get: {
      tags: ['Locação'],
      summary: 'Lista as locações cadastradas',
      description: 'Devolve todas as locações cadastradas.',
      responses: {
        200: success('Lista de locações', {
          type: 'array',
          items: ref('Locacao'),
        }),
        500: error('InternalError'),
      },
    },
  },
  '/locacao/{id}': {
    parameters: [
      {
        name: 'id',
        in: 'path',
        required: true,
        schema: { type: 'string' },
        description: 'Identificador MongoDB da locação',
      },
    ],
    get: {
      tags: ['Locação'],
      summary: 'Consulta uma locação',
      responses: {
        200: success('Locação encontrada', ref('Locacao')),
        400: error('BadRequest'),
        404: error('NotFound'),
        500: error('InternalError'),
      },
    },
    put: {
      tags: ['Locação'],
      summary: 'Atualiza uma locação',
      ...body('CreateLocacaoDto'),
      responses: {
        200: success('Locação atualizada', ref('Locacao')),
        400: error('ValidationError'),
        404: error('NotFound'),
        500: error('InternalError'),
      },
    },
    delete: {
      tags: ['Locação'],
      summary: 'Exclui uma locação',
      responses: {
        200: success('Locação excluída'),
        400: error('BadRequest'),
        404: error('NotFound'),
        500: error('InternalError'),
      },
    },
  },
};
