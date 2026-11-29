import type { Request, Response } from 'express';
import { CreateVeiculoDto } from './dto/create-veiculo.dto.js';
import { VeiculoModel } from './models/veiculo.model.js';
import type { ApiResponse } from '../common/interfaces/api-response.interface.js';
import type { IVeiculoDocument } from './interfaces/veiculo-model.interface.js';

export class VeiculoController {
    static async create(
        req: Request<{}, {}, CreateVeiculoDto>,
        res: Response<ApiResponse<IVeiculoDocument>>
    ): Promise<void> {
        const { name, modelo, ano, cor, tipo, placa, preco } = req.body;

        const veiculoExists = await VeiculoModel.findOne({ placa: req.body.placa });
        if (veiculoExists) {
            res.status(409).json({ success: false, message: 'Veículo já existe' });
            return;
        } 

        const veiculo = await VeiculoModel.create({ name, modelo, ano, cor, tipo, placa, preco });
        
        res.status(201).json({ success: true, message: 'Veículo criado com sucesso', data: veiculo });
    }

    static async list(
        _req: Request,
        res: Response<ApiResponse<IVeiculoDocument[]>>
    ): Promise<void> {
        const veiculos = await VeiculoModel.find();

        res.status(200).json({ success: true, message: 'Veículos listados com sucesso', data: veiculos });
    }
}

