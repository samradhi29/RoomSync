import { Router } from "express";
import protect from "../middlewares/auth.js";
import validate from "../middlewares/validate.js";
import {
    convertPendingSplitController,
    createExpenseController,
    deleteExpenseController,
    getHouseholdBalancesController,
    getHouseholdExpensesController,
    getHouseholdSettlementsController,
    markShareReceivedController,
    markShareUnreceivedController
} from "../controllers/expenseController.js";
import {
    createExpenseSchema,
    splitExpenseSchema
} from "../validators/expenseValidator.js";

const expenseRouter = Router();

expenseRouter.use(protect);
expenseRouter.get("/households/:householdId/expenses", getHouseholdExpensesController);
expenseRouter.post(
    "/households/:householdId/expenses",
    validate(createExpenseSchema),
    createExpenseController
);
expenseRouter.get("/households/:householdId/balances", getHouseholdBalancesController);
expenseRouter.get("/households/:householdId/settlements", getHouseholdSettlementsController);
expenseRouter.patch(
    "/expenses/:expenseId/split",
    validate(splitExpenseSchema),
    convertPendingSplitController
);
expenseRouter.delete("/expenses/:expenseId", deleteExpenseController);
expenseRouter.patch(
    "/expenses/:expenseId/shares/:userId/receive",
    markShareReceivedController
);
expenseRouter.patch(
    "/expenses/:expenseId/shares/:userId/unreceive",
    markShareUnreceivedController
);

export default expenseRouter;
