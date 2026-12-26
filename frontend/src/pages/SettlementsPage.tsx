import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
    ArrowLeft,
    CheckCircle2,
    ArrowRight,
    Clock,
    RotateCcw,
    Loader2,
    Code2
} from "lucide-react";
import { api, getErrorMessage } from "../services/api";
import {
    getHouseholdExpenses,
    getSettlements,
    markShareReceived,
    markShareUnsettled
} from "../services/expenseLocalService";
import { useToast } from "../context/ToastContext";
import { formatDate, formatINR, getInitials } from "../utils/format";
import { PageTransition, StatusBadge } from "../components/ui/MotionPrimitives";
import type { Household, SettlementRecord } from "../types";

export default function SettlementsPage() {
    const [params] = useSearchParams();
    const { toast } = useToast();

    const [household, setHousehold] = useState<Household | null>(null);
    const [settlements, setSettlements] = useState<SettlementRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState<"all" | "pending" | "received">("all");

    const refresh = async (hh: Household) => {
        const exps = await getHouseholdExpenses(hh._id, hh.members);
        setSettlements(getSettlements(exps));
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
        await markShareReceived(s.expenseId, s.fromUserId);
        await refresh(household);
        toast(`Marked ${formatINR(s.amount)} received from ${s.fromUserName}!`, "success");
    };

    const undo = async (s: SettlementRecord) => {
        if (!household) return;
        await markShareUnsettled(s.expenseId, s.fromUserId);
        await refresh(household);
        toast("Payment reverted to pending", "info");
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
                className="inline-flex items-center gap-2 text-sm text-[#9e9990] hover:text-[#f2f0ec] mb-6 transition"
            >
                <ArrowLeft className="w-4 h-4" /> Back to Expense Dashboard
            </Link>

            <div className="mb-6">
                <StatusBadge tone="amber">
                    <Code2 className="w-3 h-3" />
                    Frontend Adapter · Ready for Code0 Backend
                </StatusBadge>
                <h1 className="text-2xl font-semibold text-[#f2f0ec] mt-3">
                    Transparent Settlements Ledger
                </h1>
                <p className="text-sm text-[#9e9990] mt-1">
                    Track every payment between roommates and mark completed payments as received.
                </p>
            </div>

            {loading ? (
                <div className="py-20 text-center">
                    <Loader2 className="w-6 h-6 animate-spin text-[#8ac29d] mx-auto" />
                </div>
            ) : !household ? (
                <div className="glass-strong rounded-xl p-10 text-center text-[#9e9990]">
                    No active household found.
                </div>
            ) : (
                <div className="space-y-6">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="glass-card rounded-xl p-5">
                            <p className="text-xs text-[#9e9990] flex items-center gap-1.5">
                                <Clock className="w-3.5 h-3.5 text-[#c96f4a]" />
                                Total Pending Settlements
                            </p>
                            <p className="font-mono text-2xl font-bold text-[#e09370] tabular-nums mt-1">
                                {formatINR(pendingTotal)}
                            </p>
                        </div>
                        <div className="glass-card rounded-xl p-5">
                            <p className="text-xs text-[#9e9990] flex items-center gap-1.5">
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
                                        ? "bg-[#262622] text-[#f2f0ec] border border-[#c96f4a]/40"
                                        : "text-[#9e9990] hover:text-[#f2f0ec]"
                                }`}
                            >
                                {f}
                            </button>
                        ))}
                    </div>

                    {visible.length === 0 ? (
                        <div className="glass rounded-xl p-10 text-center text-sm text-[#9e9990]">
                            All settled up! No payments match this filter.
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {visible.map((s) => (
                                <div
                                    key={s.id}
                                    className={`glass-card rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                                        s.status === "received" ? "border-[#5c9a72]/30" : ""
                                    }`}
                                >
                                    <div className="flex items-center gap-3 flex-wrap">
                                        <div className="flex items-center gap-2">
                                            <div className="w-6 h-6 rounded-full bg-[#c05a5a]/15 border border-[#c05a5a]/40 text-[#e08b8b] text-xs font-bold flex items-center justify-center">
                                                {getInitials(s.fromUserName)}
                                            </div>
                                            <span className="text-sm font-semibold text-[#f2f0ec]">
                                                {s.fromUserName}
                                            </span>
                                        </div>
                                        <ArrowRight className="w-4 h-4 text-[#76716a]" />
                                        <div className="flex items-center gap-2">
                                            <div className="w-6 h-6 rounded-full bg-[#5c9a72]/16 border border-[#5c9a72]/45 text-[#8ac29d] text-xs font-bold flex items-center justify-center">
                                                {getInitials(s.toUserName)}
                                            </div>
                                            <span className="text-sm font-semibold text-[#f2f0ec]">
                                                {s.toUserName}
                                            </span>
                                        </div>
                                        <div className="w-full sm:w-auto text-xs text-[#9e9990] sm:ml-2">
                                            for <span className="text-[#e5e1d8]">{s.expenseTitle}</span>
                                            {s.receivedAt && ` · Received ${formatDate(s.receivedAt)}`}
                                            {!s.receivedAt && s.dueDate && ` · Due ${formatDate(s.dueDate)}`}
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-3 shrink-0">
                                        <span className="font-mono text-lg font-bold text-[#f2f0ec] tabular-nums">
                                            {formatINR(s.amount)}
                                        </span>
                                        {s.status === "pending" ? (
                                            <button
                                                onClick={() => receive(s)}
                                                className="px-4 py-2 rounded-xl bg-[#5c9a72]/16 border border-[#5c9a72]/45 text-[#8ac29d] hover:bg-[#5c9a72]/30 text-xs font-semibold flex items-center gap-1.5 transition"
                                            >
                                                <CheckCircle2 className="w-4 h-4" /> Mark Received
                                            </button>
                                        ) : (
                                            <div className="flex items-center gap-2">
                                                <StatusBadge tone="emerald">Received</StatusBadge>
                                                <button
                                                    onClick={() => undo(s)}
                                                    className="p-1.5 rounded-lg text-[#76716a] hover:text-[#f2f0ec] transition"
                                                    title="Revert to pending"
                                                >
                                                    <RotateCcw className="w-3.5 h-3.5" />
                                                </button>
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
