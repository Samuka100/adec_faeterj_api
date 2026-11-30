import { body, error, json, ref, success } from '../helpers.js';

export const authPaths = {
  '/auth/register': {
    post: {
      tags: ['Auth'],
      summary: 'Cadastra um novo usuário',
      description:
        'Cria um usuário com role `user` e devolve o token JWT no cookie `token` (httpOnly).',
      ...body('RegisterDto'),
      responses: {
        201: success('Usuário cadastrado', ref('User')),
        400: error('ValidationError'),
        409: error('Conflict'),
        500: error('InternalError'),
      },
    },
  },
  '/auth/register-admin': {
    post: {
      tags: ['Auth'],
      summary: 'Cadastra um administrador',
      description:
        'Um ADMIN autenticado pode cadastrar outro administrador. Para o primeiro, informe `bootstrapSecret` no corpo; ele só é aceito quando ainda não existe nenhum ADMIN e deve corresponder a `ADMIN_BOOTSTRAP_SECRET` configurado no servidor.',
      security: [{ cookieAuth: [] }, {}],
      ...body('RegisterAdminDto'),
      responses: {
        201: success('Administrador cadastrado', ref('User')),
        400: error('ValidationError'),
        401: error('Unauthorized'),
        403: error('Forbidden'),
        409: error('Conflict'),
        503: error('ServiceUnavailable'),
        500: error('InternalError'),
      },
    },
  },
  '/auth/login': {
    post: {
      tags: ['Auth'],
      summary: 'Autentica um usuário',
      description:
        'Valida as credenciais, impede login de usuários inativos e devolve o token JWT no cookie `token` (httpOnly).',
      ...body('LoginDto'),
      responses: {
        200: success('Login realizado', ref('User')),
        400: error('ValidationError'),
        401: {
          description: 'Credenciais inválidas',
          ...json(ref('ApiError'), {
            success: false,
            message: 'Email ou senha inválidos!',
          }),
        },
        500: error('InternalError'),
      },
    },
  },
  '/auth': {
    get: {
      tags: ['Auth'],
      summary: 'Devolve a lista de usuários',
      description:
        'Devolve a lista de usuários cadastrados, incluindo seus detalhes, role e status.',
      security: [{ cookieAuth: [] }],
      responses: {
        200: success('Lista de usuários', ref('UserList')),
        401: error('Unauthorized'),
        500: error('InternalError'),
      },
    },
  },
  '/auth/{userId}': {
    delete: {
      parameters: [
        {
          name: 'userId',
          in: 'path',
          required: true,
          schema: { type: 'string' },
          description: 'Identificador MongoDB do usuário a ser deletado',
        },
      ],
      tags: ['Auth'],
      summary: 'Deleta o usuário autenticado',
      description:
        'Deleta o usuário autenticado e invalida o token JWT no cookie `token` (httpOnly).',
      security: [{ cookieAuth: [] }],
      responses: {
        200: success('Usuário deletado', ref('User')),
        401: error('Unauthorized'),
        500: error('InternalError'),
      },
    },
  },
};
