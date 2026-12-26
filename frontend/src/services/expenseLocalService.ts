import { api } from "./api";
import type {
    ExpenseRecord,
    ExpenseSplitShare,
    MemberBalance,
    SettlementRecord,
    User
} from "../types";

type ApiUser = string | { _id?: string; id?: string; name?: string };
type ApiShare = {
    user: ApiUser;
    amount: number;
    settled: boolean;
    settledAt?: string | null;
};
type ApiExpense = {
    _id: string;
    id?: string;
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
    createdAt?: string;
};

const getId = (value: ApiUser | { _id: string } | null | undefined): string => {
    if (typeof value === "string") return value;
    return value?._id || (value && "id" in value ? value.id : undefined) || "";
};

const getName = (value: ApiUser): string =>
    typeof value === "string" ? "" : value.name || "";

const notifyExpenseUpdate = () => {
    window.dispatchEvent(new Event("roomsync:expenses-updated"));
};

const normalizeExpense = (expense: ApiExpense): ExpenseRecord => {
    const payerId = getId(expense.paidBy);
    return {
        id: expense._id || expense.id || "",
        householdId: getId(expense.household),
        title: expense.title,
        category: expense.category,
        totalAmount: expense.totalAmount,
        paidById: payerId,
        paidByName: getName(expense.paidBy),
        splitMode: expense.splitMode,
        status: expense.status,
        shares: expense.shares.map((share) => ({
            userId: getId(share.user),
            userName: getName(share.user),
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
        createdAt: expense.createdAt || ""
    };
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
    notifyExpenseUpdate();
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
    notifyExpenseUpdate();
    return normalizeExpense(data.data as ApiExpense);
};

export const deleteExpense = async (expenseId: string): Promise<void> => {
    await api.delete(`/expenses/${expenseId}`);
    notifyExpenseUpdate();
};

export const markShareReceived = async (
    expenseId: string,
    fromUserId: string
): Promise<ExpenseRecord> => {
    const { data } = await api.patch(
        `/expenses/${expenseId}/shares/${fromUserId}/receive`
    );
    notifyExpenseUpdate();
    return normalizeExpense(data.data as ApiExpense);
};

export const markShareUnsettled = async (
    expenseId: string,
    fromUserId: string
): Promise<ExpenseRecord> => {
    const { data } = await api.patch(
        `/expenses/${expenseId}/shares/${fromUserId}/unreceive`
    );
    notifyExpenseUpdate();
    return normalizeExpense(data.data as ApiExpense);
};

export const getAllPendingUnpaidExpenses = async (): Promise<ExpenseRecord[]> => {
    const { data } = await api.get("/households");
    const households = data.data as Array<{ _id: string }>;
    const expenseLists = await Promise.all(
        households.map((household) => getHouseholdExpenses(household._id))
    );
    return expenseLists.flat().filter(
        (expense) =>
            expense.status === "pending-split" ||
            expense.shares.some((share) => !share.settled && share.userId !== expense.paidById)
    );
};
