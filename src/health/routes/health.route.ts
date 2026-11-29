import { Router } from "express";
import { HealthController } from "../health.controller.js";

const router = Router().get("/", HealthController.getHealth);

export default router;
