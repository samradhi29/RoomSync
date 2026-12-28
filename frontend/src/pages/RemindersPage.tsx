import { useEffect, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, Plus, Trash2, CheckCircle2, Clock, Loader2 } from "lucide-react";
import { api, getErrorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { formatRelativeDue, labelize } from "../utils/format";
import { AnimatedModal, PageTransition, StatusBadge } from "../components/ui/MotionPrimitives";
import type { Household, Reminder } from "../types";

export default function RemindersPage() {
    const [params] = useSearchParams();
    const { isAuthenticated } = useAuth();
    const { toast } = useToast();

    const [household, setHousehold] = useState<Household | null>(null);
    const [reminders, setReminders] = useState<Reminder[]>([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState<"upcoming" | "completed" | "all">("upcoming");

    const [addOpen, setAddOpen] = useState(false);
    const [form, setForm] = useState({
        title: "",
        description: "",
        type: "payment" as Reminder["type"],
        priority: "medium" as Reminder["priority"],
        dueDate: new Date(Date.now() + 1000 * 60 * 60 * 24).toISOString().slice(0, 16)
    });

    useEffect(() => {
        const load = async () => {
            if (!isAuthenticated) {
                setLoading(false);
                return;
            }
            setLoading(true);
            try {
                const { data } = await api.get("/households");
                const list: Household[] = data.data || [];
                const pickId =
                    params.get("id") || localStorage.getItem("roomsync_active_household") || list[0]?._id;
                const picked = list.find((h) => h._id === pickId) || list[0] || null;
                setHousehold(picked);
                if (picked) {
                    const remRes = await api.get(`/households/${picked._id}/reminders`);
                    setReminders(remRes.data.data || []);
                }
            } catch (err) {
                toast(getErrorMessage(err, "Could not load reminders"), "error");
            } finally {
                setLoading(false);
            }
        };
        void load();
    }, [isAuthenticated]);

    const handleCreate = async (e: FormEvent) => {
        e.preventDefault();
        if (!household) return;
        try {
            const { data } = await api.post(`/households/${household._id}/reminders`, form);
            setReminders((prev) => [data.data, ...prev]);
            toast("Reminder added", "success");
            setAddOpen(false);
            setForm({
                title: "",
                description: "",
                type: "payment",
                priority: "medium",
                dueDate: new Date(Date.now() + 1000 * 60 * 60 * 24).toISOString().slice(0, 16)
            });
        } catch (err) {
            toast(getErrorMessage(err, "Could not create reminder"), "error");
        }
    };

    const toggle = async (id: string) => {
        try {
            const { data } = await api.patch(`/reminders/${id}/toggle`);
            setReminders((prev) => prev.map((r) => (r._id === id ? data.data : r)));
        } catch (err) {
            toast(getErrorMessage(err, "Could not update reminder"), "error");
        }
    };

    const remove = async (id: string) => {
        try {
            await api.delete(`/reminders/${id}`);
            setReminders((prev) => prev.filter((r) => r._id !== id));
            toast("Reminder deleted", "info");
        } catch (err) {
            toast(getErrorMessage(err, "Could not delete reminder"), "error");
        }
    };

    const visible = reminders.filter((r) =>
        filter === "all" ? true : filter === "completed" ? r.completed : !r.completed
    );

    const upcomingCount = reminders.filter((r) => !r.completed).length;
    const completedCount = reminders.filter((r) => r.completed).length;

    return (
        <PageTransition className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
            <Link
                to="/household"
                className="link-underline text-sm font-semibold text-[#c2bbb0] hover:text-[#f7f4ee] mb-6"
            >
                <ArrowLeft className="w-4 h-4" /> Household
            </Link>

            <div className="flex flex-wrap items-end justify-between gap-4 mt-4 mb-8 pb-4 border-b border-[rgba(247,245,240,0.08)]">
                <div>
                    <h1 className="text-2xl font-bold text-[#f7f4ee] heading-rule">Reminders</h1>
                </div>
                <button
                    onClick={() => setAddOpen(true)}
                    disabled={!household}
                    className="btn-primary px-5 py-2.5 text-sm inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                    <Plus className="w-4 h-4" /> Add Reminder
                </button>
            </div>

            {!isAuthenticated ? (
                <div className="glass-strong p-10 text-center">
                    <p className="text-sm text-[#c2bbb0] mb-4">Sign in to manage household reminders.</p>
                    <Link to="/login" className="btn-primary px-5 py-2.5 text-sm inline-flex">
                        Sign in
                    </Link>
                </div>
            ) : loading ? (
                <div className="py-20 text-center">
                    <Loader2 className="w-6 h-6 animate-spin text-[#c96f4a] mx-auto" />
                </div>
            ) : !household ? (
                <div className="glass-strong p-10 text-center text-sm text-[#c2bbb0]">
                    Create or join a household first to add reminders.
                </div>
            ) : (
                <div className="space-y-6">
                    {/* Underline tabs */}
                    <div className="flex items-center gap-7 border-b border-[rgba(247,245,240,0.08)]">
                        {[
                            { id: "upcoming" as const, label: `Upcoming (${upcomingCount})` },
                            { id: "completed" as const, label: `Completed (${completedCount})` },
                            { id: "all" as const, label: `All (${reminders.length})` }
                        ].map((t) => (
                            <button
                                key={t.id}
                                onClick={() => setFilter(t.id)}
                                className={`relative pb-3 text-sm font-semibold transition-colors ${
                                    filter === t.id
                                        ? "text-[#f7f4ee]"
                                        : "text-[#c2bbb0] hover:text-[#f7f4ee]"
                                }`}
                            >
                                {t.label}
                                {filter === t.id && (
                                    <span className="absolute left-0 right-0 -bottom-[1px] h-[2px] rounded-full bg-[#c96f4a]" />
                                )}
                            </button>
                        ))}
                    </div>

                    {visible.length === 0 ? (
                        <div className="glass-strong p-10 text-center text-sm text-[#c2bbb0]">
                            No {filter === "all" ? "" : filter} reminders.
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {visible.map((rem) => {
                                const due = formatRelativeDue(rem.dueDate);
                                return (
                                    <div
                                        key={rem._id}
                                        className={`glass-card p-4 sm:p-5 flex items-start justify-between gap-4 ${
                                            rem.completed ? "opacity-55" : ""
                                        }`}
                                    >
                                        <div className="flex items-start gap-3.5 min-w-0">
                                            <button
                                                onClick={() => toggle(rem._id)}
                                                className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition ${
                                                    rem.completed
                                                        ? "bg-[#5c9a72] border-[#5c9a72] text-[#11100e]"
                                                        : "border-[#524d45] hover:border-[#c96f4a]"
                                                }`}
                                                aria-label="Toggle reminder"
                                            >
                                                {rem.completed && <CheckCircle2 className="w-3.5 h-3.5" />}
                                            </button>
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <span
                                                        className={`text-sm font-bold ${
                                                            rem.completed
                                                                ? "line-through text-[#c2bbb0]"
                                                                : "text-[#f7f4ee]"
                                                        }`}
                                                    >
                                                        {rem.title}
                                                    </span>
                                                    <StatusBadge tone="slate">
                                                        {labelize(rem.type)}
                                                    </StatusBadge>
                                                    {rem.priority === "high" && !rem.completed && (
                                                        <StatusBadge tone="amber">High</StatusBadge>
                                                    )}
                                                </div>
                                                {rem.description && (
                                                    <p className="text-xs text-[#c2bbb0] mt-1">
                                                        {rem.description}
                                                    </p>
                                                )}
                                                <p
                                                    className={`text-xs font-semibold mt-1.5 inline-flex items-center gap-1 ${
                                                        rem.completed
                                                            ? "text-[#9c968b]"
                                                            : due.overdue
                                                              ? "text-[#eba0a0]"
                                                              : due.urgent
                                                                ? "text-[#e7a080]"
                                                                : "text-[#c2bbb0]"
                                                    }`}
                                                >
                                                    <Clock className="w-3.5 h-3.5" />
                                                    {rem.completed ? "Done" : due.label}
                                                </p>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => remove(rem._id)}
                                            className="p-2 rounded-lg text-[#9c968b] hover:text-[#eba0a0] hover:bg-[#c05a5a]/12 transition shrink-0"
                                            aria-label="Delete reminder"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}

            <AnimatedModal
                open={addOpen}
                onClose={() => setAddOpen(false)}
                title="Add Reminder"
                maxWidth="max-w-md"
            >
                <form onSubmit={handleCreate} className="space-y-4">
                    <div>
                        <label className="text-xs mb-1.5 block">What needs to be remembered?</label>
                        <input
                            required
                            value={form.title}
                            onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                            placeholder="e.g. Pay WiFi bill or buy dish soap"
                            className="input-dark"
                        />
                    </div>
                    <div>
                        <label className="text-xs mb-1.5 block">Note (optional)</label>
                        <textarea
                            rows={2}
                            value={form.description}
                            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                            placeholder="Extra details"
                            className="input-dark resize-none"
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="text-xs mb-1.5 block">Category</label>
                            <select
                                value={form.type}
                                onChange={(e) =>
                                    setForm((p) => ({ ...p, type: e.target.value as Reminder["type"] }))
                                }
                                className="input-dark"
                            >
                                <option value="payment">Payment</option>
                                <option value="shopping">Shopping</option>
                                <option value="chore">Chore</option>
                                <option value="general">General</option>
                            </select>
                        </div>
                        <div>
                            <label className="text-xs mb-1.5 block">Priority</label>
                            <select
                                value={form.priority}
                                onChange={(e) =>
                                    setForm((p) => ({
                                        ...p,
                                        priority: e.target.value as Reminder["priority"]
                                    }))
                                }
                                className="input-dark"
                            >
                                <option value="low">Low</option>
                                <option value="medium">Medium</option>
                                <option value="high">High</option>
                            </select>
                        </div>
                    </div>
                    <div>
                        <label className="text-xs mb-1.5 block">Due date & time</label>
                        <input
                            type="datetime-local"
                            required
                            value={form.dueDate}
                            onChange={(e) => setForm((p) => ({ ...p, dueDate: e.target.value }))}
                            className="input-dark"
                        />
                    </div>
                    <div className="flex justify-end gap-2 pt-2">
                        <button
                            type="button"
                            onClick={() => setAddOpen(false)}
                            className="btn-secondary px-4 py-2 text-sm"
                        >
                            Cancel
                        </button>
                        <button type="submit" className="btn-primary px-5 py-2 text-sm">
                            Save
                        </button>
                    </div>
                </form>
            </AnimatedModal>
        </PageTransition>
    );
}
