import { Router } from "express";
import protect from "../middlewares/auth.js";
import validate from "../middlewares/validate.js";
import {
    createExpenseController,
    getBalancesController,
    getExpensesController,
    getSettlementsController,
    receiveShareController,
    removeExpenseController,
    splitExpenseController,
    unreceiveShareController
} from "../controllers/expenseController.js";
import { createExpenseSchema, splitExpenseSchema } from "../validators/expenseValidator.js";

const router = Router();
router.use(protect);
router.get("/households/:householdId/expenses", getExpensesController);
router.post("/households/:householdId/expenses", validate(createExpenseSchema), createExpenseController);
router.get("/households/:householdId/balances", getBalancesController);
router.get("/households/:householdId/settlements", getSettlementsController);
router.patch("/expenses/:expenseId/split", validate(splitExpenseSchema), splitExpenseController);
router.delete("/expenses/:expenseId", removeExpenseController);
router.patch("/expenses/:expenseId/shares/:userId/receive", receiveShareController);
router.patch("/expenses/:expenseId/shares/:userId/unreceive", unreceiveShareController);
export default router;
