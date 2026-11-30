import mongoose, { type ClientSession } from 'mongoose';
import type { CreateLocacaoDto } from './dto/create-locacao.dto.js';
import type { UpdateLocacaoStatusDto } from './dto/update-locacao-status.dto.js';
import type { ILocacaoDocument } from './interfaces/locacao-model.interface.js';
import { LocacaoModel } from './models/locacao.model.js';
import { LocacaoServiceError } from './locacao-service.error.js';
import { LocacaoStatus } from '../enum/locacao-status.enum.js';
import { UserRole } from '../enum/user-role.enum.js';
import { VeiculoStatus } from '../enum/veiculo-status.enum.js';
import type { IVeiculoDocument } from '../veiculo/interfaces/veiculo-model.interface.js';
import { VeiculoModel } from '../veiculo/models/veiculo.model.js';

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;
const BLOCKING_LOCACAO_STATUSES = [
  LocacaoStatus.PENDENTE,
  LocacaoStatus.CONFIRMADA,
  LocacaoStatus.EM_ANDAMENTO,
];

export class LocacaoService {
  static async create(
    input: CreateLocacaoDto,
    userId: string
  ): Promise<ILocacaoDocument> {
    this.validatePeriod(input);

    return mongoose.connection.transaction(async (session) => {
      const veiculo = await this.validateAvailability(input, session);

      const locacao = input.asEntity(new Date(), userId);
      locacao.valorDiaria = veiculo.preco;
      locacao.valorTotal = this.calculateTotal(input, veiculo.preco);
      locacao.status = LocacaoStatus.PENDENTE;

      return locacao.save({ session });
    });
  }

  static async list(
    userId: string,
    userRole: UserRole
  ): Promise<ILocacaoDocument[]> {
    return LocacaoModel.find(
      userRole === UserRole.ADMIN ? {} : { userId }
    );
  }

  static async getById(
    id: string,
    userId: string,
    userRole: UserRole
  ): Promise<ILocacaoDocument> {
    this.validateId(id);

    const locacao = await LocacaoModel.findById(id);
    if (!locacao) {
      throw new LocacaoServiceError('Locação não encontrada', 404);
    }

    if (
      userRole !== UserRole.ADMIN &&
      locacao.userId.toString() !== userId
    ) {
      throw new LocacaoServiceError('Locação não encontrada', 404);
    }

    return locacao;
  }

  static async updateStatus(
    id: string,
    input: UpdateLocacaoStatusDto,
    userId: string,
    userRole: UserRole
  ): Promise<ILocacaoDocument> {
    this.validateId(id);

    if (
      input.status !== LocacaoStatus.CONCLUIDA &&
      input.dataDevolucaoReal !== undefined
    ) {
      throw new LocacaoServiceError(
        'Data real de devolução só pode ser informada ao concluir a locação',
        400
      );
    }

    if (
      input.status === LocacaoStatus.CONCLUIDA &&
      input.dataDevolucaoReal === undefined
    ) {
      throw new LocacaoServiceError(
        'Data real de devolução é obrigatória para concluir',
        400
      );
    }

    return mongoose.connection.transaction(async (session) => {
      const currentLocacao = await LocacaoModel.findById(id).session(session);
      if (!currentLocacao) {
        throw new LocacaoServiceError('Locação não encontrada', 404);
      }

      const isOwner = currentLocacao.userId.toString() === userId;
      const isAdmin = userRole === UserRole.ADMIN;
      const isOwnerCancellation =
        userRole === UserRole.USER &&
        isOwner &&
        currentLocacao.status === LocacaoStatus.PENDENTE &&
        input.status === LocacaoStatus.CANCELADA;

      if (!isAdmin && !isOwnerCancellation) {
        throw new LocacaoServiceError(
          'Usuário não pode alterar esta locação',
          403
        );
      }

      if (
        isAdmin &&
        !this.allowedAdminTransitions[currentLocacao.status].includes(
          input.status
        )
      ) {
        throw new LocacaoServiceError(
          'Transição de status de locação inválida',
          409
        );
      }

      if (input.status === LocacaoStatus.CONFIRMADA) {
        await this.validateAvailability(
          {
            veiculoId: currentLocacao.veiculoId.toString(),
            dataRetirada: currentLocacao.dataRetirada,
            dataPrevisaoDevolucao: currentLocacao.dataPrevisaoDevolucao,
          },
          session,
          id
        );
      }

      if (
        input.status === LocacaoStatus.CONCLUIDA &&
        input.dataDevolucaoReal !== undefined &&
        input.dataDevolucaoReal <= currentLocacao.dataRetirada
      ) {
        throw new LocacaoServiceError(
          'A devolução real deve ser posterior à retirada',
          400
        );
      }

      const update = {
        status: input.status,
        updatedBy: userId,
        ...(input.status === LocacaoStatus.CONCLUIDA
          ? { dataDevolucaoReal: input.dataDevolucaoReal }
          : {}),
      };
      const locacao = await LocacaoModel.findOneAndUpdate(
        { _id: id, status: currentLocacao.status },
        update,
        { new: true, runValidators: true, session }
      );

      if (!locacao) {
        throw new LocacaoServiceError(
          'O status da locação foi alterado por outra operação',
          409
        );
      }

      return locacao;
    });
  }

