import type { Document } from "mongoose";

export interface IVeiculo {
  name: string;
  modelo: string;
  ano: Date;
  cor: string;
  tipo: string;
  placa: string;
  preco: number;
}

export interface IVeiculoDocument extends IVeiculo, Document {
  createdAt: Date;
  updatedAt: Date;
}
