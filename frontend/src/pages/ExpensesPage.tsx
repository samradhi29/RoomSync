import { useEffect, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, Plus, Trash2, Check, ArrowRight, Loader2 } from "lucide-react";
import { api, getErrorMessage } from "../services/api";
import {
    convertPendingSplit,
    createExpense,
    deleteExpense,
    getHouseholdBalances,
    getHouseholdExpenses
} from "../services/expenseLocalService";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { formatDate, formatINR, getInitials, labelize } from "../utils/format";
import { AnimatedModal, PageTransition } from "../components/ui/MotionPrimitives";
import type {
    ExpenseRecord,
    ExpenseSplitShare,
    Household,
    MemberBalance,
    User
} from "../types";

export default function ExpensesPage() {
    const [params] = useSearchParams();
    const { user } = useAuth();
    const { toast } = useToast();

    const [household, setHousehold] = useState<Household | null>(null);
    const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
    const [balances, setBalances] = useState<MemberBalance[]>([]);
    const [loading, setLoading] = useState(true);
    const [tab, setTab] = useState<"expenses" | "pending">("expenses");

    // Simple Add / Split modal
    const [modalOpen, setModalOpen] = useState(false);
    const [convertingItem, setConvertingItem] = useState<ExpenseRecord | null>(null);
    const [title, setTitle] = useState("");
    const [category, setCategory] = useState<ExpenseRecord["category"]>("groceries");
    const [amount, setAmount] = useState("");
    const [whenToSplit, setWhenToSplit] = useState<"now" | "later">("now");
    const [splitMode, setSplitMode] = useState<"equal" | "custom">("equal");
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [customAmounts, setCustomAmounts] = useState<Record<string, string>>({});
    const [dueDate, setDueDate] = useState("");

    const getUserId = (u: User) => u.id || u._id || u.email;
    const currentUserId = user?.id || user?._id;

    const refresh = async (hh: Household) => {
        const [list, bal] = await Promise.all([
            getHouseholdExpenses(hh._id, hh.members),
            getHouseholdBalances(hh._id)
        ]);
        setExpenses(list);
        setBalances(bal);
    };

    useEffect(() => {
        const load = async () => {
            setLoading(true);
            try {
                const { data } = await api.get("/households");
                const list: Household[] = data.data || [];
                const id = params.get("id") || localStorage.getItem("roomsync_active_household") || list[0]?._id;
                const picked = list.find((h) => h._id === id) || list[0] || null;
                setHousehold(picked);
                if (picked) {
                    setSelectedIds(picked.members.map(getUserId));
                    await refresh(picked);
                }
            } catch (err) {
                toast(getErrorMessage(err, "Could not load expenses"), "error");
            } finally {
                setLoading(false);
            }
        };
        void load();
    }, []);

    const openAdd = () => {
        setConvertingItem(null);
        setTitle("");
        setAmount("");
        setCategory("groceries");
        setWhenToSplit("now");
        setSplitMode("equal");
        setDueDate("");
        if (household) setSelectedIds(household.members.map(getUserId));
        setCustomAmounts({});
        setModalOpen(true);
    };

    const openConvert = (item: ExpenseRecord) => {
        setConvertingItem(item);
        setTitle(item.title);
        setAmount(String(item.totalAmount));
        setCategory(item.category);
        setWhenToSplit("now");
        setSplitMode("equal");
        setDueDate("");
        if (household) {
            const ids = household.members.map(getUserId);
            setSelectedIds(ids);
            const init: Record<string, string> = {};
            const each = (item.totalAmount / Math.max(1, ids.length)).toFixed(2);
            ids.forEach((id) => (init[id] = each));
            setCustomAmounts(init);
        }
        setModalOpen(true);
    };

    const buildShares = (total: number, payerId: string): ExpenseSplitShare[] | null => {
        if (!household) return null;
        const selected = household.members.filter((m) => selectedIds.includes(getUserId(m)));
        if (selected.length === 0) {
            toast("Pick at least one person to split with", "error");
            return null;
        }
        if (splitMode === "equal") {
            const base = Math.floor((total / selected.length) * 100) / 100;
            return selected.map((m, idx) => ({
                userId: getUserId(m),
                userName: m.name,
                amount:
                    idx === selected.length - 1
                        ? Number((total - base * (selected.length - 1)).toFixed(2))
                        : base,
                settled: getUserId(m) === payerId
            }));
        }
        const sum = selected.reduce((acc, m) => acc + (Number(customAmounts[getUserId(m)]) || 0), 0);
        if (Math.abs(sum - total) > 0.5) {
            toast(`Assigned ${formatINR(sum)} — must equal ${formatINR(total)}`, "error");
            return null;
        }
        return selected.map((m) => ({
            userId: getUserId(m),
            userName: m.name,
            amount: Number(customAmounts[getUserId(m)]) || 0,
            settled: getUserId(m) === payerId
        }));
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (!household || !user) return;
        const total = Number(amount);
        if (!total || total <= 0) {
            toast("Enter a valid amount", "error");
            return;
        }
        try {
            if (convertingItem) {
                const shares = buildShares(total, convertingItem.paidById);
                if (!shares) return;
                await convertPendingSplit(convertingItem.id, splitMode, shares, dueDate || undefined);
                toast("Expense split", "success");
            } else {
                const myId = getUserId(user);
                let shares: ExpenseSplitShare[] = [];
                if (whenToSplit === "now") {
                    const built = buildShares(total, myId);
                    if (!built) return;
                    shares = built;
                }
                await createExpense({
                    householdId: household._id,
                    title,
                    category,
                    totalAmount: total,
                    paidById: myId,
                    paidByName: user.name,
                    splitMode,
                    status: whenToSplit === "now" ? "split" : "pending-split",
                    shares,
                    dueDate: dueDate || undefined
                });
                toast(whenToSplit === "now" ? "Added & split" : "Saved to Split Later", "success");
            }
            setModalOpen(false);
            await refresh(household);
        } catch (err) {
            toast(getErrorMessage(err, "Could not save expense"), "error");
        }
    };

    const handleDelete = async (id: string) => {
        if (!household) return;
        try {
            await deleteExpense(id);
            await refresh(household);
            toast("Expense deleted", "info");
        } catch (err) {
            toast(getErrorMessage(err, "Could not delete expense"), "error");
        }
    };

    const splitExpenses = expenses.filter((e) => e.status === "split");
    const pendingSplits = expenses.filter((e) => e.status === "pending-split");
    const myBalance = balances.find((b) => b.userId === currentUserId);

    const numericTotal = Number(amount) || 0;
    const assignedSum = household
        ? household.members
              .filter((m) => selectedIds.includes(getUserId(m)))
              .reduce((acc, m) => acc + (Number(customAmounts[getUserId(m)]) || 0), 0)
        : 0;
    const leftToAssign = Number((numericTotal - assignedSum).toFixed(2));

    return (
        <PageTransition className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
            <Link
                to="/household"
                className="link-underline text-sm font-semibold text-[#c2bbb0] hover:text-[#f7f4ee] mb-6"
            >
                <ArrowLeft className="w-4 h-4" /> Household
            </Link>

            <div className="flex flex-wrap items-end justify-between gap-4 mt-4 mb-8 pb-4 border-b border-[rgba(247,245,240,0.08)]">
                <h1 className="text-2xl font-bold text-[#f7f4ee] heading-rule">Split Expenses</h1>
                <div className="flex items-center gap-4">
                    <Link
                        to={household ? `/household/settlements?id=${household._id}` : "/household/settlements"}
                        className="link-underline text-sm font-semibold text-[#c96f4a]"
                    >
                        Settlements <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    <button
                        onClick={openAdd}
                        disabled={!household}
                        className="btn-primary px-5 py-2.5 text-sm inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                        <Plus className="w-4 h-4" /> Add Expense
                    </button>
                </div>
            </div>

            {loading ? (
                <div className="py-20 text-center">
                    <Loader2 className="w-6 h-6 animate-spin text-[#c96f4a] mx-auto" />
                </div>
            ) : !household ? (
                <div className="glass-strong p-10 text-center text-sm text-[#c2bbb0]">
                    Join or create a household first.
                </div>
            ) : (
                <div className="space-y-10">
                    {/* Clear 3-number personal summary — plain English */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                        <div className="glass-card p-5">
                            <p className="text-xs font-semibold text-[#c2bbb0]">You Paid</p>
                            <p className="font-mono text-2xl font-bold text-[#f7f4ee] tabular-nums mt-1">
                                {formatINR(myBalance?.totalPaid || 0)}
                            </p>
                        </div>
                        <div className="glass-card p-5">
                            <p className="text-xs font-semibold text-[#c2bbb0]">You Get Back</p>
                            <p className="font-mono text-2xl font-bold text-[#98cfa9] tabular-nums mt-1">
                                {formatINR(myBalance?.toReceive || 0)}
                            </p>
                        </div>
                        <div className="glass-card p-5">
                            <p className="text-xs font-semibold text-[#c2bbb0]">You Owe</p>
                            <p className="font-mono text-2xl font-bold text-[#eba0a0] tabular-nums mt-1">
                                {formatINR(myBalance?.toPay || 0)}
                            </p>
                        </div>
                    </div>

                    {/* Clean Tabs with terracotta underline */}
                    <div>
                        <div className="flex items-center gap-8 border-b border-[rgba(247,245,240,0.08)] mb-5">
                            <button
                                onClick={() => setTab("expenses")}
                                className={`relative pb-3 text-sm font-semibold transition-colors ${
                                    tab === "expenses" ? "text-[#f7f4ee]" : "text-[#c2bbb0] hover:text-[#f7f4ee]"
                                }`}
                            >
                                All Expenses ({splitExpenses.length})
                                {tab === "expenses" && (
                                    <span className="absolute left-0 right-0 -bottom-[1px] h-[2px] rounded-full bg-[#c96f4a]" />
                                )}
                            </button>
                            <button
                                onClick={() => setTab("pending")}
                                className={`relative pb-3 text-sm font-semibold transition-colors ${
                                    tab === "pending" ? "text-[#f7f4ee]" : "text-[#c2bbb0] hover:text-[#f7f4ee]"
                                }`}
                            >
                                Split Later ({pendingSplits.length})
                                {tab === "pending" && (
                                    <span className="absolute left-0 right-0 -bottom-[1px] h-[2px] rounded-full bg-[#c96f4a]" />
                                )}
                            </button>
                        </div>

                        {tab === "expenses" ? (
                            splitExpenses.length === 0 ? (
                                <div className="glass-strong p-10 text-center text-sm text-[#c2bbb0]">
                                    No split expenses yet. Click <strong>Add Expense</strong> to start.
                                </div>
                            ) : (
                                <div className="divide-y divide-[rgba(247,245,240,0.08)] border-t border-b border-[rgba(247,245,240,0.08)]">
                                    {splitExpenses.map((exp) => (
                                        <div
                                            key={exp.id}
                                            className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                                        >
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-2.5 flex-wrap">
                                                    <h3 className="text-base font-bold text-[#f7f4ee]">
                                                        {exp.title}
                                                    </h3>
                                                    <span className="text-xs font-semibold text-[#c2bbb0]">
                                                        · {labelize(exp.category)}
                                                    </span>
                                                </div>
                                                <p className="text-xs text-[#c2bbb0] mt-1">
                                                    Paid by{" "}
                                                    <span className="text-[#f7f4ee] font-semibold">
                                                        {exp.paidByName}
                                                    </span>{" "}
                                                    on {formatDate(exp.createdAt)}
                                                </p>

                                                {/* Plain-English share summary */}
                                                <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2.5 text-xs font-semibold">
                                                    {exp.shares
                                                        .filter((s) => s.userId !== exp.paidById)
                                                        .map((s) => (
                                                            <span
                                                                key={s.userId}
                                                                className={
                                                                    s.settled
                                                                        ? "text-[#98cfa9] inline-flex items-center gap-1"
                                                                        : "text-[#eba0a0]"
                                                                }
                                                            >
                                                                {s.settled && <Check className="w-3.5 h-3.5" />}
                                                                {s.userName.split(" ")[0]}{" "}
                                                                {s.settled ? "paid" : "owes"}{" "}
                                                                {formatINR(s.amount)}
                                                            </span>
                                                        ))}
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-4 shrink-0">
                                                <div className="text-right">
                                                    <p className="font-mono text-lg font-bold text-[#f7f4ee] tabular-nums">
                                                        {formatINR(exp.totalAmount)}
                                                    </p>
                                                    <p className="text-xs text-[#b3ada2] capitalize">
                                                        {exp.splitMode} split
                                                    </p>
                                                </div>
                                                <button
                                                    onClick={() => handleDelete(exp.id)}
                                                    className="p-2 rounded-lg text-[#9c968b] hover:text-[#eba0a0] hover:bg-[#c05a5a]/12 transition"
                                                    aria-label="Delete expense"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )
                        ) : pendingSplits.length === 0 ? (
                            <div className="glass-strong p-10 text-center text-sm text-[#c2bbb0]">
                                Nothing waiting to be split.
                            </div>
                        ) : (
                            <div className="divide-y divide-[rgba(247,245,240,0.08)] border-t border-b border-[rgba(247,245,240,0.08)]">
                                {pendingSplits.map((exp) => (
                                    <div
                                        key={exp.id}
                                        className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                                    >
                                        <div>
                                            <h3 className="text-base font-bold text-[#f7f4ee]">{exp.title}</h3>
                                            <p className="text-xs text-[#c2bbb0] mt-1">
                                                Paid by <strong className="text-[#f7f4ee]">{exp.paidByName}</strong> · Saved for later
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-3 shrink-0">
                                            <span className="font-mono text-lg font-bold text-[#f7f4ee] tabular-nums">
                                                {formatINR(exp.totalAmount)}
                                            </span>
                                            <button
                                                onClick={() => openConvert(exp)}
                                                className="btn-primary px-4 py-2 text-xs"
                                            >
                                                Split Now
                                            </button>
                                            <button
                                                onClick={() => handleDelete(exp.id)}
                                                className="p-2 rounded-lg text-[#9c968b] hover:text-[#eba0a0] transition"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Simple Member Balances — open list */}
                    <section>
                        <h2 className="text-lg font-bold text-[#f7f4ee] heading-rule mb-5">
                            Group Balances
                        </h2>
                        <div className="divide-y divide-[rgba(247,245,240,0.08)] border-t border-b border-[rgba(247,245,240,0.08)]">
                            {balances.map((b) => (
                                <div
                                    key={b.userId}
                                    className="py-4 flex items-center justify-between gap-4"
                                >
                                    <div className="flex items-center gap-3">
                                        <span className="w-9 h-9 rounded-full bg-[#24231f] text-xs font-bold text-[#c96f4a] flex items-center justify-center">
                                            {getInitials(b.userName)}
                                        </span>
                                        <div>
                                            <p className="text-sm font-bold text-[#f7f4ee]">{b.userName}</p>
                                            <p className="text-xs text-[#c2bbb0]">
                                                Paid {formatINR(b.totalPaid)} total
                                            </p>
                                        </div>
                                    </div>
                                    <span
                                        className={`font-mono text-sm font-bold tabular-nums ${
                                            b.netBalance > 0
                                                ? "text-[#98cfa9]"
                                                : b.netBalance < 0
                                                  ? "text-[#eba0a0]"
                                                  : "text-[#c2bbb0]"
                                        }`}
                                    >
                                        {b.netBalance > 0
                                            ? `Gets back ${formatINR(b.netBalance)}`
                                            : b.netBalance < 0
                                              ? `Owes ${formatINR(Math.abs(b.netBalance))}`
                                              : "Settled up"}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </section>
                </div>
            )}

            {/* Step-by-step Add / Split Modal */}
            <AnimatedModal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                title={convertingItem ? `Split "${convertingItem.title}"` : "Add Expense"}
                maxWidth="max-w-md"
            >
                {household && (
                    <form onSubmit={handleSubmit} className="space-y-5">
                        {!convertingItem && (
                            <div className="space-y-3">
                                <div>
                                    <label className="text-xs mb-1 block">1. What did you pay for?</label>
                                    <input
                                        required
                                        value={title}
                                        onChange={(e) => setTitle(e.target.value)}
                                        placeholder="e.g. WiFi Bill, Groceries"
                                        className="input-dark"
                                    />
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="text-xs mb-1 block">Total Amount (₹)</label>
                                        <input
                                            type="number"
                                            required
                                            min={1}
                                            value={amount}
                                            onChange={(e) => setAmount(e.target.value)}
                                            placeholder="0"
                                            className="input-dark font-mono"
                                        />
                                    </div>
                                    <div>
                                        <label className="text-xs mb-1 block">Category</label>
                                        <select
                                            value={category}
                                            onChange={(e) =>
                                                setCategory(e.target.value as ExpenseRecord["category"])
                                            }
                                            className="input-dark"
                                        >
                                            <option value="groceries">Groceries</option>
                                            <option value="utilities">Utilities</option>
                                            <option value="rent">Rent</option>
                                            <option value="essentials">Essentials</option>
                                            <option value="food">Food</option>
                                            <option value="other">Other</option>
                                        </select>
                                    </div>
                                </div>

                                <div>
                                    <label className="text-xs mb-1.5 block">2. When do you want to split?</label>
                                    <div className="grid grid-cols-2 gap-2.5">
                                        <button
                                            type="button"
                                            onClick={() => setWhenToSplit("now")}
                                            className={`py-2.5 rounded-xl text-xs font-bold border transition ${
                                                whenToSplit === "now"
                                                    ? "bg-[#c96f4a] text-[#11100e] border-[#c96f4a]"
                                                    : "border-[rgba(247,245,240,0.14)] text-[#c2bbb0]"
                                            }`}
                                        >
                                            Split Now
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setWhenToSplit("later")}
                                            className={`py-2.5 rounded-xl text-xs font-bold border transition ${
                                                whenToSplit === "later"
                                                    ? "bg-[#c96f4a] text-[#11100e] border-[#c96f4a]"
                                                    : "border-[rgba(247,245,240,0.14)] text-[#c2bbb0]"
                                            }`}
                                        >
                                            Split Later
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}

                        {whenToSplit === "now" && (
                            <div className="space-y-3 pt-2 border-t border-[rgba(247,245,240,0.08)]">
                                <div className="flex items-center justify-between">
                                    <label className="text-xs">
                                        {convertingItem ? "Who shares this?" : "3. Who shares this?"}
                                    </label>
                                    <div className="flex gap-3 text-xs font-semibold">
                                        {(["equal", "custom"] as const).map((m) => (
                                            <button
                                                key={m}
                                                type="button"
                                                onClick={() => setSplitMode(m)}
                                                className={`pb-0.5 border-b-2 transition ${
                                                    splitMode === m
                                                        ? "text-[#f7f4ee] border-[#c96f4a]"
                                                        : "text-[#c2bbb0] border-transparent"
                                                }`}
                                            >
                                                {m === "equal" ? "Equal" : "Custom"}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                <div className="divide-y divide-[rgba(247,245,240,0.07)]">
                                    {household.members.map((m) => {
                                        const mid = getUserId(m);
                                        const checked = selectedIds.includes(mid);
                                        const perEqual =
                                            numericTotal > 0 && selectedIds.length > 0
                                                ? numericTotal / selectedIds.length
                                                : 0;
                                        return (
                                            <div
                                                key={mid}
                                                className="py-2.5 flex items-center justify-between gap-3"
                                            >
                                                <label className="flex items-center gap-2.5 text-sm font-semibold text-[#f7f4ee] cursor-pointer">
                                                    <input
                                                        type="checkbox"
                                                        checked={checked}
                                                        onChange={(e) =>
                                                            setSelectedIds((prev) =>
                                                                e.target.checked
                                                                    ? [...prev, mid]
                                                                    : prev.filter((x) => x !== mid)
                                                            )
                                                        }
                                                        className="w-4 h-4 accent-[#c96f4a]"
                                                    />
                                                    {m.name}
                                                </label>
                                                {checked && splitMode === "custom" ? (
                                                    <input
                                                        type="number"
                                                        min={0}
                                                        value={customAmounts[mid] || ""}
                                                        onChange={(e) =>
                                                            setCustomAmounts((prev) => ({
                                                                ...prev,
                                                                [mid]: e.target.value
                                                            }))
                                                        }
                                                        placeholder="₹0"
                                                        className="input-dark w-24 py-1.5 text-right font-mono text-xs"
                                                    />
                                                ) : checked && numericTotal > 0 ? (
                                                    <span className="font-mono text-xs font-semibold text-[#c2bbb0]">
                                                        {formatINR(perEqual)}
                                                    </span>
                                                ) : null}
                                            </div>
                                        );
                                    })}
                                </div>

                                {splitMode === "custom" && numericTotal > 0 && (
                                    <p
                                        className={`text-xs font-semibold text-right ${
                                            Math.abs(leftToAssign) <= 0.5
                                                ? "text-[#98cfa9]"
                                                : "text-[#e7a080]"
                                        }`}
                                    >
                                        {Math.abs(leftToAssign) <= 0.5
                                            ? "Amounts match total"
                                            : leftToAssign > 0
                                              ? `${formatINR(leftToAssign)} left to assign`
                                              : `${formatINR(Math.abs(leftToAssign))} over total`}
                                    </p>
                                )}

                                <div>
                                    <label className="text-xs mb-1 block">Payment due date (optional)</label>
                                    <input
                                        type="date"
                                        value={dueDate}
                                        onChange={(e) => setDueDate(e.target.value)}
                                        className="input-dark text-xs"
                                    />
                                </div>
                            </div>
                        )}

                        <div className="flex justify-end gap-2 pt-2">
                            <button
                                type="button"
                                onClick={() => setModalOpen(false)}
                                className="btn-secondary px-4 py-2 text-sm"
                            >
                                Cancel
                            </button>
                            <button type="submit" className="btn-primary px-5 py-2 text-sm">
                                {convertingItem
                                    ? "Split Now"
                                    : whenToSplit === "now"
                                      ? "Save & Split"
                                      : "Save for Later"}
                            </button>
                        </div>
                    </form>
                )}
            </AnimatedModal>
        </PageTransition>
    );
}
