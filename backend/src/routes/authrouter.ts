import { Router } from "express";
import { registerController, loginController, getMeController } from "../controllers/authcontroller.js";
import validate from "../middlewares/validate.js";
import protect from "../middlewares/auth.js";
import { registerSchema, loginSchema } from "../validators/authvalidator.js";

const router = Router();

router.post("/register", validate(registerSchema), registerController);
router.post("/login", validate(loginSchema), loginController);
router.get("/me", protect, getMeController);

export default router;
