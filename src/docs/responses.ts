import { json, ref } from './helpers.js';

// Respostas de erro comuns. Use nas rotas com error("NomeDaResposta").
export const responses = {
  BadRequest: {
    description: 'Requisição inválida',
    ...json(ref('ApiError'), {
      success: false,
      message: 'Identificador inválido',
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
  Forbidden: {
    description: 'Usuário sem permissão para executar a ação',
    ...json(ref('ApiError'), {
      success: false,
      message: 'Usuário sem permissão para executar esta ação',
    }),
  },
  Conflict: {
    description: 'Recurso já existe',
    ...json(ref('ApiError'), { success: false, message: 'Usuário já cadastrado!' }),
  },
  VehicleConflict: {
    description: 'Veículo já existe',
    ...json(ref('ApiError'), { success: false, message: 'Veículo já existe' }),
  },
  RentalConflict: {
    description: 'Veículo indisponível ou com locação conflitante',
    ...json(ref('ApiError'), {
      success: false,
      message: 'Veículo já possui locação no período informado',
    }),
  },
  NotFound: {
    description: 'Recurso não encontrado',
    ...json(ref('ApiError'), { success: false, message: 'Registro não encontrado' }),
  },
  InternalError: {
    description: 'Erro interno',
    ...json(ref('ApiError'), { success: false, message: 'Algo deu errado!' }),
  },
  ServiceUnavailable: {
    description: 'Configuração de bootstrap ausente',
    ...json(ref('ApiError'), {
      success: false,
      message: 'Cadastro inicial de administrador não está configurado',
    }),
  },
};
