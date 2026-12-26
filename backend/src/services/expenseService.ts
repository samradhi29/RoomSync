import mongoose from "mongoose";
import Expense, { type ExpenseSplitMode } from "../models/expense.js";
import ShoppingItem from "../models/shoppingItem.js";
import User from "../models/user.js";
import { assertMember } from "./communityService.js";
import { AppError } from "../utils/helpers.js";

type ShareInput = { user: string; amount: number };
type CreateExpenseInput = {
    title: string;
    category: "groceries" | "utilities" | "rent" | "essentials" | "food" | "other";
    totalAmount: number;
    splitMode: ExpenseSplitMode;
    status: "split" | "pending-split";
    shares: ShareInput[];
    dueDate?: Date;
    notes?: string;
    sourceShoppingItem?: string;
};
type SplitExpenseInput = {
    splitMode: ExpenseSplitMode;
    shares: ShareInput[];
    dueDate?: Date;
};
type UserSummary = { _id: mongoose.Types.ObjectId | string; name: string };

const toUserSummary = (value: unknown): UserSummary | null => {
    if (typeof value !== "object" || value === null || !("_id" in value) || !("name" in value)) {
        return null;
    }
    const user = value as { _id: mongoose.Types.ObjectId | string; name: unknown };
    return typeof user.name === "string" ? { _id: user._id, name: user.name } : null;
};

const validateShares = (
    shares: ShareInput[],
    totalAmount: number,
    payerId: string,
    memberIds: Set<string>
) => {
    if (!memberIds.has(payerId)) {
        throw new AppError("The expense payer must belong to the household", 400);
    }
    const sum = shares.reduce((amount, share) => amount + share.amount, 0);
    if (Math.abs(sum - totalAmount) > 0.5) {
        throw new AppError("Share amounts must equal the total amount within 0.50", 400);
    }

    const seenUsers = new Set<string>();
    for (const share of shares) {
        if (!memberIds.has(share.user)) {
            throw new AppError("Every expense share must belong to a household member", 400);
        }
        if (seenUsers.has(share.user)) {
            throw new AppError("A household member can only have one share per expense", 400);
        }
        seenUsers.add(share.user);
    }

    const normalizedShares = shares.map((share) => ({
        user: new mongoose.Types.ObjectId(share.user),
        amount: share.amount,
        settled: share.user === payerId,
        settledAt: null as Date | null
    }));
    if (!seenUsers.has(payerId)) {
        normalizedShares.push({
            user: new mongoose.Types.ObjectId(payerId),
            amount: 0,
            settled: true,
            settledAt: null
        });
    }
    return normalizedShares;
};

const populateExpense = (expense: InstanceType<typeof Expense>) =>
    expense.populate([
        { path: "paidBy", select: "name email profileImage" },
        { path: "shares.user", select: "name email profileImage" }
    ]);

export const getHouseholdExpenses = async (householdId: string, userId: string) => {
    await assertMember(householdId, userId);
    return Expense.find({ household: householdId })
        .populate("paidBy", "name email profileImage")
        .populate("shares.user", "name email profileImage")
        .sort({ createdAt: -1 });
};

export const createExpense = async (
    householdId: string,
    userId: string,
    payload: CreateExpenseInput
) => {
    const household = await assertMember(householdId, userId);
    if (payload.sourceShoppingItem) {
        const item = await ShoppingItem.findById(payload.sourceShoppingItem);
        if (!item) throw new AppError("Source shopping item not found", 404);
        if (item.household.toString() !== householdId) {
            throw new AppError("Source shopping item must belong to this household", 400);
        }
    }
    const memberIds = new Set(household.members.map(String));
    const shares =
        payload.status === "split"
            ? validateShares(payload.shares, payload.totalAmount, userId, memberIds)
            : [];

    const expense = await Expense.create({
        ...payload,
        household: householdId,
        paidBy: userId,
        shares
    });
    return populateExpense(expense);
};

export const convertPendingSplit = async (
    expenseId: string,
    userId: string,
    payload: SplitExpenseInput
) => {
    const expense = await Expense.findById(expenseId);
    if (!expense) throw new AppError("Expense not found", 404);
    const household = await assertMember(expense.household.toString(), userId);
    if (expense.status !== "pending-split") {
        throw new AppError("Only pending-split expenses can be split", 400);
    }
    if (expense.paidBy.toString() !== userId) {
        throw new AppError("Only the expense payer can split this expense", 403);
    }

    expense.shares = validateShares(
        payload.shares,
        expense.totalAmount,
        expense.paidBy.toString(),
        new Set(household.members.map(String))
    );
    expense.splitMode = payload.splitMode;
    expense.status = "split";
    if (payload.dueDate) expense.dueDate = payload.dueDate;
    await expense.save();
    return populateExpense(expense);
};

