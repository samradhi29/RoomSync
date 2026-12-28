import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import {
    Home,
    Users,
    ShoppingBag,
    Wallet,
    CheckCircle2,
    Bell,
    Plus,
    Loader2,
    ArrowRight
} from "lucide-react";
import { api, getErrorMessage } from "../services/api";
import { getHouseholdBalances, getHouseholdExpenses } from "../services/expenseLocalService";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { formatINR, getInitials } from "../utils/format";
import { AnimatedModal, PageTransition } from "../components/ui/MotionPrimitives";
import type { Household, Reminder, ShoppingItem } from "../types";

export default function HouseholdPage() {
    const { user, isAuthenticated } = useAuth();
    const { toast } = useToast();

    const [households, setHouseholds] = useState<Household[]>([]);
    const [activeId, setActiveId] = useState<string>("");
    const [shopping, setShopping] = useState<ShoppingItem[]>([]);
    const [reminders, setReminders] = useState<Reminder[]>([]);
    const [netBalance, setNetBalance] = useState(0);
    const [pendingSplits, setPendingSplits] = useState(0);
    const [loading, setLoading] = useState(true);
    const [leaving, setLeaving] = useState(false);

    const [createOpen, setCreateOpen] = useState(false);
    const [newName, setNewName] = useState("");
    const [newDesc, setNewDesc] = useState("");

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
            const [shopRes, remRes, exps, balances] = await Promise.all([
                api.get(`/households/${household._id}/shopping`),
                api.get(`/households/${household._id}/reminders`),
                getHouseholdExpenses(household._id, household.members).catch(() => []),
                getHouseholdBalances(household._id).catch(() => [])
            ]);
            setShopping(shopRes.data.data || []);
            setReminders(remRes.data.data || []);
            setPendingSplits(exps.filter((e) => e.status === "pending-split").length);
            const myId = user?.id || user?._id;
            const me = balances.find((b) => b.userId === myId);
            setNetBalance(me?.netBalance || 0);
        } catch {
            // Keep UI smooth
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

    const handleCreateHousehold = async (e: FormEvent) => {
        e.preventDefault();
        try {
            const { data } = await api.post("/households", {
                name: newName,
                description: newDesc
            });
            toast("Household created", "success");
            setCreateOpen(false);
            setNewName("");
            setNewDesc("");
            const created = data.data as Household;
            setHouseholds((prev) => [created, ...prev]);
            setActiveId(created._id);
        } catch (err) {
            toast(getErrorMessage(err, "Could not create household"), "error");
        }
    };

    const handleLeaveHousehold = async () => {
        const activeHousehold = households.find((household) => household._id === activeId);
        if (!activeHousehold || !window.confirm(`Leave ${activeHousehold.name}?`)) return;

        setLeaving(true);
        try {
            await api.delete(`/households/${activeHousehold._id}/leave`);
            const remaining = households.filter(
                (household) => household._id !== activeHousehold._id
            );
            setHouseholds(remaining);
            setActiveId(remaining[0]?._id || "");
            if (remaining[0]) {
                localStorage.setItem("roomsync_active_household", remaining[0]._id);
            } else {
                localStorage.removeItem("roomsync_active_household");
            }
            toast("You left the household", "success");
        } catch (err) {
            toast(getErrorMessage(err, "Could not leave household"), "error");
        } finally {
            setLeaving(false);
        }
    };

    const handleCreateReminder = async (e: FormEvent) => {
        e.preventDefault();
        if (!activeId) return;
        try {
            const { data } = await api.post(`/households/${activeId}/reminders`, remForm);
            setReminders((prev) => [data.data, ...prev]);
            toast("Reminder scheduled!", "success");
            setRemOpen(false);
            setRemForm({
                title: "",
                description: "",
                type: "shopping",
                priority: "medium",
                dueDate: new Date(Date.now() + 1000 * 60 * 60 * 24).toISOString().slice(0, 16)
            });
        } catch (err) {
            toast(getErrorMessage(err, "Could not create reminder"), "error");
        }
    };

    const toggleReminder = async (id: string) => {
        try {
            const { data } = await api.patch(`/reminders/${id}/toggle`);
            setReminders((prev) => prev.map((r) => (r._id === id ? data.data : r)));
        } catch (err) {
            toast(getErrorMessage(err, "Could not update reminder"), "error");
        }
    };

    const removeReminder = async (id: string) => {
        try {
            await api.delete(`/reminders/${id}`);
            setReminders((prev) => prev.filter((r) => r._id !== id));
            toast("Reminder deleted", "info");
        } catch (err) {
            toast(getErrorMessage(err, "Could not delete reminder"), "error");
        }
    };

    if (!isAuthenticated) {
        return (
            <PageTransition className="max-w-md mx-auto px-4 py-20 text-center">
                <div className="glass-strong p-8">
                    <Home className="w-8 h-8 text-[#c96f4a] mx-auto mb-3" />
                    <h2 className="text-xl font-bold text-[#f7f4ee]">Household</h2>
                    <p className="text-sm text-[#c2bbb0] mt-2">Sign in to open your shared flat tools.</p>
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
    const pendingItems = shopping.filter((s) => s.status === "pending").length;
    const activeReminders = reminders.filter((r) => !r.completed).length;

    return (
        <PageTransition className="max-w-5xl mx-auto px-4 sm:px-6 py-10">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8 pb-4 border-b border-[rgba(247,245,240,0.08)]">
                <div>
                    <h1 className="text-2xl font-bold text-[#f7f4ee] heading-rule">
                        {active ? active.name : "Household"}
                    </h1>
                </div>
                <div className="flex items-center gap-2.5 flex-wrap">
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
                    {households.length === 0 ? (
                        <button
                            onClick={() => setCreateOpen(true)}
                            className="btn-secondary px-4 py-2.5 rounded-xl text-sm flex items-center gap-1.5"
                        >
                            <Plus className="w-4 h-4" /> New Group
                        </button>
                    ) : (
                        active && (
                            <button
                                onClick={() => void handleLeaveHousehold()}
                                disabled={leaving}
                                className="btn-secondary px-4 py-2.5 rounded-xl text-sm"
                            >
                                {leaving ? "Leaving..." : "Leave Group"}
                            </button>
                        )
                    )}
                </div>
            </div>

            {!active ? (
                <div className="glass-strong p-12 text-center">
                    <Users className="w-10 h-10 text-[#c96f4a] mx-auto mb-3" />
                    <h2 className="text-lg font-bold text-[#f7f4ee]">No household group yet</h2>
                    <p className="text-sm text-[#c2bbb0] mt-1.5 max-w-sm mx-auto">
                        Accept a roommate request or create a group directly.
                    </p>
                    <div className="flex justify-center gap-3 mt-6 flex-wrap">
                        <Link to="/roommates" className="btn-secondary px-5 py-2.5 text-sm">
                            Find Roommates
                        </Link>
                        {households.length === 0 && (
                            <button
                                onClick={() => setCreateOpen(true)}
                                className="btn-primary px-6 py-2.5 rounded-xl text-sm"
                            >
                                Create Household
                            </button>
                        )}
                    </div>
                </div>
            ) : (
                <div className="space-y-8">
                    {/* Open members row — no heavy box */}
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-center gap-3 flex-wrap">
                            <span className="text-xs font-semibold uppercase tracking-wider text-[#b3ada2]">
                                Members ({active.members.length})
                            </span>
                            {active.members.map((m) => (
                                <div key={m._id || m.id} className="flex items-center gap-2 pr-2">
                                    <span className="w-7 h-7 rounded-full bg-[#c96f4a] text-xs font-bold text-[#11100e] flex items-center justify-center">
                                        {getInitials(m.name)}
                                    </span>
                                    <span className="text-sm font-semibold text-[#f7f4ee]">
                                        {m.name}
                                    </span>
                                </div>
                            ))}
                        </div>
                        {active.room && (
                            <Link
                                to={`/rooms/${active.room._id}`}
                                className="link-underline text-xs font-semibold text-[#c96f4a]"
                            >
                                View property →
                            </Link>
                        )}
                    </div>

                    {/* Clean 2x2 Section Hub */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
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
                                <span className="font-sans text-sm font-normal text-[#c2bbb0] ml-2">
                                    items to buy
                                </span>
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
                            <h2 className="text-base font-bold text-[#f7f4ee]">Split Expenses</h2>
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
                                    {netBalance > 0
                                        ? "you get back"
                                        : netBalance < 0
                                          ? "you owe"
                                          : "settled up"}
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
                                {pendingSplits}
                                <span className="font-sans text-sm font-normal text-[#c2bbb0] ml-2">
                                    pending splits
                                </span>
                            </p>
                        </Link>

                        <Link
                            to={`/household/reminders?id=${active._id}`}
                            className="glass-card p-6 group flex flex-col"
                        >
                            <div className="flex items-center justify-between mb-5">
                                <Bell className="w-5 h-5 text-[#c96f4a]" />
                                <ArrowRight className="w-4 h-4 text-[#b3ada2] group-hover:text-[#c96f4a] group-hover:translate-x-1 transition" />
                            </div>
                            <h2 className="text-base font-bold text-[#f7f4ee]">Reminders</h2>
                            <p className="font-mono text-2xl font-bold text-[#f7f4ee] tabular-nums mt-2">
                                {activeReminders}
                                <span className="font-sans text-sm font-normal text-[#c2bbb0] ml-2">
                                    upcoming
                                </span>
                            </p>
                        </Link>
                    </div>
                </div>
            )}

            <AnimatedModal
                open={createOpen}
                onClose={() => setCreateOpen(false)}
                title="Create Household Group"
                maxWidth="max-w-md"
            >
                <form onSubmit={handleCreateHousehold} className="space-y-4">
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
                    <div>
                        <label className="text-xs mb-1.5 block">Note (optional)</label>
                        <textarea
                            rows={2}
                            value={newDesc}
                            onChange={(e) => setNewDesc(e.target.value)}
                            placeholder="Flat address or short description"
                            className="input-dark resize-none"
                        />
                    </div>
                    <div className="flex justify-end gap-2 pt-1">
                        <button
                            type="button"
                            onClick={() => setCreateOpen(false)}
                            className="btn-secondary px-4 py-2 text-sm"
                        >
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
