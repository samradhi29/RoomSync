import { api } from "./api";
import type {
    ExpenseRecord,
    ExpenseSplitShare,
    MemberBalance,
    SettlementRecord,
    User
} from "../types";

type ApiUser = string | { _id: string; name?: string; id?: string };
type ApiShare = {
    user: ApiUser;
    amount: number;
    settled: boolean;
    settledAt?: string | null;
};
type ApiExpense = {
    _id: string;
    household: string | { _id: string };
    title: string;
    category: ExpenseRecord["category"];
    totalAmount: number;
    paidBy: ApiUser;
    splitMode: ExpenseRecord["splitMode"];
    status: ExpenseRecord["status"];
    shares: ApiShare[];
    dueDate?: string | null;
    notes?: string;
    sourceShoppingItem?: string | { _id: string } | null;
    createdAt: string;
};

const idOf = (value: ApiUser | string | { _id: string } | null | undefined) =>
    typeof value === "string" ? value : value?._id || "";
const nameOf = (value: ApiUser) => (typeof value === "string" ? "" : value.name || "");

const normalizeExpense = (expense: ApiExpense): ExpenseRecord => ({
    id: expense._id,
    householdId: idOf(expense.household),
    title: expense.title,
    category: expense.category,
    totalAmount: expense.totalAmount,
    paidById: idOf(expense.paidBy),
    paidByName: nameOf(expense.paidBy),
    splitMode: expense.splitMode,
    status: expense.status,
    shares: expense.shares.map((share) => ({
        userId: idOf(share.user),
        userName: nameOf(share.user),
        amount: share.amount,
        settled: share.settled,
        settledAt: share.settledAt ?? null
    })),
    dueDate: expense.dueDate ?? undefined,
    notes: expense.notes,
    sourceShoppingItemId:
        typeof expense.sourceShoppingItem === "string"
            ? expense.sourceShoppingItem
            : expense.sourceShoppingItem?._id,
    createdAt: expense.createdAt
});

const notifyExpensesUpdated = () => {
    window.dispatchEvent(new Event("roomsync:expenses-updated"));
};

export const getHouseholdExpenses = async (
    householdId: string,
    _members: User[] = []
): Promise<ExpenseRecord[]> => {
    const { data } = await api.get(`/households/${householdId}/expenses`);
    return (data.data as ApiExpense[]).map(normalizeExpense);
};

export const getHouseholdBalances = async (householdId: string): Promise<MemberBalance[]> => {
    const { data } = await api.get(`/households/${householdId}/balances`);
    return data.data as MemberBalance[];
};

export const getHouseholdSettlements = async (
    householdId: string
): Promise<SettlementRecord[]> => {
    const { data } = await api.get(`/households/${householdId}/settlements`);
    return data.data as SettlementRecord[];
};

export const createExpense = async (payload: {
    householdId: string;
    title: string;
    category: ExpenseRecord["category"];
    totalAmount: number;
    paidById: string;
    paidByName: string;
    splitMode: "equal" | "custom";
    status: "split" | "pending-split";
    shares: ExpenseSplitShare[];
    dueDate?: string;
    notes?: string;
    sourceShoppingItemId?: string;
}): Promise<ExpenseRecord> => {
    const { data } = await api.post(`/households/${payload.householdId}/expenses`, {
        title: payload.title,
        category: payload.category,
        totalAmount: payload.totalAmount,
        splitMode: payload.splitMode,
        status: payload.status,
        shares: payload.shares.map(({ userId, amount }) => ({ user: userId, amount })),
        dueDate: payload.dueDate,
        notes: payload.notes,
        sourceShoppingItem: payload.sourceShoppingItemId
    });
    notifyExpensesUpdated();
    return normalizeExpense(data.data as ApiExpense);
};

export const convertPendingSplit = async (
    expenseId: string,
    splitMode: "equal" | "custom",
    shares: ExpenseSplitShare[],
    dueDate?: string
): Promise<ExpenseRecord> => {
    const { data } = await api.patch(`/expenses/${expenseId}/split`, {
        splitMode,
        shares: shares.map(({ userId, amount }) => ({ user: userId, amount })),
        dueDate
    });
    notifyExpensesUpdated();
    return normalizeExpense(data.data as ApiExpense);
};

export const deleteExpense = async (expenseId: string): Promise<void> => {
    await api.delete(`/expenses/${expenseId}`);
    notifyExpensesUpdated();
};

export const markShareReceived = async (expenseId: string, fromUserId: string) => {
    await api.patch(`/expenses/${expenseId}/shares/${fromUserId}/receive`);
    notifyExpensesUpdated();
};

export const markShareUnsettled = async (expenseId: string, fromUserId: string) => {
    await api.patch(`/expenses/${expenseId}/shares/${fromUserId}/unreceive`);
    notifyExpensesUpdated();
};

export const getAllPendingUnpaidExpenses = async (): Promise<ExpenseRecord[]> => {
    const { data } = await api.get("/households");
    const households = data.data as Array<{ _id: string }>;
    const lists = await Promise.all(
        households.map((household) => getHouseholdExpenses(household._id))
    );
    return lists.flat().filter(
        (expense) =>
            expense.status === "pending-split" ||
            expense.shares.some((share) => !share.settled && share.userId !== expense.paidById)
    );
};
