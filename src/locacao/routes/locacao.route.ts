import { Router } from 'express';
import tokenRequired from '../../middleware/token-required.middleware.js';
import { roleRequired } from '../../middleware/role-required.middleware.js';
import { UserRole } from '../../enum/user-role.enum.js';
import { validateDto } from '../../middleware/validate-dto.middleware.js';
import { CreateLocacaoDto } from '../dto/create-locacao.dto.js';
import { UpdateLocacaoStatusDto } from '../dto/update-locacao-status.dto.js';
import { LocacaoController } from '../locacao.controller.js';

const router: Router = Router()
  .get('/', tokenRequired, LocacaoController.list)
  .get('/:id', tokenRequired, LocacaoController.getById)
  .post(
    '/',
    tokenRequired,
    roleRequired(UserRole.USER),
    validateDto(CreateLocacaoDto),
    LocacaoController.create
  )
  .patch(
    '/:id/status',
    tokenRequired,
    validateDto(UpdateLocacaoStatusDto),
    LocacaoController.updateStatus
  )
  .delete('/:id', tokenRequired, LocacaoController.delete);

export default router;
