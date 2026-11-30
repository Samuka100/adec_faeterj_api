import { Router } from 'express';
import { VeiculoController } from '../veiculo.controller.js';
import { validateDto } from '../../middleware/validate-dto.middleware.js';
import { CreateVeiculoDto } from '../dto/create-veiculo.dto.js';

const router: Router = Router()
  .get('/', VeiculoController.list)
  .get('/:id', VeiculoController.getById)
  .post('/', validateDto(CreateVeiculoDto), VeiculoController.create)
  .put('/:id', validateDto(CreateVeiculoDto), VeiculoController.update)
  .delete('/:id', VeiculoController.delete);

export default router;