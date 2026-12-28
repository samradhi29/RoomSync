import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
    ArrowLeft,
    CheckCircle2,
    ArrowRight,
    Clock,
    RotateCcw,
    Loader2
} from "lucide-react";
import { api, getErrorMessage } from "../services/api";
import {
    getHouseholdSettlements,
    markShareReceived,
    markShareUnsettled
} from "../services/expenseLocalService";
import { useToast } from "../context/ToastContext";
import { useAuth } from "../context/AuthContext";
import { formatDate, formatINR, getInitials } from "../utils/format";
import { PageTransition, StatusBadge } from "../components/ui/MotionPrimitives";
import type { Household, SettlementRecord } from "../types";

export default function SettlementsPage() {
    const [params] = useSearchParams();
    const { user } = useAuth();
    const { toast } = useToast();

    const [household, setHousehold] = useState<Household | null>(null);
    const [settlements, setSettlements] = useState<SettlementRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState<"all" | "pending" | "received">("all");
    const currentUserId = user?.id || user?._id;

    const refresh = async (hh: Household) => {
        setSettlements(await getHouseholdSettlements(hh._id));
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
                if (picked) await refresh(picked);
            } catch (err) {
                toast(getErrorMessage(err, "Failed to load settlements"), "error");
            } finally {
                setLoading(false);
            }
        };
        void load();
    }, []);

    const receive = async (s: SettlementRecord) => {
        if (!household) return;
        try {
            await markShareReceived(s.expenseId, s.fromUserId);
            await refresh(household);
            toast(`Marked ${formatINR(s.amount)} received from ${s.fromUserName}!`, "success");
        } catch (err) {
            toast(getErrorMessage(err, "Could not mark payment as received"), "error");
        }
    };

    const undo = async (s: SettlementRecord) => {
        if (!household) return;
        try {
            await markShareUnsettled(s.expenseId, s.fromUserId);
            await refresh(household);
            toast("Payment reverted to pending", "info");
        } catch (err) {
            toast(getErrorMessage(err, "Could not revert payment"), "error");
        }
    };

    const visible = settlements.filter((s) => filter === "all" || s.status === filter);
    const pendingTotal = settlements
        .filter((s) => s.status === "pending")
        .reduce((acc, s) => acc + s.amount, 0);
    const receivedTotal = settlements
        .filter((s) => s.status === "received")
        .reduce((acc, s) => acc + s.amount, 0);

    return (
        <PageTransition className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
            <Link
                to={household ? `/household/expenses?id=${household._id}` : "/household/expenses"}
                className="inline-flex items-center gap-2 text-sm text-[#c8c2b7] hover:text-[#f7f5f0] mb-6 transition"
            >
                <ArrowLeft className="w-4 h-4" /> Back to Expense Dashboard
            </Link>

            <div className="mb-6">
                <h1 className="text-2xl font-bold text-[#f7f5f0]">Settlements</h1>
            </div>

            {loading ? (
                <div className="py-20 text-center">
                    <Loader2 className="w-6 h-6 animate-spin text-[#8ac29d] mx-auto" />
                </div>
            ) : !household ? (
                <div className="glass-strong rounded-xl p-10 text-center text-[#c8c2b7]">
                    No active household found.
                </div>
            ) : (
                <div className="space-y-6">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="glass-card rounded-2xl p-5">
                            <p className="text-xs text-[#c8c2b7] flex items-center gap-1.5">
                                <Clock className="w-3.5 h-3.5 text-[#c96f4a]" />
                                Total Pending Settlements
                            </p>
                            <p className="font-mono text-2xl font-bold text-[#e09370] tabular-nums mt-1">
                                {formatINR(pendingTotal)}
                            </p>
                        </div>
                        <div className="glass-card rounded-2xl p-5">
                            <p className="text-xs text-[#c8c2b7] flex items-center gap-1.5">
                                <CheckCircle2 className="w-3.5 h-3.5 text-[#8ac29d]" />
                                Total Settled & Received
                            </p>
                            <p className="font-mono text-2xl font-bold text-[#8ac29d] tabular-nums mt-1">
                                {formatINR(receivedTotal)}
                            </p>
                        </div>
                    </div>

                    <div className="flex gap-2 p-1 rounded-xl bg-[#1f1f1c] border border-[#262622] w-fit">
                        {(["all", "pending", "received"] as const).map((f) => (
                            <button
                                key={f}
                                onClick={() => setFilter(f)}
                                className={`px-4 py-2 rounded-xl text-xs font-semibold capitalize transition ${
                                    filter === f
                                        ? "bg-[#262622] text-[#f7f5f0] border border-[#c96f4a]/40"
                                        : "text-[#c8c2b7] hover:text-[#f7f5f0]"
                                }`}
                            >
                                {f}
                            </button>
                        ))}
                    </div>

                    {visible.length === 0 ? (
                        <div className="glass rounded-xl p-10 text-center text-sm text-[#c8c2b7]">
                            All settled up! No payments match this filter.
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {visible.map((s) => (
                                <div
                                    key={s.id}
                                    className={`glass-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                                        s.status === "received" ? "border-[#5c9a72]/30" : ""
                                    }`}
                                >
                                    <div className="flex items-center gap-3 flex-wrap">
                                        <div className="flex items-center gap-2">
                                            <div className="w-6 h-6 rounded-full bg-[#c05a5a]/15 border border-[#c05a5a]/40 text-[#e08b8b] text-xs font-bold flex items-center justify-center">
                                                {getInitials(s.fromUserName)}
                                            </div>
                                            <span className="text-sm font-semibold text-[#f7f5f0]">
                                                {s.fromUserName}
                                            </span>
                                        </div>
                                        <ArrowRight className="w-4 h-4 text-[#9c968b]" />
                                        <div className="flex items-center gap-2">
                                            <div className="w-6 h-6 rounded-full bg-[#5c9a72]/16 border border-[#5c9a72]/45 text-[#8ac29d] text-xs font-bold flex items-center justify-center">
                                                {getInitials(s.toUserName)}
                                            </div>
                                            <span className="text-sm font-semibold text-[#f7f5f0]">
                                                {s.toUserName}
                                            </span>
                                        </div>
                                        <div className="w-full sm:w-auto text-xs text-[#c8c2b7] sm:ml-2">
                                            for <span className="text-[#e5e1d8]">{s.expenseTitle}</span>
                                            {s.receivedAt && ` · Received ${formatDate(s.receivedAt)}`}
                                            {!s.receivedAt && s.dueDate && ` · Due ${formatDate(s.dueDate)}`}
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-3 shrink-0">
                                        <span className="font-mono text-lg font-bold text-[#f7f5f0] tabular-nums">
                                            {formatINR(s.amount)}
                                        </span>
                                        {s.status === "pending" ? (
                                            currentUserId === s.toUserId ? (
                                                <button
                                                    onClick={() => receive(s)}
                                                    className="px-4 py-2 rounded-xl bg-[#5c9a72]/16 border border-[#5c9a72]/45 text-[#8ac29d] hover:bg-[#5c9a72]/30 text-xs font-semibold flex items-center gap-1.5 transition"
                                                >
                                                    <CheckCircle2 className="w-4 h-4" /> Mark Received
                                                </button>
                                            ) : (
                                                <StatusBadge tone="amber">Awaiting receipt</StatusBadge>
                                            )
                                        ) : (
                                            <div className="flex items-center gap-2">
                                                <StatusBadge tone="emerald">Received</StatusBadge>
                                                {currentUserId === s.toUserId && (
                                                    <button
                                                        onClick={() => undo(s)}
                                                        className="p-1.5 rounded-lg text-[#9c968b] hover:text-[#f7f5f0] transition"
                                                        title="Revert to pending"
                                                    >
                                                        <RotateCcw className="w-3.5 h-3.5" />
                                                    </button>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </PageTransition>
    );
}
