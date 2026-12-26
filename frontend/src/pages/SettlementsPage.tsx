import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, ArrowRight, Loader2 } from "lucide-react";
import { api, getErrorMessage } from "../services/api";
import { getHouseholdSettlements, markShareReceived } from "../services/expenseLocalService";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { formatINR, getInitials } from "../utils/format";
import { PageTransition, StatusBadge } from "../components/ui/MotionPrimitives";
import type { Household, SettlementRecord } from "../types";

interface CombinedSettlement {
    key: string;
    fromUserId: string;
    fromUserName: string;
    toUserId: string;
    toUserName: string;
    totalAmount: number;
    items: SettlementRecord[];
    status: "pending" | "received";
}

export default function SettlementsPage() {
    const [params] = useSearchParams();
    const { user } = useAuth();
    const { toast } = useToast();

    const [household, setHousehold] = useState<Household | null>(null);
    const [rawSettlements, setRawSettlements] = useState<SettlementRecord[]>([]);
    const [loading, setLoading] = useState(true);
    const [settlingKey, setSettlingKey] = useState<string | null>(null);

    const currentUserId = user?.id || user?._id || "";

    const refresh = async (hh: Household) => {
        setRawSettlements(await getHouseholdSettlements(hh._id));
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

    // Group all unpaid shares between each pair into ONE single payment
    const grouped: CombinedSettlement[] = (() => {
        const pendingMap = new Map<string, CombinedSettlement>();
        const receivedMap = new Map<string, CombinedSettlement>();

        for (const s of rawSettlements) {
            const key = `${s.fromUserId}->${s.toUserId}`;
            const target = s.status === "pending" ? pendingMap : receivedMap;
            const existing = target.get(key);
            if (existing) {
                existing.totalAmount = Number((existing.totalAmount + s.amount).toFixed(2));
                existing.items.push(s);
            } else {
                target.set(key, {
                    key: `${s.status}:${key}`,
                    fromUserId: s.fromUserId,
                    fromUserName: s.fromUserName,
                    toUserId: s.toUserId,
                    toUserName: s.toUserName,
                    totalAmount: s.amount,
                    items: [s],
                    status: s.status
                });
            }
        }
        return [...pendingMap.values(), ...receivedMap.values()];
    })();

    const markAllReceived = async (group: CombinedSettlement) => {
        if (!household) return;
        setSettlingKey(group.key);
        try {
            await Promise.all(
                group.items.map((item) => markShareReceived(item.expenseId, item.fromUserId))
            );
            await refresh(household);
            toast(
                `Settled ${formatINR(group.totalAmount)} from ${group.fromUserName}`,
                "success"
            );
        } catch (err) {
            toast(getErrorMessage(err, "Could not mark payment received"), "error");
        } finally {
            setSettlingKey(null);
        }
    };

    const pendingTotal = grouped
        .filter((g) => g.status === "pending")
        .reduce((acc, g) => acc + g.totalAmount, 0);

    return (
        <PageTransition className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
            <Link
                to={household ? `/household/expenses?id=${household._id}` : "/household/expenses"}
                className="link-underline text-sm font-semibold text-[#c2bbb0] hover:text-[#f7f4ee] mb-6"
            >
                <ArrowLeft className="w-4 h-4" /> Expenses
            </Link>

            <div className="flex flex-wrap items-end justify-between gap-4 mt-4 mb-8 pb-4 border-b border-[rgba(247,245,240,0.08)]">
                <h1 className="text-2xl font-bold text-[#f7f4ee] heading-rule">Settlements</h1>
                <span className="font-mono text-sm font-semibold text-[#c2bbb0]">
                    Pending total: <strong className="text-[#f7f4ee]">{formatINR(pendingTotal)}</strong>
                </span>
            </div>

            {loading ? (
                <div className="py-20 text-center">
                    <Loader2 className="w-6 h-6 animate-spin text-[#c96f4a] mx-auto" />
                </div>
            ) : !household ? (
                <div className="glass-strong p-10 text-center text-sm text-[#c2bbb0]">
                    No active household found.
                </div>
            ) : grouped.length === 0 ? (
                <div className="glass-strong p-10 text-center text-sm text-[#c2bbb0]">
                    All settled up!
                </div>
            ) : (
                <div className="divide-y divide-[rgba(247,245,240,0.08)] border-t border-b border-[rgba(247,245,240,0.08)]">
                    {grouped.map((g) => {
                        const isCreditor = !!currentUserId && g.toUserId === currentUserId;
                        return (
                            <div
                                key={g.key}
                                className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                            >
                                <div>
                                    <div className="flex items-center gap-2.5 flex-wrap">
                                        <span className="w-8 h-8 rounded-full bg-[#c05a5a]/18 text-[#eba0a0] text-xs font-bold flex items-center justify-center">
                                            {getInitials(g.fromUserName)}
                                        </span>
                                        <span className="text-sm font-bold text-[#f7f4ee]">
                                            {g.fromUserName}
                                        </span>
                                        <ArrowRight className="w-4 h-4 text-[#9c968b]" />
                                        <span className="w-8 h-8 rounded-full bg-[#5c9a72]/18 text-[#98cfa9] text-xs font-bold flex items-center justify-center">
                                            {getInitials(g.toUserName)}
                                        </span>
                                        <span className="text-sm font-bold text-[#f7f4ee]">
                                            {g.toUserName}
                                        </span>
                                    </div>
                                    <p className="text-xs text-[#c2bbb0] mt-1.5">
                                        Combined from {g.items.length}{" "}
                                        {g.items.length === 1 ? "expense" : "expenses"}
                                    </p>
                                </div>

                                <div className="flex items-center gap-4 shrink-0">
                                    <span className="font-mono text-xl font-bold text-[#f7f4ee] tabular-nums">
                                        {formatINR(g.totalAmount)}
                                    </span>
                                    {g.status === "pending" ? (
                                        isCreditor ? (
                                            <button
                                                onClick={() => markAllReceived(g)}
                                                disabled={settlingKey === g.key}
                                                className="px-4 py-2 rounded-xl bg-[#5c9a72]/18 border border-[#5c9a72]/45 text-[#98cfa9] hover:bg-[#5c9a72]/28 text-xs font-bold inline-flex items-center gap-1.5 transition disabled:opacity-60"
                                            >
                                                {settlingKey === g.key ? (
                                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                ) : (
                                                    <CheckCircle2 className="w-4 h-4" />
                                                )}
                                                Mark Paid
                                            </button>
                                        ) : (
                                            <StatusBadge tone="amber">
                                                Awaiting {g.toUserName.split(" ")[0]}
                                            </StatusBadge>
                                        )
                                    ) : (
                                        <StatusBadge tone="emerald">Paid</StatusBadge>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </PageTransition>
    );
}
