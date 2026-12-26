import mongoose from "mongoose";
import Expense from "../models/expense.js";
import ShoppingItem from "../models/shoppingItem.js";
import User from "../models/user.js";
import { assertMember } from "./communityService.js";
import { AppError } from "../utils/helpers.js";

type ShareInput = { user: string; amount: number };
type ExpenseInput = {
    title: string;
    category: "groceries" | "utilities" | "rent" | "essentials" | "food" | "other";
    totalAmount: number;
    splitMode: "equal" | "custom";
    status: "split" | "pending-split";
    shares: ShareInput[];
    dueDate?: Date;
    notes?: string;
    sourceShoppingItem?: string;
};
type SplitInput = { splitMode: "equal" | "custom"; shares: ShareInput[]; dueDate?: Date };

const populateExpense = (expense: InstanceType<typeof Expense>) =>
    expense.populate([
        { path: "paidBy", select: "name email profileImage" },
        { path: "shares.user", select: "name email profileImage" }
    ]);

const makeShares = (input: ShareInput[], total: number, payerId: string, memberIds: Set<string>) => {
    const sum = input.reduce((value, share) => value + share.amount, 0);
    if (Math.abs(sum - total) > 0.01) {
        throw new AppError("Shares must add up to the exact total amount", 400);
    }
    if (!memberIds.has(payerId)) throw new AppError("The payer must be a household member", 400);
    const seen = new Set<string>();
    for (const share of input) {
        if (!memberIds.has(share.user)) throw new AppError("All shares must belong to household members", 400);
        if (seen.has(share.user)) throw new AppError("A member can only have one share", 400);
        seen.add(share.user);
    }
    const shares = input.map((share) => ({
        user: new mongoose.Types.ObjectId(share.user),
        amount: share.amount,
        settled: share.user === payerId,
        settledAt: null as Date | null
    }));
    if (!seen.has(payerId)) {
        shares.push({
            user: new mongoose.Types.ObjectId(payerId),
            amount: 0,
            settled: true,
            settledAt: null
        });
    }
    return shares;
};

export const getHouseholdExpenses = async (householdId: string, userId: string) => {
    await assertMember(householdId, userId);
    return Expense.find({ household: householdId })
        .populate("paidBy", "name email profileImage")
        .populate("shares.user", "name email profileImage")
        .sort({ createdAt: -1 });
};

export const createExpense = async (householdId: string, userId: string, input: ExpenseInput) => {
    const household = await assertMember(householdId, userId);
    if (input.sourceShoppingItem) {
        const item = await ShoppingItem.findById(input.sourceShoppingItem);
        if (!item) throw new AppError("Source shopping item not found", 404);
        if (item.household.toString() !== householdId) {
            throw new AppError("Source shopping item must belong to this household", 400);
        }
        if (await Expense.exists({ sourceShoppingItem: item._id })) {
            throw new AppError("An expense already exists for this shopping item", 409);
        }
    }
    const shares =
        input.status === "split"
            ? makeShares(input.shares, input.totalAmount, userId, new Set(household.members.map(String)))
            : [];
    try {
        const expense = await Expense.create({
            ...input,
            household: householdId,
            paidBy: userId,
            shares
        });
        return populateExpense(expense);
    } catch (error) {
        if (
            typeof error === "object" &&
            error !== null &&
            "code" in error &&
            error.code === 11000 &&
            input.sourceShoppingItem
        ) {
            throw new AppError("An expense already exists for this shopping item", 409);
        }
        throw error;
    }
};