  static async delete(
    id: string,
    userId: string,
    userRole: UserRole
  ): Promise<ILocacaoDocument> {
    return this.updateStatus(
      id,
      { status: LocacaoStatus.CANCELADA },
      userId,
      userRole
    );
  }

  private static async validateAvailability(
    input: Pick<
      CreateLocacaoDto,
      'veiculoId' | 'dataRetirada' | 'dataPrevisaoDevolucao'
    >,
    session: ClientSession,
    excludeLocacaoId?: string
  ): Promise<IVeiculoDocument> {
    const veiculo = await VeiculoModel.findById(input.veiculoId).session(
      session
    );
    if (!veiculo) {
      throw new LocacaoServiceError('Veículo não encontrado', 404);
    }

    if (veiculo.status !== VeiculoStatus.DISPONIVEL) {
      throw new LocacaoServiceError(
        'Veículo indisponível para locação',
        409
      );
    }

    const lockResult = await VeiculoModel.updateOne(
      {
        _id: input.veiculoId,
        $or: [
          { status: VeiculoStatus.DISPONIVEL },
          { status: { $exists: false } },
        ],
      },
      {
        $set: { status: VeiculoStatus.DISPONIVEL },
        $inc: { __v: 1 },
      },
      { session, timestamps: false }
    );
    if (lockResult.matchedCount !== 1) {
      throw new LocacaoServiceError(
        'Veículo indisponível para locação',
        409
      );
    }

    const conflictingLocacao = await LocacaoModel.findOne({
      veiculoId: input.veiculoId,
      status: { $in: BLOCKING_LOCACAO_STATUSES },
      dataRetirada: { $lt: input.dataPrevisaoDevolucao },
      dataPrevisaoDevolucao: { $gt: input.dataRetirada },
      ...(excludeLocacaoId ? { _id: { $ne: excludeLocacaoId } } : {}),
    }).session(session);

    if (conflictingLocacao) {
      throw new LocacaoServiceError(
        'Veículo já possui locação no período informado',
        409
      );
    }

    return veiculo;
  }

  private static calculateTotal(
    input: Pick<CreateLocacaoDto, 'dataRetirada' | 'dataPrevisaoDevolucao'>,
    valorDiaria: number
  ): number {
    const duracaoEmDias =
      (input.dataPrevisaoDevolucao.getTime() - input.dataRetirada.getTime()) /
      MILLISECONDS_PER_DAY;

    return valorDiaria * Math.max(1, Math.ceil(duracaoEmDias));
  }

  private static readonly allowedAdminTransitions: Record<
    LocacaoStatus,
    LocacaoStatus[]
  > = {
    [LocacaoStatus.PENDENTE]: [
      LocacaoStatus.CONFIRMADA,
      LocacaoStatus.CANCELADA,
    ],
    [LocacaoStatus.CONFIRMADA]: [
      LocacaoStatus.EM_ANDAMENTO,
      LocacaoStatus.CANCELADA,
    ],
    [LocacaoStatus.EM_ANDAMENTO]: [LocacaoStatus.CONCLUIDA],
    [LocacaoStatus.CONCLUIDA]: [],
    [LocacaoStatus.CANCELADA]: [],
  };

  private static validatePeriod(input: CreateLocacaoDto): void {
    if (input.dataPrevisaoDevolucao <= input.dataRetirada) {
      throw new LocacaoServiceError(
        'A previsão de devolução deve ser posterior à retirada'
      );
    }
  }

  private static validateId(id: string): void {
    if (!mongoose.isValidObjectId(id)) {
      throw new LocacaoServiceError(
        'Identificador de locação inválido',
        400
      );
    }
  }
}
