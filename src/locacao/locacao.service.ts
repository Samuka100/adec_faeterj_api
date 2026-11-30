import mongoose from 'mongoose';
import { CreateLocacaoDto } from './dto/create-locacao.dto.js';
import type { ILocacaoDocument } from './interfaces/locacao-model.interface.js';
import { LocacaoModel } from './models/locacao.model.js';
import { LocacaoServiceError } from './locacao-service.error.js';

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000;

export class LocacaoService {
  static async create(
    input: CreateLocacaoDto,
    userId: string
  ): Promise<ILocacaoDocument> {
    this.validatePeriod(input);

    return mongoose.connection.transaction(async (session) => {
      const [locacao] = await LocacaoModel.create(
        [
          {
            ...input,
            userId,
            valorTotal: this.calculateTotal(input),
          },
        ],
        { session }
      );

      return locacao;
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
    input: CreateLocacaoDto
  ): Promise<ILocacaoDocument> {
    this.validateId(id);
    this.validatePeriod(input);

    return mongoose.connection.transaction(async (session) => {
      const locacao = await LocacaoModel.findByIdAndUpdate(
        id,
        { ...input, valorTotal: this.calculateTotal(input) },
        { new: true, runValidators: true, session }
      );

      if (!locacao) {
        throw new LocacaoServiceError('Locação não encontrada', 404);
      }

      return locacao;
    });
  }

  static async delete(id: string): Promise<ILocacaoDocument> {
    this.validateId(id);

    return mongoose.connection.transaction(async (session) => {
      const locacao = await LocacaoModel.findByIdAndDelete(id, { session });
      if (!locacao) {
        throw new LocacaoServiceError('Locação não encontrada', 404);
      }

      return locacao;
    });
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
