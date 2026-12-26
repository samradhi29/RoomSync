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

export const getExpensesController = async (req: Request, res: Response) => {
    const data = await getHouseholdExpenses(getParamId(req.params.householdId), req.userId!);
    res.status(200).json({ success: true, data });
};

export const createExpenseController = async (req: Request, res: Response) => {
    const data = await createExpense(getParamId(req.params.householdId), req.userId!, req.body);
    res.status(201).json({ success: true, data });
};

export const splitExpenseController = async (req: Request, res: Response) => {
    const data = await convertPendingSplit(getParamId(req.params.expenseId), req.userId!, req.body);
    res.status(200).json({ success: true, data });
};

export const removeExpenseController = async (req: Request, res: Response) => {
    await deleteExpense(getParamId(req.params.expenseId), req.userId!);
    res.status(200).json({ success: true, message: "Expense deleted" });
};

export const getBalancesController = async (req: Request, res: Response) => {
    const data = await getHouseholdBalances(getParamId(req.params.householdId), req.userId!);
    res.status(200).json({ success: true, data });
};

export const getSettlementsController = async (req: Request, res: Response) => {
    const data = await getHouseholdSettlements(getParamId(req.params.householdId), req.userId!);
    res.status(200).json({ success: true, data });
};

export const receiveShareController = async (req: Request, res: Response) => {
    const data = await markShareReceived(
        getParamId(req.params.expenseId),
        getParamId(req.params.userId),
        req.userId!
    );
    res.status(200).json({ success: true, data });
};

export const unreceiveShareController = async (req: Request, res: Response) => {
    const data = await markShareUnreceived(
        getParamId(req.params.expenseId),
        getParamId(req.params.userId),
        req.userId!
    );
    res.status(200).json({ success: true, data });
};
