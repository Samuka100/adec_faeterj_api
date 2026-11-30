import { json, ref } from './helpers.js';

// Respostas de erro comuns. Use nas rotas com error("NomeDaResposta").
export const responses = {
  BadRequest: {
    description: 'Requisição inválida',
    ...json(ref('ApiError'), {
      success: false,
      message: 'Identificador de veículo inválido',
    }),
  },
  ValidationError: {
    description: 'Body inválido',
    ...json(ref('ValidationError'), {
      success: false,
      message: 'Erro de validação',
      errors: ['E-mail inválido'],
    }),
  },
  Unauthorized: {
    description: 'Token ausente ou inválido',
    ...json(ref('ApiError'), { success: false, message: 'Token inválido' }),
  },
  Conflict: {
    description: 'Recurso já existe',
    ...json(ref('ApiError'), { success: false, message: 'Usuário já cadastrado!' }),
  },
  VehicleConflict: {
    description: 'Veículo já existe',
    ...json(ref('ApiError'), { success: false, message: 'Veículo já existe' }),
  },
  NotFound: {
    description: 'Recurso não encontrado',
    ...json(ref('ApiError'), { success: false, message: 'Veículo não encontrado' }),
  },
  InternalError: {
    description: 'Erro interno',
    ...json(ref('ApiError'), { success: false, message: 'Algo deu errado!' }),
  },
};
