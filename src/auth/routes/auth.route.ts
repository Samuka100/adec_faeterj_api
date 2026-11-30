import { Router } from 'express';
import { validateDto } from '../../middleware/validate-dto.middleware.js';
import optionalTokenRequired from '../../middleware/optional-token-required.middleware.js';
import { RegisterAdminDto } from '../dto/register-admin.dto.js';
import { RegisterDto } from '../dto/register-user.dto.js';
import { AuthController } from '../auth.controller.js';
import { LoginDto } from '../dto/login-user.dto.js';

const router = Router()
  .post('/register', validateDto(RegisterDto), AuthController.register)
  .post(
    '/register-admin',
    optionalTokenRequired,
    validateDto(RegisterAdminDto),
    AuthController.registerAdmin
  )
  .post('/login', validateDto(LoginDto), AuthController.login);

export default router;