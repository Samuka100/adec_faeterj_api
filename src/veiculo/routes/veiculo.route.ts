import { Router } from 'express';
import { VeiculoController } from '../veiculo.controller.js';
import { validateDto } from '../../middleware/validate-dto.middleware.js';
import { CreateVeiculoDto } from '../dto/create-veiculo.dto.js';

const router: Router = Router()
  .get('/', VeiculoController.list)
  .post('/', validateDto(CreateVeiculoDto), VeiculoController.create);

export default router;