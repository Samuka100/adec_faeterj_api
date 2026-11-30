import type { Document, Types } from 'mongoose';
import type { VeiculoStatus } from '../../enum/veiculo-status.enum.js';

export interface IVeiculo {
  name: string;
  modelo: string;
  ano: number;
  cor: string;
  tipo: string;
  placa: string;
  preco: number;
  status: VeiculoStatus;
  createdBy: Types.ObjectId;
  updatedBy: Types.ObjectId;
}

export interface IVeiculoDocument extends IVeiculo, Document {
  createdAt: Date;
  updatedAt: Date;
}
