import { useEffect, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
    ShoppingBag,
    Plus,
    CheckCircle2,
    RotateCcw,
    Trash2,
    ArrowLeft,
    Wallet,
    Clock,
    Loader2
} from "lucide-react";
import { api, getErrorMessage } from "../services/api";
import { createExpense } from "../services/expenseLocalService";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { formatINR, labelize } from "../utils/format";
import { AnimatedModal, PageTransition, StatusBadge } from "../components/ui/MotionPrimitives";
import type { ExpenseSplitShare, Household, ShoppingItem, User } from "../types";

export default function ShoppingPage() {
    const [params] = useSearchParams();
    const { user } = useAuth();
    const { toast } = useToast();

    const [household, setHousehold] = useState<Household | null>(null);
    const [items, setItems] = useState<ShoppingItem[]>([]);
    const [loading, setLoading] = useState(true);

    // Quick add one item at a time
    const [name, setName] = useState("");
    const [quantity, setQuantity] = useState("1");
    const [category, setCategory] = useState<ShoppingItem["category"]>("groceries");
    const [estimatedCost, setEstimatedCost] = useState("");
    const [adding, setAdding] = useState(false);

    // Mark Bought + Split Now / Split Later modal
    const [buyTarget, setBuyTarget] = useState<ShoppingItem | null>(null);
    const [actualCost, setActualCost] = useState("");
    const [splitChoice, setSplitChoice] = useState<"split-now" | "split-later" | "none">("split-now");
    const [splitMode, setSplitMode] = useState<"equal" | "custom">("equal");
    const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
    const [customAmounts, setCustomAmounts] = useState<Record<string, string>>({});
    const [savingBuy, setSavingBuy] = useState(false);

    const getUserId = (u: User) => u.id || u._id || u.email;

    const load = async () => {
        setLoading(true);
        try {
            const hhRes = await api.get("/households");
            const list: Household[] = hhRes.data.data || [];
            const id = params.get("id") || localStorage.getItem("roomsync_active_household") || list[0]?._id;
            const picked = list.find((h) => h._id === id) || list[0] || null;
            setHousehold(picked);
            if (picked) {
                setSelectedMemberIds(picked.members.map(getUserId));
                const shopRes = await api.get(`/households/${picked._id}/shopping`);
                setItems(shopRes.data.data || []);
            }
        } catch (err) {
            toast(getErrorMessage(err, "Failed to load shopping list"), "error");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        void load();
    }, []);

    const handleAdd = async (e: FormEvent) => {
        e.preventDefault();
        if (!household || !name.trim()) return;
        setAdding(true);
        try {
            const { data } = await api.post(`/households/${household._id}/shopping`, {
                name: name.trim(),
                quantity: quantity.trim() || "1",
                category,
                estimatedCost: estimatedCost ? Number(estimatedCost) : 0
            });
            setItems((prev) => [data.data, ...prev]);
            setName("");
            setQuantity("1");
            setEstimatedCost("");
            toast("Item added to shared list!", "success");
        } catch (err) {
            toast(getErrorMessage(err, "Could not add item"), "error");
        } finally {
            setAdding(false);
        }
    };

    const openBuyModal = (item: ShoppingItem) => {
        setBuyTarget(item);
        setActualCost(item.estimatedCost ? String(item.estimatedCost) : "");
        setSplitChoice("split-now");
        setSplitMode("equal");
        if (household) {
            const ids = household.members.map(getUserId);
            setSelectedMemberIds(ids);
            const initCustom: Record<string, string> = {};
            const per = item.estimatedCost ? (item.estimatedCost / Math.max(1, ids.length)).toFixed(2) : "0";
            ids.forEach((id) => (initCustom[id] = per));
            setCustomAmounts(initCustom);
        }
    };

    const confirmBought = async () => {
        if (!buyTarget || !household || !user) return;
        const cost = Number(actualCost) || 0;
        const myId = getUserId(user);

        if (splitChoice !== "none" && cost <= 0) {
            toast("Enter a valid purchase amount to save an expense", "error");
            return;
        }
        if (splitChoice === "split-now" && selectedMemberIds.length === 0) {
            toast("Select at least one roommate to split with", "error");
            return;
        }

        let shares: ExpenseSplitShare[] = [];
        if (splitChoice === "split-now") {
            const selectedUsers = household.members.filter((m) =>
                selectedMemberIds.includes(getUserId(m))
            );
            if (splitMode === "equal") {
                const per = Math.floor((cost / selectedUsers.length) * 100) / 100;
                shares = selectedUsers.map((m, idx) => ({
                    userId: getUserId(m),
                    userName: m.name,
                    amount:
                        idx === selectedUsers.length - 1
                            ? Number((cost - per * (selectedUsers.length - 1)).toFixed(2))
                            : per,
                    settled: getUserId(m) === myId
                }));
            } else {
                const sum = selectedUsers.reduce(
                    (acc, m) => acc + (Number(customAmounts[getUserId(m)]) || 0),
                    0
                );
                if (Math.abs(sum - cost) > 0.5) {
                    toast(`Custom amounts (${formatINR(sum)}) must equal total (${formatINR(cost)})`, "error");
                    return;
                }
                shares = selectedUsers.map((m) => ({
                    userId: getUserId(m),
                    userName: m.name,
                    amount: Number(customAmounts[getUserId(m)]) || 0,
                    settled: getUserId(m) === myId
                }));
            }
        }

        setSavingBuy(true);
        let shoppingMarkedBought = false;
        try {
            const { data } = await api.patch(`/shopping/${buyTarget._id}/buy`, {
                actualCost: cost,
                splitStatus: splitChoice
            });
            setItems((prev) => prev.map((it) => (it._id === buyTarget._id ? data.data : it)));
            shoppingMarkedBought = true;

            if (splitChoice === "split-now" || splitChoice === "split-later") {
                await createExpense({
                    householdId: household._id,
                    title: buyTarget.name,
                    category:
                        buyTarget.category === "cleaning"
                            ? "essentials"
                            : (buyTarget.category as "groceries" | "essentials" | "utilities" | "other"),
                    totalAmount: cost,
                    paidById: myId,
                    paidByName: user.name,
                    splitMode,
                    status: splitChoice === "split-now" ? "split" : "pending-split",
                    shares,
                    sourceShoppingItemId: buyTarget._id,
                    notes:
                        splitChoice === "split-later"
                            ? "Saved from Shopping List via Split Later"
                            : "Added from Shopping List via Split Now"
                });
            }

            toast(
                splitChoice === "split-now"
                    ? "Marked bought & split with group!"
                    : splitChoice === "split-later"
                      ? "Marked bought & saved to your Split Later queue!"
                      : "Marked as bought!",
                "success"
            );
            setBuyTarget(null);
        } catch (err) {
            let message = getErrorMessage(err, "Failed to mark item as bought");
            if (shoppingMarkedBought && splitChoice !== "none") {
                try {
                    const { data } = await api.patch(`/shopping/${buyTarget._id}/unbuy`);
                    setItems((prev) =>
                        prev.map((item) => (item._id === buyTarget._id ? data.data : item))
                    );
                } catch (rollbackError) {
                    message += `; could not revert the shopping item: ${getErrorMessage(rollbackError)}`;
                }
            }
            toast(message, "error");
        } finally {
            setSavingBuy(false);
        }
    };

    const unbuy = async (id: string) => {
        try {
            const { data } = await api.patch(`/shopping/${id}/unbuy`);
            setItems((prev) => prev.map((it) => (it._id === id ? data.data : it)));
            toast("Moved back to pending list", "info");
        } catch (err) {
            toast(getErrorMessage(err, "Failed to update item"), "error");
        }
    };

    const remove = async (id: string) => {
        try {
            await api.delete(`/shopping/${id}`);
            setItems((prev) => prev.filter((it) => it._id !== id));
        } catch (err) {
            toast(getErrorMessage(err, "Failed to delete item"), "error");
        }
    };

    const pending = items.filter((i) => i.status === "pending");
    const bought = items.filter((i) => i.status === "bought");

    return (
        <PageTransition className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
            <Link
                to="/household"
                className="inline-flex items-center gap-2 text-sm text-[#c8c2b7] hover:text-[#f7f5f0] mb-6 transition"
            >
                <ArrowLeft className="w-4 h-4" /> Back to Household Hub
            </Link>

            <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
                <div>
                    <h1 className="text-2xl font-bold text-[#f7f5f0] flex items-center gap-2.5">
                        <ShoppingBag className="w-6 h-6 text-[#c96f4a]" />
                        Shopping List
                    </h1>
                </div>
                {household && (
                    <Link
                        to={`/household/expenses?id=${household._id}`}
                        className="btn-secondary px-4 py-2.5 rounded-xl text-xs flex items-center gap-1.5"
                    >
                        <Wallet className="w-4 h-4 text-[#c96f4a]" /> Open Splitwise Dashboard
                    </Link>
                )}
            </div>

            {loading ? (
                <div className="py-16 text-center">
                    <Loader2 className="w-6 h-6 animate-spin text-[#c96f4a] mx-auto" />
                </div>
            ) : !household ? (
                <div className="glass-strong rounded-xl p-10 text-center text-[#c8c2b7]">
                    Join or create a household first to use the shared shopping list.
                </div>
            ) : (
                <div className="space-y-8">
                    {/* Quick Add Bar */}
                    <form
                        onSubmit={handleAdd}
                        className="glass-strong rounded-2xl p-5 border border-[#33322c] grid grid-cols-1 sm:grid-cols-12 gap-3"
                    >
                        <input
                            required
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Remember something? Add an item (e.g. Milk, Trash bags)..."
                            className="input-dark sm:col-span-5"
                        />
                        <input
                            value={quantity}
                            onChange={(e) => setQuantity(e.target.value)}
                            placeholder="Qty"
                            className="input-dark sm:col-span-2"
                        />
                        <select
                            value={category}
                            onChange={(e) => setCategory(e.target.value as ShoppingItem["category"])}
                            className="input-dark sm:col-span-2 text-sm"
                        >
                            <option value="groceries">Groceries</option>
                            <option value="essentials">Essentials</option>
                            <option value="cleaning">Cleaning</option>
                            <option value="utilities">Utilities</option>
                            <option value="other">Other</option>
                        </select>
                        <input
                            type="number"
                            min={0}
                            value={estimatedCost}
                            onChange={(e) => setEstimatedCost(e.target.value)}
                            placeholder="Est ₹"
                            className="input-dark sm:col-span-1"
                        />
                        <button
                            type="submit"
                            disabled={adding}
                            className="btn-primary sm:col-span-2 py-2.5 rounded-xl text-sm flex items-center justify-center gap-1.5"
                        >
                            {adding ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                            Add
                        </button>
                    </form>

                    {/* Pending Items */}
                    <section>
                        <h2 className="text-sm font-semibold uppercase tracking-wider text-[#e09370] mb-3">
                            To Buy ({pending.length})
                        </h2>
                        {pending.length === 0 ? (
                            <div className="glass rounded-xl p-8 text-center text-sm text-[#c8c2b7]">
                                Nothing pending! Your kitchen is fully stocked.
                            </div>
                        ) : (
                            <div className="space-y-2.5">
                                <AnimatePresence>
                                    {pending.map((item) => (
                                        <motion.div
                                            key={item._id}
                                            layout
                                            initial={{ opacity: 0, y: 12 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, x: -20 }}
                                            className="glass-card rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                                        >
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <span className="font-semibold text-[#f7f5f0]">{item.name}</span>
                                                    <StatusBadge tone="cyan">{item.quantity}</StatusBadge>
                                                    <StatusBadge tone="slate">{labelize(item.category)}</StatusBadge>
                                                </div>
                                                <p className="text-xs text-[#c8c2b7] mt-1">
                                                    Added by <span className="text-[#e5e1d8]">{item.addedBy?.name}</span>
                                                    {item.estimatedCost ? ` · Est. ${formatINR(item.estimatedCost)}` : ""}
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-2 shrink-0">
                                                <button
                                                    onClick={() => openBuyModal(item)}
                                                    className="px-4 py-2 rounded-xl bg-[#5c9a72]/16 border border-[#5c9a72]/45 text-[#8ac29d] hover:bg-[#5c9a72]/30 text-xs font-semibold flex items-center gap-1.5 transition"
                                                >
                                                    <CheckCircle2 className="w-4 h-4" /> Mark Bought
                                                </button>
                                                <button
                                                    onClick={() => remove(item._id)}
                                                    className="p-2 rounded-xl text-[#9c968b] hover:text-[#e08b8b] hover:bg-[#c05a5a]/10 transition"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </motion.div>
                                    ))}
                                </AnimatePresence>
                            </div>
                        )}
                    </section>

                    {/* Bought Items */}
                    <section>
                        <h2 className="text-sm font-semibold uppercase tracking-wider text-[#8ac29d] mb-3">
                            Already Purchased ({bought.length})
                        </h2>
                        {bought.length === 0 ? (
                            <div className="glass rounded-2xl p-6 text-sm text-[#c8c2b7]">
                                Items marked as bought appear here so no one buys them twice.
                            </div>
                        ) : (
                            <div className="space-y-2.5">
                                {bought.map((item) => (
                                    <div
                                        key={item._id}
                                        className="glass rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-[#5c9a72]/25"
                                    >
                                        <div>
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <CheckCircle2 className="w-4 h-4 text-[#8ac29d] shrink-0" />
                                                <span className="font-medium text-[#c9c4bc] line-through">
                                                    {item.name}
                                                </span>
                                                {item.actualCost ? (
                                                    <span className="font-mono text-xs text-[#8ac29d] font-semibold">
                                                        {formatINR(item.actualCost)}
                                                    </span>
                                                ) : null}
                                                {item.splitStatus === "split-now" && (
                                                    <StatusBadge tone="violet">Split Now</StatusBadge>
                                                )}
                                                {item.splitStatus === "split-later" && (
                                                    <StatusBadge tone="amber">In Split Later Queue</StatusBadge>
                                                )}
                                            </div>
                                            <p className="text-xs text-[#c8c2b7] mt-1">
                                                Bought by <span className="text-[#8ac29d]">{item.boughtBy?.name || "Member"}</span>
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-2 shrink-0">
                                            <button
                                                onClick={() => unbuy(item._id)}
                                                className="btn-secondary px-3 py-1.5 rounded-xl text-xs flex items-center gap-1"
                                            >
                                                <RotateCcw className="w-3.5 h-3.5" /> Undo
                                            </button>
                                            <button
                                                onClick={() => remove(item._id)}
                                                className="p-2 rounded-xl text-[#9c968b] hover:text-[#e08b8b] transition"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>
                </div>
            )}

            {/* Mark Bought + Split Now / Split Later Modal */}
            <AnimatedModal
                open={!!buyTarget}
                onClose={() => setBuyTarget(null)}
                title={buyTarget ? `Purchased: ${buyTarget.name}` : "Mark Bought"}
                subtitle="Enter amount paid & choose Split Now or Split Later"
                maxWidth="max-w-lg"
            >
                {buyTarget && household && (
                    <div className="space-y-4">
                        <div>
                            <label className="text-xs text-[#c9c4bc] mb-1.5 block">
                                Total Amount Paid (₹)
                            </label>
                            <input
                                type="number"
                                min={0}
                                value={actualCost}
                                onChange={(e) => setActualCost(e.target.value)}
                                placeholder="e.g. 680"
                                className="input-dark font-mono text-lg"
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                            <button
                                type="button"
                                onClick={() => setSplitChoice("split-now")}
                                className={`p-3.5 rounded-xl border text-left transition ${
                                    splitChoice === "split-now"
                                        ? "bg-[#c96f4a]/15 border-[#c96f4a]/60"
                                        : "bg-[#161614] border-[#33322c]"
                                }`}
                            >
                                <div className="flex items-center gap-2 text-sm font-semibold text-[#f7f5f0]">
                                    <Wallet className="w-4 h-4 text-[#c96f4a]" /> Split Now
                                </div>
                                <p className="text-xs text-[#c8c2b7] mt-1">
                                    Divide equal or custom right away
                                </p>
                            </button>
                            <button
                                type="button"
                                onClick={() => setSplitChoice("split-later")}
                                className={`p-3.5 rounded-xl border text-left transition ${
                                    splitChoice === "split-later"
                                        ? "bg-[#c96f4a]/15 border-[#c96f4a]/60"
                                        : "bg-[#161614] border-[#33322c]"
                                }`}
                            >
                                <div className="flex items-center gap-2 text-sm font-semibold text-[#f7f5f0]">
                                    <Clock className="w-4 h-4 text-[#c96f4a]" /> Split Later
                                </div>
                                <p className="text-xs text-[#c8c2b7] mt-1">
                                    Save to your pending split queue
                                </p>
                            </button>
                        </div>

                        {splitChoice === "split-now" && (
                            <div className="glass rounded-xl p-4 space-y-3 border border-[#33322c]">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-semibold text-[#c9c4bc]">
                                        Split Between
                                    </span>
                                    <div className="flex gap-1 p-0.5 rounded-lg bg-[#22221f]">
                                        {(["equal", "custom"] as const).map((m) => (
                                            <button
                                                key={m}
                                                type="button"
                                                onClick={() => setSplitMode(m)}
                                                className={`px-2.5 py-1 rounded-md text-xs font-semibold ${
                                                    splitMode === m
                                                        ? "bg-[#c96f4a] text-[#f7f5f0]"
                                                        : "text-[#c8c2b7]"
                                                }`}
                                            >
                                                {labelize(m)}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    {household.members.map((m) => {
                                        const mid = getUserId(m);
                                        const checked = selectedMemberIds.includes(mid);
                                        return (
                                            <div key={mid} className="flex items-center justify-between gap-3">
                                                <label className="flex items-center gap-2 text-sm text-[#e5e1d8] cursor-pointer">
                                                    <input
                                                        type="checkbox"
                                                        checked={checked}
                                                        onChange={(e) =>
                                                            setSelectedMemberIds((prev) =>
                                                                e.target.checked
                                                                    ? [...prev, mid]
                                                                    : prev.filter((x) => x !== mid)
                                                            )
                                                        }
                                                        className="accent-[#c96f4a]"
                                                    />
                                                    {m.name}
                                                </label>
                                                {splitMode === "custom" && checked && (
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
                                                        placeholder="₹"
                                                        className="input-dark w-24 py-1 text-right font-mono text-xs"
                                                    />
                                                )}
                                                {splitMode === "equal" && checked && Number(actualCost) > 0 && (
                                                    <span className="font-mono text-xs text-[#c96f4a] tabular-nums">
                                                        {formatINR(
                                                            Number(actualCost) /
                                                                Math.max(1, selectedMemberIds.length)
                                                        )}
                                                    </span>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        <p className="text-xs text-[#c8c2b7]">
                            Shared expenses are saved to the household expense ledger.
                        </p>

                        <div className="flex justify-end gap-2 pt-2">
                            <button
                                type="button"
                                onClick={() => setBuyTarget(null)}
                                className="btn-secondary px-5 py-2.5 rounded-xl text-sm"
                            >
                                Cancel
                            </button>
                            <button
                                type="button"
                                onClick={confirmBought}
                                disabled={savingBuy}
                                className="btn-primary px-6 py-2.5 rounded-xl text-sm flex items-center gap-2"
                            >
                                {savingBuy && <Loader2 className="w-4 h-4 animate-spin" />}
                                Confirm Purchase
                            </button>
                        </div>
                    </div>
                )}
            </AnimatedModal>
        </PageTransition>
    );
}
