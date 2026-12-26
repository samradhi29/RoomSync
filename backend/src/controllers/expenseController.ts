import type { Request, Response } from "express";
import {
    convertPendingSplit,
    createExpense,
    deleteExpense,
    getHouseholdBalances,
    getHouseholdExpenses,
    getHouseholdSettlements,
    markShareReceived,
    markShareUnreceived
} from "../services/expenseService.js";
import { getParamId } from "../utils/helpers.js";

export const getHouseholdExpensesController = async (req: Request, res: Response) => {
    const expenses = await getHouseholdExpenses(
        getParamId(req.params.householdId),
        req.userId!
    );
    res.status(200).json({ success: true, count: expenses.length, data: expenses });
};

export const createExpenseController = async (req: Request, res: Response) => {
    const expense = await createExpense(
        getParamId(req.params.householdId),
        req.userId!,
        req.body
    );
    res.status(201).json({ success: true, message: "Expense created", data: expense });
};

export const convertPendingSplitController = async (req: Request, res: Response) => {
    const expense = await convertPendingSplit(
        getParamId(req.params.expenseId),
        req.userId!,
        req.body
    );
    res.status(200).json({ success: true, message: "Expense split", data: expense });
};

export const deleteExpenseController = async (req: Request, res: Response) => {
    await deleteExpense(getParamId(req.params.expenseId), req.userId!);
    res.status(200).json({ success: true, message: "Expense deleted" });
};

export const getHouseholdBalancesController = async (req: Request, res: Response) => {
    const balances = await getHouseholdBalances(
        getParamId(req.params.householdId),
        req.userId!
    );
    res.status(200).json({ success: true, data: balances });
};

export const getHouseholdSettlementsController = async (req: Request, res: Response) => {
    const settlements = await getHouseholdSettlements(
        getParamId(req.params.householdId),
        req.userId!
    );
    res.status(200).json({ success: true, count: settlements.length, data: settlements });
};

export const markShareReceivedController = async (req: Request, res: Response) => {
    const expense = await markShareReceived(
        getParamId(req.params.expenseId),
        getParamId(req.params.userId),
        req.userId!
    );
    res.status(200).json({ success: true, message: "Payment marked as received", data: expense });
};

export const markShareUnreceivedController = async (req: Request, res: Response) => {
    const expense = await markShareUnreceived(
        getParamId(req.params.expenseId),
        getParamId(req.params.userId),
        req.userId!
    );
    res.status(200).json({ success: true, message: "Payment reverted to pending", data: expense });
};
