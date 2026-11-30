import mongoose, { type ClientSession } from 'mongoose';
import type { CreateLocacaoDto } from './dto/create-locacao.dto.js';
import type { ILocacaoDocument } from './interfaces/locacao-model.interface.js';
import { LocacaoModel } from './models/locacao.model.js';
import { LocacaoServiceError } from './locacao-service.error.js';
import { LocacaoStatus } from '../enum/locacao-status.enum.js';
import { UserRole } from '../enum/user-role.enum.js';
import { VeiculoStatus } from '../enum/veiculo-status.enum.js';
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
      await this.validateAvailability(input, session);

      const locacao = input.asEntity(new Date(), userId);
      locacao.valorTotal = this.calculateTotal(input);

      return locacao.save({ session });
    });
  }

  static async list(): Promise<ILocacaoDocument[]> {
    return LocacaoModel.find();
  }

  static async getById(id: string): Promise<ILocacaoDocument> {
    this.validateId(id);

    const locacao = await LocacaoModel.findById(id);
    if (!locacao) {
      throw new LocacaoServiceError('Locação não encontrada', 404);
    }

    return locacao;
  }

  static async update(
    id: string,
    input: CreateLocacaoDto,
    userId: string
  ): Promise<ILocacaoDocument> {
    this.validateId(id);
    this.validatePeriod(input);

    return mongoose.connection.transaction(async (session) => {
      const locacao = await LocacaoModel.findById(id).session(session);
      if (!locacao) {
        throw new LocacaoServiceError('Locação não encontrada', 404);
      }

      if (BLOCKING_LOCACAO_STATUSES.includes(input.status)) {
        await this.validateAvailability(input, session, id);
      }

      const updatedLocacao = input.asEntity(new Date(), userId, locacao);
      updatedLocacao.valorTotal = this.calculateTotal(input);

      return updatedLocacao.save({ session });
    });
  }

  static async delete(
    id: string,
    userId: string,
    userRole: UserRole
  ): Promise<ILocacaoDocument> {
    this.validateId(id);

    return mongoose.connection.transaction(async (session) => {
      const currentLocacao = await LocacaoModel.findById(id).session(session);
      if (!currentLocacao) {
        throw new LocacaoServiceError('Locação não encontrada', 404);
      }

      const isAdmin = userRole === UserRole.ADMIN;
      const isOwner =
        currentLocacao.userId.toString() === userId;
      const canCancel =
        (currentLocacao.status === LocacaoStatus.PENDENTE &&
          (isAdmin || isOwner)) ||
        (currentLocacao.status === LocacaoStatus.CONFIRMADA && isAdmin);

      if (!canCancel) {
        throw new LocacaoServiceError(
          'Usuário não pode cancelar esta locação',
          403
        );
      }

      const locacao = await LocacaoModel.findByIdAndUpdate(
        id,
        { status: LocacaoStatus.CANCELADA, updatedBy: userId },
        { new: true, runValidators: true, session }
      );
      if (!locacao) {
        throw new LocacaoServiceError('Locação não encontrada', 404);
      }

      return locacao;
    });
  }

  private static async validateAvailability(
    input: CreateLocacaoDto,
    session: ClientSession,
    excludeLocacaoId?: string
  ): Promise<void> {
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

    // Serializa reservas concorrentes do mesmo veículo dentro da transação.
    const lockResult = await VeiculoModel.updateOne(
      { _id: input.veiculoId, status: VeiculoStatus.DISPONIVEL },
      { $inc: { __v: 1 } },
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
  }

  private static calculateTotal(input: CreateLocacaoDto): number {
    const dataFim = input.dataDevolucaoReal ?? input.dataPrevisaoDevolucao;
    const duracaoEmDias =
      (dataFim.getTime() - input.dataRetirada.getTime()) /
      MILLISECONDS_PER_DAY;

    return input.valorDiaria * Math.ceil(duracaoEmDias);
  }

  private static validatePeriod(input: CreateLocacaoDto): void {
    if (input.dataPrevisaoDevolucao <= input.dataRetirada) {
      throw new LocacaoServiceError(
        'A previsão de devolução deve ser posterior à retirada'
      );
    }

    if (
      input.dataDevolucaoReal &&
      input.dataDevolucaoReal <= input.dataRetirada
    ) {
      throw new LocacaoServiceError(
        'A devolução real deve ser posterior à retirada'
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
