import { Router } from 'express';
import tokenRequired from '../../middleware/token-required.middleware.js';
import { roleRequired } from '../../middleware/role-required.middleware.js';
import { UserRole } from '../../enum/user-role.enum.js';
import { VeiculoController } from '../veiculo.controller.js';
import { validateDto } from '../../middleware/validate-dto.middleware.js';
import { validateQueryDto } from '../../middleware/validate-query-dto.middleware.js';
import { CreateVeiculoDto } from '../dto/create-veiculo.dto.js';
import { ListVeiculoQueryDto } from '../dto/list-veiculo-query.dto.js';

const router: Router = Router()
  .get('/', validateQueryDto(ListVeiculoQueryDto), VeiculoController.list)
  .get('/:id', VeiculoController.getById)
  .post(
    '/',
    tokenRequired,
    roleRequired(UserRole.ADMIN),
    validateDto(CreateVeiculoDto),
    VeiculoController.create
  )
  .put(
    '/:id',
    tokenRequired,
    roleRequired(UserRole.ADMIN),
    validateDto(CreateVeiculoDto),
    VeiculoController.update
  )
  .delete(
    '/:id',
    tokenRequired,
    roleRequired(UserRole.ADMIN),
    VeiculoController.delete
  );

export default router;