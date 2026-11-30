import type { Document, Types } from 'mongoose';
import type { LocacaoStatus } from '../../enum/locacao-status.enum.js';

export interface ILocacao {
  userId: Types.ObjectId;
  veiculoId: Types.ObjectId;
  dataRetirada: Date;
  dataPrevisaoDevolucao: Date;
  dataDevolucaoReal?: Date;
  valorDiaria: number;
  valorTotal: number;
  status: LocacaoStatus;
}

export interface ILocacaoDocument extends ILocacao, Document {
  createdAt: Date;
  updatedAt: Date;
}
