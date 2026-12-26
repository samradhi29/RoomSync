import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { Home, Users, ShoppingBag, Wallet, CheckCircle2, Plus, Loader2, ArrowRight } from "lucide-react";
import { api, getErrorMessage } from "../services/api";
import { getHouseholdBalances, getHouseholdSettlements } from "../services/expenseLocalService";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { formatINR, getInitials } from "../utils/format";
import { AnimatedModal, PageTransition } from "../components/ui/MotionPrimitives";
import type { Household, ShoppingItem } from "../types";

export default function HouseholdPage() {
    const { user, isAuthenticated } = useAuth();
    const { toast } = useToast();

    const [households, setHouseholds] = useState<Household[]>([]);
    const [activeId, setActiveId] = useState("");
    const [pendingItems, setPendingItems] = useState(0);
    const [netBalance, setNetBalance] = useState(0);
    const [unpaidPairs, setUnpaidPairs] = useState(0);
    const [loading, setLoading] = useState(true);

    const [createOpen, setCreateOpen] = useState(false);
    const [newName, setNewName] = useState("");

    const loadHouseholds = async () => {
        if (!isAuthenticated) {
            setLoading(false);
            return;
        }
        setLoading(true);
        try {
            const { data } = await api.get("/households");
            const list: Household[] = data.data || [];
            setHouseholds(list);
            const saved = localStorage.getItem("roomsync_active_household");
            const pick = list.find((h) => h._id === saved)?._id || list[0]?._id || "";
            setActiveId(pick);
            if (pick) localStorage.setItem("roomsync_active_household", pick);
        } catch (err) {
            toast(getErrorMessage(err, "Failed to load households"), "error");
        } finally {
            setLoading(false);
        }
    };

    const loadDetails = async (household: Household) => {
        try {
            const [shopRes, settlements, balances] = await Promise.all([
                api.get(`/households/${household._id}/shopping`),
                getHouseholdSettlements(household._id).catch(() => []),
                getHouseholdBalances(household._id).catch(() => [])
            ]);
            const items: ShoppingItem[] = shopRes.data.data || [];
            setPendingItems(items.filter((s) => s.status === "pending").length);
            const pairKeys = new Set(
                settlements
                    .filter((s) => s.status === "pending")
                    .map((s) => `${s.fromUserId}->${s.toUserId}`)
            );
            setUnpaidPairs(pairKeys.size);
            const myId = user?.id || user?._id;
            setNetBalance(balances.find((b) => b.userId === myId)?.netBalance || 0);
        } catch {
            // Keep UI clean
        }
    };

    useEffect(() => {
        void loadHouseholds();
    }, [isAuthenticated]);

    useEffect(() => {
        const active = households.find((h) => h._id === activeId);
        if (active) {
            localStorage.setItem("roomsync_active_household", active._id);
            void loadDetails(active);
        }
    }, [activeId, households]);

    const handleCreate = async (e: FormEvent) => {
        e.preventDefault();
        try {
            const { data } = await api.post("/households", { name: newName });
            toast("Group created", "success");
            setCreateOpen(false);
            setNewName("");
            const created = data.data as Household;
            setHouseholds((prev) => [created, ...prev]);
            setActiveId(created._id);
        } catch (err) {
            toast(getErrorMessage(err, "Could not create group"), "error");
        }
    };

    if (!isAuthenticated) {
        return (
            <PageTransition className="max-w-md mx-auto px-4 py-20 text-center">
                <div className="glass-strong p-8">
                    <Home className="w-7 h-7 text-[#c96f4a] mx-auto mb-3" />
                    <h2 className="text-xl font-bold text-[#f7f4ee]">Household</h2>
                    <p className="text-sm text-[#c2bbb0] mt-2">Sign in to manage your flat.</p>
                    <Link to="/login" className="btn-primary inline-flex mt-6 px-6 py-2.5 text-sm">
                        Sign in
                    </Link>
                </div>
            </PageTransition>
        );
    }

    if (loading) {
        return (
            <div className="py-24 text-center">
                <Loader2 className="w-6 h-6 animate-spin text-[#c96f4a] mx-auto" />
            </div>
        );
    }

    const active = households.find((h) => h._id === activeId);

    return (
        <PageTransition className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
            <div className="flex flex-wrap items-end justify-between gap-4 mb-8 pb-4 border-b border-[rgba(247,245,240,0.08)]">
                <h1 className="text-2xl font-bold text-[#f7f4ee] heading-rule">
                    {active ? active.name : "Household"}
                </h1>
                <div className="flex items-center gap-2.5">
                    {households.length > 1 && (
                        <select
                            value={activeId}
                            onChange={(e) => setActiveId(e.target.value)}
                            className="input-dark text-sm w-auto"
                        >
                            {households.map((h) => (
                                <option key={h._id} value={h._id}>
                                    {h.name}
                                </option>
                            ))}
                        </select>
                    )}
                    <button
                        onClick={() => setCreateOpen(true)}
                        className="btn-secondary px-4 py-2 text-sm inline-flex items-center gap-1.5"
                    >
                        <Plus className="w-4 h-4" /> New Group
                    </button>
                </div>
            </div>

            {!active ? (
                <div className="glass-strong p-12 text-center">
                    <Users className="w-9 h-9 text-[#c96f4a] mx-auto mb-3" />
                    <h2 className="text-lg font-bold text-[#f7f4ee]">No household group yet</h2>
                    <div className="flex justify-center gap-3 mt-6">
                        <Link to="/roommates" className="btn-secondary px-5 py-2.5 text-sm">
                            Find Roommates
                        </Link>
                        <button onClick={() => setCreateOpen(true)} className="btn-primary px-6 py-2.5 text-sm">
                            Create Group
                        </button>
                    </div>
                </div>
            ) : (
                <div className="space-y-8">
                    <div className="flex flex-wrap items-center gap-3">
                        <span className="text-xs font-semibold uppercase tracking-wider text-[#b3ada2] mr-1">
                            Members
                        </span>
                        {active.members.map((m) => (
                            <div key={m._id || m.id} className="flex items-center gap-2 pr-2">
                                <span className="w-7 h-7 rounded-full bg-[#c96f4a] text-xs font-bold text-[#11100e] flex items-center justify-center">
                                    {getInitials(m.name)}
                                </span>
                                <span className="text-sm font-semibold text-[#f7f4ee]">{m.name}</span>
                            </div>
                        ))}
                    </div>

                    {/* Just 3 focused sections: Shopping, Expenses, Settlements */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <Link
                            to={`/household/shopping?id=${active._id}`}
                            className="glass-card p-6 group flex flex-col"
                        >
                            <div className="flex items-center justify-between mb-5">
                                <ShoppingBag className="w-5 h-5 text-[#c96f4a]" />
                                <ArrowRight className="w-4 h-4 text-[#b3ada2] group-hover:text-[#c96f4a] group-hover:translate-x-1 transition" />
                            </div>
                            <h2 className="text-base font-bold text-[#f7f4ee]">Shopping List</h2>
                            <p className="font-mono text-2xl font-bold text-[#f7f4ee] tabular-nums mt-2">
                                {pendingItems}
                                <span className="font-sans text-sm font-normal text-[#c2bbb0] ml-2">to buy</span>
                            </p>
                        </Link>

                        <Link
                            to={`/household/expenses?id=${active._id}`}
                            className="glass-card p-6 group flex flex-col"
                        >
                            <div className="flex items-center justify-between mb-5">
                                <Wallet className="w-5 h-5 text-[#c96f4a]" />
                                <ArrowRight className="w-4 h-4 text-[#b3ada2] group-hover:text-[#c96f4a] group-hover:translate-x-1 transition" />
                            </div>
                            <h2 className="text-base font-bold text-[#f7f4ee]">Expenses</h2>
                            <p
                                className={`font-mono text-2xl font-bold tabular-nums mt-2 ${
                                    netBalance > 0
                                        ? "text-[#98cfa9]"
                                        : netBalance < 0
                                          ? "text-[#eba0a0]"
                                          : "text-[#f7f4ee]"
                                }`}
                            >
                                {netBalance > 0 ? `+${formatINR(netBalance)}` : formatINR(netBalance)}
                                <span className="font-sans text-sm font-normal text-[#c2bbb0] ml-2">
                                    {netBalance > 0 ? "to receive" : netBalance < 0 ? "you owe" : "settled"}
                                </span>
                            </p>
                        </Link>

                        <Link
                            to={`/household/settlements?id=${active._id}`}
                            className="glass-card p-6 group flex flex-col"
                        >
                            <div className="flex items-center justify-between mb-5">
                                <CheckCircle2 className="w-5 h-5 text-[#c96f4a]" />
                                <ArrowRight className="w-4 h-4 text-[#b3ada2] group-hover:text-[#c96f4a] group-hover:translate-x-1 transition" />
                            </div>
                            <h2 className="text-base font-bold text-[#f7f4ee]">Settlements</h2>
                            <p className="font-mono text-2xl font-bold text-[#f7f4ee] tabular-nums mt-2">
                                {unpaidPairs}
                                <span className="font-sans text-sm font-normal text-[#c2bbb0] ml-2">
                                    pending
                                </span>
                            </p>
                        </Link>
                    </div>
                </div>
            )}

            <AnimatedModal open={createOpen} onClose={() => setCreateOpen(false)} title="Create Group" maxWidth="max-w-sm">
                <form onSubmit={handleCreate} className="space-y-4">
                    <div>
                        <label className="text-xs mb-1.5 block">Group name</label>
                        <input
                            required
                            minLength={3}
                            value={newName}
                            onChange={(e) => setNewName(e.target.value)}
                            placeholder="e.g. Indiranagar Flat"
                            className="input-dark"
                        />
                    </div>
                    <div className="flex justify-end gap-2">
                        <button type="button" onClick={() => setCreateOpen(false)} className="btn-secondary px-4 py-2 text-sm">
                            Cancel
                        </button>
                        <button type="submit" className="btn-primary px-5 py-2 text-sm">
                            Create
                        </button>
                    </div>
                </form>
            </AnimatedModal>
        </PageTransition>
    );
}
