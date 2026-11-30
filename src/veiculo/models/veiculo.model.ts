import mongoose, { Model, Schema } from 'mongoose';
import { IVeiculoDocument } from '../interfaces/veiculo-model.interface.js';
import { VeiculoStatus } from '../../enum/veiculo-status.enum.js';

const veiculoSchema = new Schema<IVeiculoDocument>(
  {
    name: {
      type: String,
      required: [true, 'Nome é obrigatório'],
      trim: true,
    },

    modelo: {
      type: String,
      required: [true, 'Modelo é obrigatório'],
      trim: true,
    },
    ano: {
      type: Number,
      required: [true, 'Ano é obrigatório'],
    },
    cor: {
      type: String,
      required: [true, 'Cor é obrigatória'],
      trim: true,
    },
    tipo: {
      type: String,
      required: [true, 'Tipo é obrigatório'],
      trim: true,
    },
    placa: {
      type: String,
      required: [true, 'Placa é obrigatória'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    preco: {
      type: Number,
      required: [true, 'Preço é obrigatório'],
    },
    status: {
      type: String,
      enum: Object.values(VeiculoStatus),
      default: VeiculoStatus.DISPONIVEL,
      required: true,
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

veiculoSchema.index({ status: 1 });

export const VeiculoModel: Model<IVeiculoDocument> =
  mongoose.models.Veiculo || mongoose.model<IVeiculoDocument>('Veiculo', veiculoSchema);
