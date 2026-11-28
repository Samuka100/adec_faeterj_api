import { Router } from "express";
import { AuthController } from "../auth/auth.controller.js";
import { validateDto } from "../middleware/validate-dto.middleware.js";
import { LoginDto } from "../dto/login-user.dto.js";
import { RegisterDto } from "../dto/register-user.dto.js";

const router = Router();

router.post("/register", validateDto(RegisterDto), AuthController.register);
router.post("/login", validateDto(LoginDto), AuthController.login);

export default router;