export const convertPendingSplit = async (
    expenseId: string,
    userId: string,
    input: SplitInput
) => {
    const expense = await Expense.findById(expenseId);
    if (!expense) throw new AppError("Expense not found", 404);
    const household = await assertMember(expense.household.toString(), userId);
    if (expense.paidBy.toString() !== userId) {
        throw new AppError("Only the payer can split this expense", 403);
    }
    if (expense.status !== "pending-split") {
        throw new AppError("Only pending-split expenses can be split", 400);
    }

    const sourceItem = expense.sourceShoppingItem
        ? await ShoppingItem.findById(expense.sourceShoppingItem)
        : null;
    if (expense.sourceShoppingItem && !sourceItem) {
        throw new AppError("Linked shopping item not found", 404);
    }
    if (sourceItem && sourceItem.household.toString() !== expense.household.toString()) {
        throw new AppError("Linked shopping item belongs to another household", 409);
    }

    const shares = makeShares(
        input.shares,
        expense.totalAmount,
        expense.paidBy.toString(),
        new Set(household.members.map(String))
    );
    const previousSplitStatus = sourceItem?.splitStatus;
    if (sourceItem) {
        sourceItem.splitStatus = "split-now";
        await sourceItem.save();
    }
    expense.shares = shares;
    expense.splitMode = input.splitMode;
    expense.status = "split";
    if (input.dueDate) expense.dueDate = input.dueDate;
    try {
        await expense.save();
    } catch (error) {
        if (sourceItem && previousSplitStatus) {
            sourceItem.splitStatus = previousSplitStatus;
            await sourceItem.save();
        }
        throw error;
    }
    return populateExpense(expense);
};

export const deleteExpense = async (expenseId: string, userId: string) => {
    const expense = await Expense.findById(expenseId);
    if (!expense) throw new AppError("Expense not found", 404);
    await assertMember(expense.household.toString(), userId);
    if (expense.paidBy.toString() !== userId) throw new AppError("Only the payer can delete this expense", 403);
    await expense.deleteOne();
};

export const getHouseholdBalances = async (householdId: string, userId: string) => {
    const household = await assertMember(householdId, userId);
    const [members, expenses] = await Promise.all([
        User.find({ _id: { $in: household.members } }).select("name"),
        Expense.find({ household: householdId, status: "split" })
    ]);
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
    for (const expense of expenses) {
        const payerId = expense.paidBy.toString();
        const payer = balances.get(payerId);
        if (payer) payer.totalPaid += expense.totalAmount;
        for (const share of expense.shares) {
            const memberId = share.user.toString();
            const member = balances.get(memberId);
            if (!member) continue;
            if (memberId !== payerId) member.totalOwed += share.amount;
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
        .populate("paidBy", "name email")
        .populate("shares.user", "name email")
        .sort({ createdAt: -1 });
    return expenses.flatMap((expense) => {
        const payer = expense.paidBy as unknown as { _id: mongoose.Types.ObjectId; name: string };
        return expense.shares.flatMap((share) => {
            const debtor = share.user as unknown as { _id: mongoose.Types.ObjectId; name: string };
            if (debtor._id.toString() === payer._id.toString() || share.amount <= 0) return [];
            return [{
                id: `${expense.id}__${debtor._id.toString()}`,
                householdId,
                expenseId: expense.id,
                expenseTitle: expense.title,
                fromUserId: debtor._id.toString(),
                fromUserName: debtor.name,
                toUserId: payer._id.toString(),
                toUserName: payer.name,
                amount: share.amount,
                status: share.settled ? "received" : "pending",
                dueDate: expense.dueDate,
                receivedAt: share.settledAt
            }];
        });
    });
};

const setShareSettled = async (expenseId: string, shareUserId: string, userId: string, settled: boolean) => {
    const expense = await Expense.findById(expenseId);
    if (!expense) throw new AppError("Expense not found", 404);
    await assertMember(expense.household.toString(), userId);
    if (expense.paidBy.toString() !== userId) throw new AppError("Only the payer can update settlements", 403);
    const share = expense.shares.find((entry) => entry.user.toString() === shareUserId);
    if (!share || share.user.toString() === userId) throw new AppError("Share not found", 404);
    share.settled = settled;
    share.settledAt = settled ? new Date() : null;
    await expense.save();
    return populateExpense(expense);
};

export const markShareReceived = (expenseId: string, shareUserId: string, userId: string) =>
    setShareSettled(expenseId, shareUserId, userId, true);

export const markShareUnreceived = (expenseId: string, shareUserId: string, userId: string) =>
    setShareSettled(expenseId, shareUserId, userId, false);
