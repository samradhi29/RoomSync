import type {
    ExpenseRecord,
    ExpenseSplitShare,
    MemberBalance,
    SettlementRecord,
    User
} from "../types";

/**
 * ============================================================================
 * FRONTEND-ONLY SPLITWISE ADAPTER (localStorage)
 * ----------------------------------------------------------------------------
 * NOTE: The backend for expenses & settlements is intentionally NOT built yet
 * so you can build it yourself using Code0!
 *
 * When your Code0 backend is ready, replace each method body below with:
 *   - GET    /api/v1/households/:householdId/expenses
 *   - POST   /api/v1/households/:householdId/expenses
 *   - PATCH  /api/v1/expenses/:expenseId/split
 *   - DELETE /api/v1/expenses/:expenseId
 *   - GET    /api/v1/households/:householdId/settlements
 *   - PATCH  /api/v1/settlements/:settlementId/receive
 * ============================================================================
 */

const STORAGE_KEY = "roomsync_local_expenses_v1";

const uid = () => `exp_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

const readAll = (): ExpenseRecord[] => {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
};

const writeAll = (records: ExpenseRecord[]) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    window.dispatchEvent(new Event("roomsync:expenses-updated"));
};

const getUserId = (user: User): string => user.id || user._id || user.email;

export const ensureSeededExpenses = (householdId: string, members: User[]): ExpenseRecord[] => {
    const all = readAll();
    const existing = all.filter((e) => e.householdId === householdId);
    if (existing.length > 0 || members.length === 0) return existing;

    const m0 = members[0];
    const m1 = members[1] || members[0];
    const m2 = members[2] || members[0];

    const m0Id = getUserId(m0);
    const m1Id = getUserId(m1);
    const m2Id = getUserId(m2);

    const uniqueMembers = Array.from(new Map(members.map((m) => [getUserId(m), m])).values());
    const perMemberWifi = Math.round((1500 / uniqueMembers.length) * 100) / 100;

    const seeds: ExpenseRecord[] = [
        {
            id: uid(),
            householdId,
            title: "ACT Fibernet WiFi (Monthly)",
            category: "utilities",
            totalAmount: 1500,
            paidById: m0Id,
            paidByName: m0.name,
            splitMode: "equal",
            status: "split",
            shares: uniqueMembers.map((m, idx) => ({
                userId: getUserId(m),
                userName: m.name,
                amount:
                    idx === uniqueMembers.length - 1
                        ? Number((1500 - perMemberWifi * (uniqueMembers.length - 1)).toFixed(2))
                        : perMemberWifi,
                settled: getUserId(m) === m0Id
            })),
            dueDate: new Date(Date.now() + 1000 * 60 * 60 * 48).toISOString(),
            notes: "Bill due on the 1st of the month",
            createdAt: new Date(Date.now() - 1000 * 60 * 60 * 36).toISOString()
        },
        {
            id: uid(),
            householdId,
            title: "Weekly Vegetables & Pantry Run",
            category: "groceries",
            totalAmount: 1240,
            paidById: m1Id,
            paidByName: m1.name,
            splitMode: "custom",
            status: "split",
            shares:
                uniqueMembers.length >= 2
                    ? uniqueMembers.map((m, idx) => {
                          const share =
                              idx === 0
                                  ? 440
                                  : idx === 1
                                    ? 400
                                    : Number(
                                          (
                                              (1240 - 840) /
                                              Math.max(1, uniqueMembers.length - 2)
                                          ).toFixed(2)
                                      );
                          return {
                              userId: getUserId(m),
                              userName: m.name,
                              amount: share,
                              settled: getUserId(m) === m1Id
                          };
                      })
                    : [{ userId: m1Id, userName: m1.name, amount: 1240, settled: true }],
            dueDate: new Date(Date.now() + 1000 * 60 * 60 * 96).toISOString(),
            notes: "Added from BigBasket order",
            createdAt: new Date(Date.now() - 1000 * 60 * 60 * 18).toISOString()
        },
        {
            id: uid(),
            householdId,
            title: "Almond Milk & Oats",
            category: "groceries",
            totalAmount: 680,
            paidById: m2Id,
            paidByName: m2.name,
            splitMode: "equal",
            status: "pending-split",
            shares: [],
            notes: "Saved via Split Later from Shared Shopping List",
            createdAt: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString()
        }
    ];

    writeAll([...all, ...seeds]);
    return seeds;
};

export const getHouseholdExpenses = async (
    householdId: string,
    members: User[] = []
): Promise<ExpenseRecord[]> => {
    const all = readAll();
    const list = all.filter((e) => e.householdId === householdId);
    if (list.length === 0 && members.length > 0) {
        return ensureSeededExpenses(householdId, members);
    }
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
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
    const all = readAll();
    const record: ExpenseRecord = {
        ...payload,
        id: uid(),
        createdAt: new Date().toISOString()
    };
    writeAll([record, ...all]);
    return record;
};

export const convertPendingSplit = async (
    expenseId: string,
    splitMode: "equal" | "custom",
    shares: ExpenseSplitShare[],
    dueDate?: string
): Promise<ExpenseRecord | null> => {
    const all = readAll();
    const idx = all.findIndex((e) => e.id === expenseId);
    if (idx === -1) return null;

    all[idx] = {
        ...all[idx],
        splitMode,
        status: "split",
        shares,
        dueDate: dueDate || all[idx].dueDate
    };
    writeAll(all);
    return all[idx];
};

export const deleteExpense = async (expenseId: string): Promise<void> => {
    const all = readAll().filter((e) => e.id !== expenseId);
    writeAll(all);
};

export const markShareReceived = async (
    expenseId: string,
    fromUserId: string
): Promise<ExpenseRecord | null> => {
    const all = readAll();
    const idx = all.findIndex((e) => e.id === expenseId);
    if (idx === -1) return null;

    all[idx] = {
        ...all[idx],
        shares: all[idx].shares.map((s) =>
            s.userId === fromUserId
                ? { ...s, settled: true, settledAt: new Date().toISOString() }
                : s
        )
    };
    writeAll(all);
    return all[idx];
};

export const markShareUnsettled = async (
    expenseId: string,
    fromUserId: string
): Promise<ExpenseRecord | null> => {
    const all = readAll();
    const idx = all.findIndex((e) => e.id === expenseId);
    if (idx === -1) return null;

    all[idx] = {
        ...all[idx],
        shares: all[idx].shares.map((s) =>
            s.userId === fromUserId ? { ...s, settled: false, settledAt: null } : s
        )
    };
    writeAll(all);
    return all[idx];
};

export const getSettlements = (expenses: ExpenseRecord[]): SettlementRecord[] => {
    const settlements: SettlementRecord[] = [];
    for (const exp of expenses) {
        if (exp.status !== "split") continue;
        for (const share of exp.shares) {
            if (share.userId === exp.paidById || share.amount <= 0) continue;
            settlements.push({
                id: `${exp.id}__${share.userId}`,
                householdId: exp.householdId,
                expenseId: exp.id,
                expenseTitle: exp.title,
                fromUserId: share.userId,
                fromUserName: share.userName,
                toUserId: exp.paidById,
                toUserName: exp.paidByName,
                amount: share.amount,
                status: share.settled ? "received" : "pending",
                dueDate: exp.dueDate,
                receivedAt: share.settledAt
            });
        }
    }
    return settlements.sort((a, b) => (a.status === b.status ? 0 : a.status === "pending" ? -1 : 1));
};

export const computeBalances = (
    expenses: ExpenseRecord[],
    members: User[]
): MemberBalance[] => {
    const map = new Map<string, MemberBalance>();

    for (const m of members) {
        const id = getUserId(m);
        map.set(id, {
            userId: id,
            userName: m.name,
            totalPaid: 0,
            totalOwed: 0,
            toReceive: 0,
            toPay: 0,
            netBalance: 0
        });
    }

    const ensure = (id: string, name: string) => {
        if (!map.has(id)) {
            map.set(id, {
                userId: id,
                userName: name,
                totalPaid: 0,
                totalOwed: 0,
                toReceive: 0,
                toPay: 0,
                netBalance: 0
            });
        }
        return map.get(id)!;
    };

    for (const exp of expenses) {
        if (exp.status !== "split") continue;
        const payer = ensure(exp.paidById, exp.paidByName);
        payer.totalPaid += exp.totalAmount;

        for (const share of exp.shares) {
            const member = ensure(share.userId, share.userName);
            member.totalOwed += share.amount;
            if (!share.settled && share.userId !== exp.paidById) {
                payer.toReceive += share.amount;
                member.toPay += share.amount;
            }
        }
    }

    for (const b of map.values()) {
        b.totalPaid = Number(b.totalPaid.toFixed(2));
        b.totalOwed = Number(b.totalOwed.toFixed(2));
        b.toReceive = Number(b.toReceive.toFixed(2));
        b.toPay = Number(b.toPay.toFixed(2));
        b.netBalance = Number((b.toReceive - b.toPay).toFixed(2));
    }

    return Array.from(map.values());
};

export const getPendingSplitCount = (householdId?: string): number => {
    const all = readAll();
    return all.filter(
        (e) =>
            e.status === "pending-split" &&
            (!householdId || e.householdId === householdId)
    ).length;
};

export const getAllPendingUnpaidExpenses = (): ExpenseRecord[] => {
    return readAll().filter(
        (e) =>
            e.status === "pending-split" ||
            e.shares.some((s) => !s.settled && s.userId !== e.paidById)
    );
};
