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
    Trash2,
    Clock,
    Loader2,
    Sparkles,
    ArrowRight
} from "lucide-react";
import { api, getErrorMessage } from "../services/api";
import {
    computeBalances,
    getHouseholdExpenses
} from "../services/expenseLocalService";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { formatINR, formatRelativeDue, getInitials, labelize } from "../utils/format";
import { AnimatedModal, PageTransition, StatusBadge } from "../components/ui/MotionPrimitives";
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

    const [remOpen, setRemOpen] = useState(false);
    const [remForm, setRemForm] = useState({
        title: "",
        description: "",
        type: "shopping" as Reminder["type"],
        priority: "medium" as Reminder["priority"],
        dueDate: new Date(Date.now() + 1000 * 60 * 60 * 24).toISOString().slice(0, 16)
    });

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
            const [shopRes, remRes, exps] = await Promise.all([
                api.get(`/households/${household._id}/shopping`),
                api.get(`/households/${household._id}/reminders`),
                getHouseholdExpenses(household._id, household.members)
            ]);
            setShopping(shopRes.data.data || []);
            setReminders(remRes.data.data || []);
            setPendingSplits(exps.filter((e) => e.status === "pending-split").length);
            const balances = computeBalances(exps, household.members);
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
            toast("Household created!", "success");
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
            <PageTransition className="max-w-lg mx-auto px-4 py-20 text-center">
                <div className="glass-strong rounded-xl p-10 border border-[#2c2c28]">
                    <Home className="w-10 h-10 text-[#c96f4a] mx-auto mb-3" />
                    <h2 className="text-2xl font-bold text-[#f2f0ec]">Your Household Hub</h2>
                    <p className="text-sm text-[#9e9990] mt-2">
                        Sign in to manage your shared shopping list, Splitwise expenses, settlements & reminders.
                    </p>
                    <Link to="/login" className="btn-primary inline-flex mt-6 px-6 py-3 rounded-xl text-sm">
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
        <PageTransition className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
                <div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#c96f4a] mb-2">
                        <Sparkles className="w-3.5 h-3.5" />
                        Shared Living Workspace
                    </div>
                    <h1 className="text-2xl font-semibold text-[#f2f0ec]">
                        {active ? active.name : "Household Hub"}
                    </h1>
                    <p className="text-[#9e9990] mt-1 text-sm">
                        {active?.description || "Organize shopping, expenses, settlements & reminders with your flatmates."}
                    </p>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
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
                <div className="glass-strong rounded-xl p-12 text-center border border-[#2c2c28]">
                    <Users className="w-12 h-12 text-[#c96f4a] mx-auto mb-3" />
                    <h2 className="text-xl font-bold text-[#f2f0ec]">No household group yet</h2>
                    <p className="text-sm text-[#9e9990] mt-2 max-w-md mx-auto">
                        Accept a roommate request to create a group automatically, or start one right now for your current flat!
                    </p>
                    <div className="flex justify-center gap-3 mt-6 flex-wrap">
                        <Link to="/roommates" className="btn-secondary px-5 py-2.5 rounded-xl text-sm">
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
                    {/* Members strip */}
                    <div className="glass-strong rounded-xl p-5 border border-[#2c2c28] flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-center gap-3 flex-wrap">
                            <span className="text-xs font-semibold uppercase tracking-wider text-[#9e9990] mr-1">
                                Members ({active.members.length})
                            </span>
                            {active.members.map((m) => (
                                <div
                                    key={m._id || m.id}
                                    className="flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-full bg-[#1f1f1c] border border-[#2c2c28]"
                                >
                                    <div className="w-6 h-6 rounded-full bg-[#c96f4a] text-[10px] font-bold text-[#f2f0ec] flex items-center justify-center">
                                        {getInitials(m.name)}
                                    </div>
                                    <span className="text-xs font-medium text-[#e5e1d8]">{m.name}</span>
                                </div>
                            ))}
                        </div>
                        {active.room && (
                            <Link
                                to={`/rooms/${active.room._id}`}
                                className="text-xs text-[#c96f4a] hover:text-[#f2f0ec] transition"
                            >
                                View linked property →
                            </Link>
                        )}
                    </div>

                    {/* Quick Module Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                        <Link
                            to={`/household/shopping?id=${active._id}`}
                            className="glass-card rounded-xl p-6 group flex flex-col"
                        >
                            <div className="w-11 h-11 rounded-xl bg-[#242420] border border-[#2c2c28] flex items-center justify-center text-[#c96f4a] mb-4">
                                <ShoppingBag className="w-5 h-5" />
                            </div>
                            <p className="text-xs text-[#9e9990]">Shared Shopping List</p>
                            <p className="font-mono text-2xl font-bold text-[#f2f0ec] tabular-nums mt-0.5">
                                {pendingItems} <span className="font-sans text-xs font-normal text-[#9e9990]">pending</span>
                            </p>
                            <span className="mt-auto pt-4 inline-flex items-center gap-1 text-xs font-medium text-[#c96f4a] group-hover:translate-x-1 transition-transform">
                                Open list <ArrowRight className="w-3.5 h-3.5" />
                            </span>
                        </Link>

                        <Link
                            to={`/household/expenses?id=${active._id}`}
                            className="glass-card rounded-xl p-6 group flex flex-col"
                        >
                            <div className="w-11 h-11 rounded-xl bg-[#c96f4a]/12 border border-[#c96f4a]/35 flex items-center justify-center text-[#c96f4a] mb-4">
                                <Wallet className="w-5 h-5" />
                            </div>
                            <p className="text-xs text-[#9e9990]">Your Net Balance</p>
                            <p
                                className={`font-mono text-2xl font-bold tabular-nums mt-0.5 ${
                                    netBalance >= 0 ? "text-[#8ac29d]" : "text-[#e08b8b]"
                                }`}
                            >
                                {netBalance >= 0 ? `+${formatINR(netBalance)}` : formatINR(netBalance)}
                            </p>
                            <span className="mt-auto pt-4 inline-flex items-center gap-1 text-xs font-medium text-[#c96f4a] group-hover:translate-x-1 transition-transform">
                                Splitwise Dashboard <ArrowRight className="w-3.5 h-3.5" />
                            </span>
                        </Link>

                        <Link
                            to={`/household/settlements?id=${active._id}`}
                            className="glass-card rounded-xl p-6 group flex flex-col"
                        >
                            <div className="w-11 h-11 rounded-xl bg-[#5c9a72]/14 border border-[#5c9a72]/35 flex items-center justify-center text-[#8ac29d] mb-4">
                                <CheckCircle2 className="w-5 h-5" />
                            </div>
                            <p className="text-xs text-[#9e9990]">Pending Splits Queue</p>
                            <p className="font-mono text-2xl font-bold text-[#e09370] tabular-nums mt-0.5">
                                {pendingSplits}{" "}
                                <span className="font-sans text-xs font-normal text-[#9e9990]">to split</span>
                            </p>
                            <span className="mt-auto pt-4 inline-flex items-center gap-1 text-xs font-medium text-[#8ac29d] group-hover:translate-x-1 transition-transform">
                                Settlements Ledger <ArrowRight className="w-3.5 h-3.5" />
                            </span>
                        </Link>

                        <div className="glass-card rounded-xl p-6 flex flex-col">
                            <div className="w-11 h-11 rounded-xl bg-[#c96f4a]/12 border border-[#c96f4a]/35 flex items-center justify-center text-[#e09370] mb-4">
                                <Bell className="w-5 h-5" />
                            </div>
                            <p className="text-xs text-[#9e9990]">Active Reminders</p>
                            <p className="font-mono text-2xl font-bold text-[#f2f0ec] tabular-nums mt-0.5">
                                {activeReminders}{" "}
                                <span className="font-sans text-xs font-normal text-[#9e9990]">upcoming</span>
                            </p>
                            <button
                                onClick={() => setRemOpen(true)}
                                className="mt-auto pt-4 inline-flex items-center gap-1 text-xs font-medium text-[#e09370] hover:text-[#f2f0ec] transition"
                            >
                                + Add Reminder
                            </button>
                        </div>
                    </div>

                    {/* Reminders System */}
                    <div className="glass-strong rounded-xl p-6 border border-[#2c2c28]">
                        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                            <div>
                                <h2 className="text-xl font-bold text-[#f2f0ec] flex items-center gap-2">
                                    <Bell className="w-5 h-5 text-[#c96f4a]" />
                                    Reminder System
                                </h2>
                                <p className="text-xs text-[#9e9990] mt-0.5">
                                    Track unpurchased items, unpaid expenses, chores & payment deadlines.
                                </p>
                            </div>
                            <button
                                onClick={() => setRemOpen(true)}
                                className="btn-primary px-4 py-2.5 rounded-xl text-xs flex items-center gap-1.5"
                            >
                                <Plus className="w-4 h-4" /> Add Reminder
                            </button>
                        </div>

                        {reminders.length === 0 ? (
                            <div className="glass rounded-xl p-8 text-center text-sm text-[#9e9990]">
                                No reminders yet — schedule bill deadlines or grocery reminders for the whole group!
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {reminders.map((rem) => {
                                    const due = formatRelativeDue(rem.dueDate);
                                    return (
                                        <div
                                            key={rem._id}
                                            className={`glass rounded-xl p-4 flex items-center justify-between gap-4 transition ${
                                                rem.completed ? "opacity-50" : ""
                                            }`}
                                        >
                                            <div className="flex items-start gap-3 min-w-0">
                                                <button
                                                    onClick={() => toggleReminder(rem._id)}
                                                    className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition ${
                                                        rem.completed
                                                            ? "bg-[#5c9a72] border-[#5c9a72] text-[#f2f0ec]"
                                                            : "border-white/25 hover:border-[#c96f4a]"
                                                    }`}
                                                >
                                                    {rem.completed && <CheckCircle2 className="w-3.5 h-3.5" />}
                                                </button>
                                                <div className="min-w-0">
                                                    <div className="flex items-center gap-2 flex-wrap">
                                                        <span
                                                            className={`font-semibold text-sm ${
                                                                rem.completed
                                                                    ? "line-through text-[#9e9990]"
                                                                    : "text-[#f2f0ec]"
                                                            }`}
                                                        >
                                                            {rem.title}
                                                        </span>
                                                        <StatusBadge
                                                            tone={
                                                                rem.type === "payment"
                                                                    ? "rose"
                                                                    : rem.type === "shopping"
                                                                      ? "cyan"
                                                                      : "violet"
                                                            }
                                                        >
                                                            {labelize(rem.type)}
                                                        </StatusBadge>
                                                        <StatusBadge
                                                            tone={
                                                                rem.priority === "high"
                                                                    ? "amber"
                                                                    : "slate"
                                                            }
                                                        >
                                                            {labelize(rem.priority)}
                                                        </StatusBadge>
                                                    </div>
                                                    {rem.description && (
                                                        <p className="text-xs text-[#9e9990] mt-1">
                                                            {rem.description}
                                                        </p>
                                                    )}
                                                    <p
                                                        className={`text-xs mt-1 flex items-center gap-1 ${
                                                            rem.completed
                                                                ? "text-[#76716a]"
                                                                : due.overdue
                                                                  ? "text-[#e08b8b]"
                                                                  : due.urgent
                                                                    ? "text-[#e09370]"
                                                                    : "text-[#9e9990]"
                                                        }`}
                                                    >
                                                        <Clock className="w-3 h-3" />
                                                        {rem.completed ? "Completed" : due.label}
                                                    </p>
                                                </div>
                                            </div>
                                            <button
                                                onClick={() => removeReminder(rem._id)}
                                                className="p-2 rounded-lg text-[#76716a] hover:text-[#e08b8b] hover:bg-[#c05a5a]/10 transition shrink-0"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Create Household Modal */}
            <AnimatedModal
                open={createOpen}
                onClose={() => setCreateOpen(false)}
                title="Create Household Group"
                subtitle="Start managing shopping lists, bills & reminders together"
            >
                <form onSubmit={handleCreateHousehold} className="space-y-4">
                    <input
                        required
                        minLength={3}
                        value={newName}
                        onChange={(e) => setNewName(e.target.value)}
                        placeholder="Group name (e.g. Indiranagar Crew)"
                        className="input-dark"
                    />
                    <textarea
                        rows={3}
                        value={newDesc}
                        onChange={(e) => setNewDesc(e.target.value)}
                        placeholder="Optional description or flat address..."
                        className="input-dark resize-none"
                    />
                    <div className="flex justify-end gap-2">
                        <button
                            type="button"
                            onClick={() => setCreateOpen(false)}
                            className="btn-secondary px-5 py-2.5 rounded-xl text-sm"
                        >
                            Cancel
                        </button>
                        <button type="submit" className="btn-primary px-6 py-2.5 rounded-xl text-sm">
                            Create Group
                        </button>
                    </div>
                </form>
            </AnimatedModal>

            {/* Add Reminder Modal */}
            <AnimatedModal
                open={remOpen}
                onClose={() => setRemOpen(false)}
                title="Create Group Reminder"
                subtitle="Notify everyone about pending items or payment deadlines"
            >
                <form onSubmit={handleCreateReminder} className="space-y-4">
                    <input
                        required
                        value={remForm.title}
                        onChange={(e) => setRemForm((p) => ({ ...p, title: e.target.value }))}
                        placeholder="e.g. Pay electricity bill / Buy dish soap"
                        className="input-dark"
                    />
                    <textarea
                        rows={2}
                        value={remForm.description}
                        onChange={(e) => setRemForm((p) => ({ ...p, description: e.target.value }))}
                        placeholder="Additional note (optional)"
                        className="input-dark resize-none"
                    />
                    <div className="grid grid-cols-2 gap-3">
                        <select
                            value={remForm.type}
                            onChange={(e) =>
                                setRemForm((p) => ({ ...p, type: e.target.value as Reminder["type"] }))
                            }
                            className="input-dark text-sm"
                        >
                            <option value="shopping">Shopping</option>
                            <option value="payment">Payment</option>
                            <option value="chore">Chore</option>
                            <option value="general">General</option>
                        </select>
                        <select
                            value={remForm.priority}
                            onChange={(e) =>
                                setRemForm((p) => ({
                                    ...p,
                                    priority: e.target.value as Reminder["priority"]
                                }))
                            }
                            className="input-dark text-sm"
                        >
                            <option value="low">Low Priority</option>
                            <option value="medium">Medium Priority</option>
                            <option value="high">High Priority</option>
                        </select>
                    </div>
                    <div>
                        <label className="text-xs text-[#9e9990] mb-1 block">Due Date & Time</label>
                        <input
                            type="datetime-local"
                            required
                            value={remForm.dueDate}
                            onChange={(e) => setRemForm((p) => ({ ...p, dueDate: e.target.value }))}
                            className="input-dark text-sm"
                        />
                    </div>
                    <div className="flex justify-end gap-2 pt-2">
                        <button
                            type="button"
                            onClick={() => setRemOpen(false)}
                            className="btn-secondary px-5 py-2.5 rounded-xl text-sm"
                        >
                            Cancel
                        </button>
                        <button type="submit" className="btn-primary px-6 py-2.5 rounded-xl text-sm">
                            Save Reminder
                        </button>
                    </div>
                </form>
            </AnimatedModal>
        </PageTransition>
    );
}
