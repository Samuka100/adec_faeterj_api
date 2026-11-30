import { body, error, ref, success } from '../helpers.js';

export const locacaoPaths = {
  '/locacao': {
    post: {
      tags: ['Locação'],
      summary: 'Cria uma nova locação',
      description:
        'Obtém userId do JWT, verifica disponibilidade e conflitos do veículo na transação e calcula valorTotal no backend.',
      security: [{ cookieAuth: [] }],
      ...body('CreateLocacaoDto'),
      responses: {
        201: success('Locação criada', ref('Locacao')),
        400: error('ValidationError'),
        401: error('Unauthorized'),
        404: error('NotFound'),
        409: error('RentalConflict'),
        500: error('InternalError'),
      },
    },
    get: {
      tags: ['Locação'],
      summary: 'Lista as locações cadastradas',
      description: 'Devolve todas as locações cadastradas.',
      security: [{ cookieAuth: [] }],
      responses: {
        200: success('Lista de locações', {
          type: 'array',
          items: ref('Locacao'),
        }),
        401: error('Unauthorized'),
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
      security: [{ cookieAuth: [] }],
      responses: {
        200: success('Locação encontrada', ref('Locacao')),
        400: error('BadRequest'),
        401: error('Unauthorized'),
        404: error('NotFound'),
        500: error('InternalError'),
      },
    },
    put: {
      tags: ['Locação'],
      summary: 'Atualiza uma locação',
      description:
        'Revalida a disponibilidade e os conflitos do veículo quando a locação permanece ativa.',
      security: [{ cookieAuth: [] }],
      ...body('CreateLocacaoDto'),
      responses: {
        200: success('Locação atualizada', ref('Locacao')),
        400: error('ValidationError'),
        401: error('Unauthorized'),
        404: error('NotFound'),
        409: error('RentalConflict'),
        500: error('InternalError'),
      },
    },
    delete: {
      tags: ['Locação'],
      summary: 'Cancela uma locação',
      security: [{ cookieAuth: [] }],
      responses: {
        200: success('Locação cancelada'),
        400: error('BadRequest'),
        401: error('Unauthorized'),
        403: error('Forbidden'),
        404: error('NotFound'),
        500: error('InternalError'),
      },
    },
  },
};
