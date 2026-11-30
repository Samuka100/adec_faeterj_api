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
};
