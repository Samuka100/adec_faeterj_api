import mongoose, { Model, Schema } from 'mongoose';
import type { ILocacaoDocument } from '../interfaces/locacao-model.interface.js';
import { LocacaoStatus } from '../../enum/locacao-status.enum.js';

const locacaoSchema = new Schema<ILocacaoDocument>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Cliente é obrigatório'],
    },
    veiculoId: {
      type: Schema.Types.ObjectId,
      ref: 'Veiculo',
      required: [true, 'Veículo é obrigatório'],
    },
    dataRetirada: {
      type: Date,
      required: [true, 'Data de retirada é obrigatória'],
    },
    dataPrevisaoDevolucao: {
      type: Date,
      required: [true, 'Data prevista de devolução é obrigatória'],
    },
    dataDevolucaoReal: {
      type: Date,
    },
    valorDiaria: {
      type: Number,
      required: [true, 'Valor da diária é obrigatório'],
      min: [0, 'Valor da diária não pode ser negativo'],
    },
    valorTotal: {
      type: Number,
      required: [true, 'Valor total é obrigatório'],
      min: [0, 'Valor total não pode ser negativo'],
    },
    status: {
      type: String,
      enum: Object.values(LocacaoStatus),
      required: [true, 'Status é obrigatório'],
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Usuário de criação é obrigatório'],
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Usuário de atualização é obrigatório'],
    },
  },
  { timestamps: true }
);

locacaoSchema.index({ userId: 1, createdAt: -1 });
locacaoSchema.index({
  veiculoId: 1,
  status: 1,
  dataRetirada: 1,
  dataPrevisaoDevolucao: 1,
});
locacaoSchema.index({ status: 1, createdAt: -1 });

export const LocacaoModel: Model<ILocacaoDocument> =
  mongoose.models.Locacao ||
  mongoose.model<ILocacaoDocument>('Locacao', locacaoSchema, 'locacoes');