export const deleteExpense = async (expenseId: string, userId: string) => {
    const expense = await Expense.findById(expenseId);
    if (!expense) throw new AppError("Expense not found", 404);
    await assertMember(expense.household.toString(), userId);
    if (expense.paidBy.toString() !== userId) {
        throw new AppError("Only the expense payer can delete this expense", 403);
    }
    await expense.deleteOne();
    return { deleted: true };
};

export const getHouseholdBalances = async (householdId: string, userId: string) => {
    const household = await assertMember(householdId, userId);
    const members = await User.find({ _id: { $in: household.members } }).select("name");
    const balances = new Map(
        members.map((member) => [
            member.id,
            {
                userId: member.id,
                userName: member.name,
                totalPaid: 0,
                totalOwed: 0,
                toReceive: 0,
                toPay: 0,
                netBalance: 0
            }
        ])
    );
    const expenses = await Expense.find({ household: householdId, status: "split" });

    for (const expense of expenses) {
        const payerId = expense.paidBy.toString();
        const payer = balances.get(payerId);
        if (payer) payer.totalPaid += expense.totalAmount;

        for (const share of expense.shares) {
            const memberId = share.user.toString();
            const member = balances.get(memberId);
            if (!member) continue;
            member.totalOwed += share.amount;
            if (!share.settled && memberId !== payerId) {
                if (payer) payer.toReceive += share.amount;
                member.toPay += share.amount;
            }
        }
    }

    return Array.from(balances.values(), (balance) => ({
        ...balance,
        totalPaid: Number(balance.totalPaid.toFixed(2)),
        totalOwed: Number(balance.totalOwed.toFixed(2)),
        toReceive: Number(balance.toReceive.toFixed(2)),
        toPay: Number(balance.toPay.toFixed(2)),
        netBalance: Number((balance.toReceive - balance.toPay).toFixed(2))
    }));
};

export const getHouseholdSettlements = async (householdId: string, userId: string) => {
    await assertMember(householdId, userId);
    const expenses = await Expense.find({ household: householdId, status: "split" })
        .populate("paidBy", "name email profileImage")
        .populate("shares.user", "name email profileImage")
        .sort({ createdAt: -1 });

    return expenses.flatMap((expense) => {
        const payer = toUserSummary(expense.paidBy);
        if (!payer) return [];
        return expense.shares.flatMap((share) => {
            const debtor = toUserSummary(share.user);
            if (!debtor || debtor._id.toString() === payer._id.toString() || share.amount <= 0) {
                return [];
            }
            return [{
                id: `${expense.id}__${debtor._id.toString()}`,
                householdId,
                expenseId: expense.id,
                expenseTitle: expense.title,
                fromUser: { _id: debtor._id.toString(), name: debtor.name },
                toUser: { _id: payer._id.toString(), name: payer.name },
                fromUserId: debtor._id.toString(),
                fromUserName: debtor.name,
                toUserId: payer._id.toString(),
                toUserName: payer.name,
                amount: share.amount,
                status: share.settled ? "received" : "pending",
                dueDate: expense.dueDate ?? null,
                receivedAt: share.settledAt
            }];
        });
    });
};

const setShareSettled = async (
    expenseId: string,
    shareUserId: string,
    userId: string,
    settled: boolean
) => {
    const expense = await Expense.findById(expenseId);
    if (!expense) throw new AppError("Expense not found", 404);
    await assertMember(expense.household.toString(), userId);
    if (expense.paidBy.toString() !== userId) {
        throw new AppError("Only the expense payer can update received payments", 403);
    }
    if (expense.status !== "split") {
        throw new AppError("Pending-split expenses have no settlements", 400);
    }

    const share = expense.shares.find((item) => item.user.toString() === shareUserId);
    if (!share || share.user.toString() === userId) {
        throw new AppError("Share not found", 404);
    }
    share.settled = settled;
    share.settledAt = settled ? new Date() : null;
    await expense.save();
    return populateExpense(expense);
};

export const markShareReceived = (expenseId: string, shareUserId: string, userId: string) =>
    setShareSettled(expenseId, shareUserId, userId, true);

export const markShareUnreceived = (expenseId: string, shareUserId: string, userId: string) =>
    setShareSettled(expenseId, shareUserId, userId, false);
