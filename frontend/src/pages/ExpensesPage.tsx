import { useEffect, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
    Wallet,
    ArrowLeft,
    Plus,
    Clock,
    CheckCircle2,
    Trash2,
    Code2,
    ArrowRight,
    Loader2
} from "lucide-react";
import { api, getErrorMessage } from "../services/api";
import {
    computeBalances,
    convertPendingSplit,
    createExpense,
    deleteExpense,
    getHouseholdExpenses
} from "../services/expenseLocalService";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { formatDate, formatINR, getInitials, labelize } from "../utils/format";
import { AnimatedModal, PageTransition, StatusBadge } from "../components/ui/MotionPrimitives";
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
    const [tab, setTab] = useState<"all" | "pending-split">("all");

    // Add / Split modal state
    const [modalOpen, setModalOpen] = useState(false);
    const [convertingItem, setConvertingItem] = useState<ExpenseRecord | null>(null);
    const [title, setTitle] = useState("");
    const [category, setCategory] = useState<ExpenseRecord["category"]>("groceries");
    const [amount, setAmount] = useState("");
    const [actionMode, setActionMode] = useState<"split-now" | "split-later">("split-now");
    const [splitMode, setSplitMode] = useState<"equal" | "custom">("equal");
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [customAmounts, setCustomAmounts] = useState<Record<string, string>>({});
    const [dueDate, setDueDate] = useState("");

    const getUserId = (u: User) => u.id || u._id || u.email;

    const refreshLocal = async (hh: Household) => {
        const list = await getHouseholdExpenses(hh._id, hh.members);
        setExpenses(list);
        setBalances(computeBalances(list, hh.members));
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
                    await refreshLocal(picked);
                }
            } catch (err) {
                toast(getErrorMessage(err, "Could not load household"), "error");
            } finally {
                setLoading(false);
            }
        };
        void load();
    }, []);

    const openAddModal = () => {
        setConvertingItem(null);
        setTitle("");
        setAmount("");
        setCategory("groceries");
        setActionMode("split-now");
        setSplitMode("equal");
        setDueDate("");
        if (household) setSelectedIds(household.members.map(getUserId));
        setCustomAmounts({});
        setModalOpen(true);
    };

    const openConvertModal = (item: ExpenseRecord) => {
        setConvertingItem(item);
        setTitle(item.title);
        setAmount(String(item.totalAmount));
        setCategory(item.category);
        setActionMode("split-now");
        setSplitMode("equal");
        if (household) {
            const ids = household.members.map(getUserId);
            setSelectedIds(ids);
            const init: Record<string, string> = {};
            ids.forEach((id) => (init[id] = (item.totalAmount / Math.max(1, ids.length)).toFixed(2)));
            setCustomAmounts(init);
        }
        setModalOpen(true);
    };

    const buildShares = (total: number, payerId: string): ExpenseSplitShare[] | null => {
        if (!household) return null;
        const selected = household.members.filter((m) => selectedIds.includes(getUserId(m)));
        if (selected.length === 0) {
            toast("Select at least one roommate", "error");
            return null;
        }
        if (splitMode === "equal") {
            const per = Math.floor((total / selected.length) * 100) / 100;
            return selected.map((m, idx) => ({
                userId: getUserId(m),
                userName: m.name,
                amount:
                    idx === selected.length - 1
                        ? Number((total - per * (selected.length - 1)).toFixed(2))
                        : per,
                settled: getUserId(m) === payerId
            }));
        }
        const sum = selected.reduce((acc, m) => acc + (Number(customAmounts[getUserId(m)]) || 0), 0);
        if (Math.abs(sum - total) > 0.5) {
            toast(`Custom split (${formatINR(sum)}) must equal total (${formatINR(total)})`, "error");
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
            toast("Enter a valid expense amount", "error");
            return;
        }

        if (convertingItem) {
            const shares = buildShares(total, convertingItem.paidById);
            if (!shares) return;
            await convertPendingSplit(convertingItem.id, splitMode, shares, dueDate || undefined);
            toast("Pending item split across selected roommates!", "success");
        } else {
            const myId = getUserId(user);
            let shares: ExpenseSplitShare[] = [];
            if (actionMode === "split-now") {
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
                status: actionMode === "split-now" ? "split" : "pending-split",
                shares,
                dueDate: dueDate || undefined
            });
            toast(
                actionMode === "split-now"
                    ? "Expense added & split!"
                    : "Saved in your Split Later queue!",
                "success"
            );
        }

        setModalOpen(false);
        await refreshLocal(household);
    };

    const handleDelete = async (id: string) => {
        if (!household) return;
        await deleteExpense(id);
        await refreshLocal(household);
        toast("Expense removed", "info");
    };

    const splitExpenses = expenses.filter((e) => e.status === "split");
    const pendingSplits = expenses.filter((e) => e.status === "pending-split");
    const totalGroupSpend = splitExpenses.reduce((acc, e) => acc + e.totalAmount, 0);
    const customSum = household
        ? household.members
              .filter((m) => selectedIds.includes(getUserId(m)))
              .reduce((acc, m) => acc + (Number(customAmounts[getUserId(m)]) || 0), 0)
        : 0;

    return (
        <PageTransition className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
            <Link
                to="/household"
                className="inline-flex items-center gap-2 text-sm text-[#9e9990] hover:text-[#f2f0ec] mb-6 transition"
            >
                <ArrowLeft className="w-4 h-4" /> Back to Household Hub
            </Link>

            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
                <div>
                    <div className="inline-flex items-center gap-2 mb-2">
                        <StatusBadge tone="amber">
                            <Code2 className="w-3 h-3" />
                            Frontend Adapter · Code0 Backend Slot
                        </StatusBadge>
                    </div>
                    <h1 className="text-2xl font-semibold text-[#f2f0ec] flex items-center gap-3">
                        <Wallet className="w-6 h-6 text-[#c96f4a]" />
                        Expense Dashboard
                    </h1>
                    <p className="text-[#9e9990] mt-1 text-sm">
                        Splitwise-style balances, Split Now (equal/custom) & Split Later queue.
                    </p>
                </div>
                <div className="flex gap-2.5 flex-wrap">
                    <Link
                        to={household ? `/household/settlements?id=${household._id}` : "/household/settlements"}
                        className="btn-secondary px-4 py-2.5 rounded-xl text-sm flex items-center gap-1.5"
                    >
                        Settlements Ledger <ArrowRight className="w-4 h-4" />
                    </Link>
                    <button
                        onClick={openAddModal}
                        disabled={!household}
                        className="btn-primary px-5 py-2.5 rounded-xl text-sm flex items-center gap-2 disabled:opacity-50"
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
                <div className="glass-strong rounded-xl p-10 text-center text-[#9e9990]">
                    Create or join a household first to manage shared expenses.
                </div>
            ) : (
                <div className="space-y-8">
                    {/* Member Balances Grid */}
                    <section>
                        <div className="flex items-center justify-between mb-3">
                            <h2 className="text-sm font-semibold uppercase tracking-wider text-[#9e9990]">
                                Member Balances
                            </h2>
                            <span className="text-xs text-[#9e9990]">
                                Total Group Spend:{" "}
                                <span className="font-mono font-semibold text-[#f2f0ec]">
                                    {formatINR(totalGroupSpend)}
                                </span>
                            </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {balances.map((b, idx) => (
                                <motion.div
                                    key={b.userId}
                                    initial={{ opacity: 0, y: 14 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: idx * 0.05 }}
                                    className="glass-card rounded-xl p-5"
                                >
                                    <div className="flex items-center justify-between mb-4">
                                        <div className="flex items-center gap-2.5">
                                            <div className="w-10 h-10 rounded-xl bg-[#c96f4a] flex items-center justify-center text-xs font-bold text-[#f2f0ec]">
                                                {getInitials(b.userName)}
                                            </div>
                                            <div>
                                                <p className="font-semibold text-[#f2f0ec] text-sm">
                                                    {b.userName}
                                                </p>
                                                <p className="text-[11px] text-[#9e9990]">
                                                    Paid {formatINR(b.totalPaid)}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-[10px] uppercase tracking-wider text-[#9e9990]">
                                                Net Balance
                                            </p>
                                            <p
                                                className={`font-mono font-bold text-lg tabular-nums ${
                                                    b.netBalance > 0
                                                        ? "text-[#8ac29d]"
                                                        : b.netBalance < 0
                                                          ? "text-[#e08b8b]"
                                                          : "text-[#c9c4bc]"
                                                }`}
                                            >
                                                {b.netBalance > 0
                                                    ? `+${formatINR(b.netBalance)}`
                                                    : formatINR(b.netBalance)}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="grid grid-cols-2 gap-2 text-xs pt-3 border-t border-[#262622]">
                                        <div className="glass rounded-xl p-2.5">
                                            <span className="text-[#9e9990] block">To Receive</span>
                                            <span className="font-mono font-semibold text-[#8ac29d]">
                                                {formatINR(b.toReceive)}
                                            </span>
                                        </div>
                                        <div className="glass rounded-xl p-2.5">
                                            <span className="text-[#9e9990] block">Owes</span>
                                            <span className="font-mono font-semibold text-[#e08b8b]">
                                                {formatINR(b.toPay)}
                                            </span>
                                        </div>
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    </section>

                    {/* Tabs */}
                    <div className="flex gap-2 p-1 rounded-xl bg-[#1f1f1c] border border-[#262622] w-fit">
                        <button
                            onClick={() => setTab("all")}
                            className={`px-4 py-2 rounded-xl text-sm font-medium transition ${
                                tab === "all"
                                    ? "bg-[#262622] text-[#f2f0ec] border border-[#c96f4a]/40"
                                    : "text-[#9e9990] hover:text-[#f2f0ec]"
                            }`}
                        >
                            Split Expenses ({splitExpenses.length})
                        </button>
                        <button
                            onClick={() => setTab("pending-split")}
                            className={`px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-1.5 transition ${
                                tab === "pending-split"
                                    ? "bg-[#c96f4a]/18 text-[#f2f0ec] border border-[#c96f4a]/40"
                                    : "text-[#9e9990] hover:text-[#f2f0ec]"
                            }`}
                        >
                            <Clock className="w-4 h-4" />
                            Split Later Queue ({pendingSplits.length})
                        </button>
                    </div>

                    {/* Expense Lists */}
                    {tab === "all" ? (
                        <div className="space-y-3">
                            {splitExpenses.length === 0 ? (
                                <div className="glass rounded-xl p-8 text-center text-sm text-[#9e9990]">
                                    No split expenses yet. Click &ldquo;Add Expense&rdquo; or mark a shopping item bought.
                                </div>
                            ) : (
                                splitExpenses.map((exp) => (
                                    <div key={exp.id} className="glass-card rounded-xl p-5">
                                        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                                            <div>
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <h3 className="font-bold text-[#f2f0ec]">{exp.title}</h3>
                                                    <StatusBadge tone="violet">
                                                        {labelize(exp.category)}
                                                    </StatusBadge>
                                                    <StatusBadge tone="cyan">
                                                        {labelize(exp.splitMode)} split
                                                    </StatusBadge>
                                                </div>
                                                <p className="text-xs text-[#9e9990] mt-1">
                                                    Paid by{" "}
                                                    <span className="text-[#e5e1d8] font-medium">
                                                        {exp.paidByName}
                                                    </span>{" "}
                                                    · {formatDate(exp.createdAt)}
                                                    {exp.dueDate ? ` · Due ${formatDate(exp.dueDate)}` : ""}
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-3">
                                                <span className="font-mono text-xl font-bold text-[#f2f0ec] tabular-nums">
                                                    {formatINR(exp.totalAmount)}
                                                </span>
                                                <button
                                                    onClick={() => handleDelete(exp.id)}
                                                    className="p-2 rounded-lg text-[#76716a] hover:text-[#e08b8b] hover:bg-[#c05a5a]/10 transition"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </div>

                                        <div className="flex flex-wrap gap-2 mt-4 pt-3 border-t border-[#252521]">
                                            {exp.shares.map((s) => (
                                                <span
                                                    key={s.userId}
                                                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs border ${
                                                        s.settled
                                                            ? "bg-[#5c9a72]/10 border-[#5c9a72]/30 text-[#8ac29d]"
                                                            : "bg-[#c05a5a]/10 border-[#c05a5a]/30 text-[#e08b8b]"
                                                    }`}
                                                >
                                                    {s.settled && <CheckCircle2 className="w-3 h-3" />}
                                                    {s.userName.split(" ")[0]}:{" "}
                                                    <span className="font-mono font-semibold">
                                                        {formatINR(s.amount)}
                                                    </span>
                                                </span>
                                            ))}
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {pendingSplits.length === 0 ? (
                                <div className="glass rounded-xl p-8 text-center text-sm text-[#9e9990]">
                                    Your Split Later queue is empty!
                                </div>
                            ) : (
                                pendingSplits.map((exp) => (
                                    <div
                                        key={exp.id}
                                        className="glass-card rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-[#c96f4a]/35"
                                    >
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <h3 className="font-bold text-[#f2f0ec]">{exp.title}</h3>
                                                <StatusBadge tone="amber">Pending Split</StatusBadge>
                                            </div>
                                            <p className="text-xs text-[#9e9990] mt-1">
                                                Paid by {exp.paidByName} · {exp.notes || "Saved via Split Later"}
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-3 shrink-0">
                                            <span className="font-mono text-lg font-bold text-[#e09370] tabular-nums">
                                                {formatINR(exp.totalAmount)}
                                            </span>
                                            <button
                                                onClick={() => openConvertModal(exp)}
                                                className="btn-primary px-4 py-2 rounded-xl text-xs"
                                            >
                                                Split Now
                                            </button>
                                            <button
                                                onClick={() => handleDelete(exp.id)}
                                                className="p-2 rounded-lg text-[#76716a] hover:text-[#e08b8b]"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    )}

                    {/* Clean API Contract Callout for Code0 */}
                    <div className="glass rounded-xl p-4 border border-[#2c2c28] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#c9c4bc]">
                        <div className="flex items-start gap-2.5">
                            <Code2 className="w-4 h-4 text-[#c96f4a] shrink-0 mt-0.5" />
                            <span>
                                This Splitwise UI currently runs against{" "}
                                <code className="text-[#e5e1d8] bg-white/5 px-1.5 py-0.5 rounded">
                                    src/services/expenseLocalService.ts
                                </code>{" "}
                                (localStorage) so you can implement the MongoDB/Express Splitwise backend with{" "}
                                <strong className="text-[#f2f0ec]">Code0</strong> and plug it straight in.
                            </span>
                        </div>
                    </div>
                </div>
            )}

            {/* Add / Convert Split Modal */}
            <AnimatedModal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                title={convertingItem ? `Split: ${convertingItem.title}` : "Add Household Expense"}
                subtitle="Choose Split Now (equal or custom) or save to Split Later"
            >
                {household && (
                    <form onSubmit={handleSubmit} className="space-y-4">
                        {!convertingItem && (
                            <>
                                <input
                                    required
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    placeholder="Expense title (e.g. Electricity Bill, Groceries)"
                                    className="input-dark"
                                />
                                <div className="grid grid-cols-2 gap-3">
                                    <input
                                        type="number"
                                        required
                                        min={1}
                                        value={amount}
                                        onChange={(e) => setAmount(e.target.value)}
                                        placeholder="Amount (₹)"
                                        className="input-dark font-mono"
                                    />
                                    <select
                                        value={category}
                                        onChange={(e) =>
                                            setCategory(e.target.value as ExpenseRecord["category"])
                                        }
                                        className="input-dark text-sm"
                                    >
                                        <option value="groceries">Groceries</option>
                                        <option value="utilities">Utilities</option>
                                        <option value="rent">Rent</option>
                                        <option value="essentials">Essentials</option>
                                        <option value="food">Food</option>
                                        <option value="other">Other</option>
                                    </select>
                                </div>
                                <div className="grid grid-cols-2 gap-2.5">
                                    {(["split-now", "split-later"] as const).map((m) => (
                                        <button
                                            key={m}
                                            type="button"
                                            onClick={() => setActionMode(m)}
                                            className={`py-2.5 rounded-xl text-xs font-semibold border transition ${
                                                actionMode === m
                                                    ? "bg-[#c96f4a]/18 border-[#c96f4a]/60 text-[#f2f0ec]"
                                                    : "bg-[#161614] border-[#2c2c28] text-[#9e9990]"
                                            }`}
                                        >
                                            {m === "split-now" ? "Split Now" : "Split Later"}
                                        </button>
                                    ))}
                                </div>
                            </>
                        )}

                        {actionMode === "split-now" && (
                            <div className="glass rounded-xl p-4 space-y-3 border border-[#2c2c28]">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-semibold text-[#c9c4bc]">
                                        Participants
                                    </span>
                                    <div className="flex gap-1 p-0.5 rounded-lg bg-[#22221f]">
                                        {(["equal", "custom"] as const).map((m) => (
                                            <button
                                                key={m}
                                                type="button"
                                                onClick={() => setSplitMode(m)}
                                                className={`px-2.5 py-1 rounded-md text-[11px] font-medium ${
                                                    splitMode === m
                                                        ? "bg-[#c96f4a] text-[#f2f0ec]"
                                                        : "text-[#9e9990]"
                                                }`}
                                            >
                                                {labelize(m)}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                {household.members.map((m) => {
                                    const mid = getUserId(m);
                                    const checked = selectedIds.includes(mid);
                                    return (
                                        <div key={mid} className="flex items-center justify-between gap-2">
                                            <label className="flex items-center gap-2 text-sm text-[#e5e1d8] cursor-pointer">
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
                                                    className="accent-[#c96f4a]"
                                                />
                                                {m.name}
                                            </label>
                                            {splitMode === "custom" && checked ? (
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
                                                    className="input-dark w-24 py-1 text-right font-mono text-xs"
                                                />
                                            ) : checked && Number(amount) > 0 ? (
                                                <span className="font-mono text-xs text-[#c96f4a]">
                                                    {formatINR(
                                                        Number(amount) / Math.max(1, selectedIds.length)
                                                    )}
                                                </span>
                                            ) : null}
                                        </div>
                                    );
                                })}
                                {splitMode === "custom" && Number(amount) > 0 && (
                                    <p
                                        className={`text-xs font-mono text-right pt-2 border-t border-[#262622] ${
                                            Math.abs(customSum - Number(amount)) <= 0.5
                                                ? "text-[#8ac29d]"
                                                : "text-[#e09370]"
                                        }`}
                                    >
                                        Allocated {formatINR(customSum)} / {formatINR(Number(amount))}
                                    </p>
                                )}
                                <div>
                                    <label className="text-[11px] text-[#9e9990] mb-1 block">
                                        Payment Due Date (Optional)
                                    </label>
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
                                className="btn-secondary px-5 py-2.5 rounded-xl text-sm"
                            >
                                Cancel
                            </button>
                            <button type="submit" className="btn-primary px-6 py-2.5 rounded-xl text-sm">
                                {convertingItem ? "Confirm Split" : actionMode === "split-now" ? "Add & Split" : "Save for Later"}
                            </button>
                        </div>
                    </form>
                )}
            </AnimatedModal>
        </PageTransition>
    );
}
