import { Router } from 'express';
import tokenRequired from '../../middleware/token-required.middleware.js';
import { validateDto } from '../../middleware/validate-dto.middleware.js';
import { CreateLocacaoDto } from '../dto/create-locacao.dto.js';
import { LocacaoController } from '../locacao.controller.js';

const router: Router = Router()
  .get('/', tokenRequired, LocacaoController.list)
  .get('/:id', tokenRequired, LocacaoController.getById)
  .post(
    '/',
    tokenRequired,
    validateDto(CreateLocacaoDto),
    LocacaoController.create
  )
  .put(
    '/:id',
    tokenRequired,
    validateDto(CreateLocacaoDto),
    LocacaoController.update
  )
  .delete('/:id', tokenRequired, LocacaoController.delete);

export default router;
