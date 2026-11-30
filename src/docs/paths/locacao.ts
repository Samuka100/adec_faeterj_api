import { body, error, ref, success } from '../helpers.js';

export const locacaoPaths = {
  '/locacao': {
    post: {
      tags: ['Locação'],
      summary: 'Cria uma nova locação',
      description:
        'Disponível para clientes USER. Obtém userId do JWT, inicia em PENDENTE, usa o preço atual do veículo como diária, verifica conflitos na transação e calcula valorTotal no backend.',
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
      description:
        'Clientes USER veem apenas as próprias locações; ADMIN pode consultar todas.',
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
    delete: {
      tags: ['Locação'],
      summary: 'Cancela uma locação',
      description:
        'USER pode cancelar somente a própria locação PENDENTE. ADMIN pode cancelar locações PENDENTE ou CONFIRMADA.',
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
  '/locacao/{id}/status': {
    parameters: [
      {
        name: 'id',
        in: 'path',
        required: true,
        schema: { type: 'string' },
        description: 'Identificador MongoDB da locação',
      },
    ],
    patch: {
      tags: ['Locação'],
      summary: 'Atualiza o status da locação',
      description:
        'Transições válidas: PENDENTE → CONFIRMADA ou CANCELADA; CONFIRMADA → EM_ANDAMENTO ou CANCELADA; EM_ANDAMENTO → CONCLUIDA. As transições administrativas são restritas a ADMIN, exceto o cancelamento da própria locação PENDENTE pelo USER. PENDENTE, CONFIRMADA e EM_ANDAMENTO bloqueiam períodos conflitantes. CONCLUIDA exige dataDevolucaoReal.',
      security: [{ cookieAuth: [] }],
      ...body('UpdateLocacaoStatusDto'),
      responses: {
        200: success('Status da locação atualizado', ref('Locacao')),
        400: error('ValidationError'),
        401: error('Unauthorized'),
        403: error('Forbidden'),
        404: error('NotFound'),
        409: error('RentalConflict'),
        500: error('InternalError'),
      },
    },
  },
};
