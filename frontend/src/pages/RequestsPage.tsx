import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Inbox, Check, X, Loader2, Eye } from "lucide-react";
import { api, getErrorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { formatDate, formatINR, getInitials, labelize } from "../utils/format";
import { AnimatedModal, PageTransition, StatusBadge } from "../components/ui/MotionPrimitives";
import type { Booking, RoommateProfile, RoommateRequest } from "../types";

export default function RequestsPage() {
    const { isAuthenticated } = useAuth();
    const { toast } = useToast();

    const [tab, setTab] = useState<"roommates" | "bookings">("roommates");
    const [incoming, setIncoming] = useState<RoommateRequest[]>([]);
    const [outgoing, setOutgoing] = useState<RoommateRequest[]>([]);
    const [sentBookings, setSentBookings] = useState<Booking[]>([]);
    const [receivedBookings, setReceivedBookings] = useState<Booking[]>([]);
    const [loading, setLoading] = useState(true);

    const [viewingProfile, setViewingProfile] = useState<{
        title: string;
        profile: RoommateProfile | null | undefined;
    } | null>(null);

    const fetchAll = async () => {
        if (!isAuthenticated) {
            setLoading(false);
            return;
        }
        setLoading(true);
        try {
            const [reqRes, bookRes] = await Promise.all([
                api.get("/requests"),
                api.get("/rooms/bookings/my")
            ]);
            setIncoming(reqRes.data.data?.incoming || []);
            setOutgoing(reqRes.data.data?.outgoing || []);
            setSentBookings(bookRes.data.data?.sent || []);
            setReceivedBookings(bookRes.data.data?.received || []);
        } catch (err) {
            toast(getErrorMessage(err, "Failed to load requests"), "error");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        void fetchAll();
    }, [isAuthenticated]);

    const respondRequest = async (id: string, status: "accepted" | "rejected") => {
        try {
            const { data } = await api.patch(`/requests/${id}/respond`, { status });
            toast(data.message || `Request ${status}`, "success");
            void fetchAll();
        } catch (err) {
            toast(getErrorMessage(err, "Could not update request"), "error");
        }
    };

    const respondBooking = async (id: string, status: "approved" | "rejected") => {
        try {
            const { data } = await api.patch(`/rooms/bookings/${id}/status`, { status });
            toast(data.message || `Booking ${status}`, "success");
            void fetchAll();
        } catch (err) {
            toast(getErrorMessage(err, "Could not update booking"), "error");
        }
    };

    if (!isAuthenticated) {
        return (
            <PageTransition className="max-w-md mx-auto px-4 py-16 text-center">
                <div className="bg-[#181817] rounded-xl p-8 border border-[#2c2c28]">
                    <Inbox className="w-8 h-8 text-[#c96f4a] mx-auto mb-3" />
                    <h2 className="text-lg font-semibold text-[#f2f0ec]">Sign in to view requests</h2>
                    <p className="text-xs text-[#9e9990] mt-1">
                        Review roommate profiles and respond to incoming requests.
                    </p>
                    <Link to="/login" className="btn-primary inline-flex mt-5 px-5 py-2 rounded-lg text-xs">
                        Sign in
                    </Link>
                </div>
            </PageTransition>
        );
    }

    const toneFor = (status: string) =>
        status === "accepted" || status === "approved"
            ? "emerald"
            : status === "rejected"
              ? "rose"
              : "amber";

    const renderProfileSummary = (p?: RoommateProfile | null) => {
        if (!p) {
            return (
                <p className="text-xs text-[#9e9990] mt-1.5">
                    No roommate profile added yet.
                </p>
            );
        }
        return (
            <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-[#b5b0a7]">
                <span>{p.age} yrs · {p.profession}</span>
                <span>{labelize(p.foodHabits)}</span>
                <span>Smoke: {labelize(p.smoking)}</span>
                <span>{labelize(p.sleepSchedule)}</span>
                <span className="font-mono">{formatINR(p.rentBudgetMin)}–{formatINR(p.rentBudgetMax)}</span>
            </div>
        );
    };

    return (
        <PageTransition className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
            <div className="mb-6">
                <h1 className="text-2xl font-semibold text-[#f2f0ec]">Requests</h1>
                <p className="text-xs text-[#9e9990] mt-1">
                    View full habits and background of each person before accepting. Accepted matches create a shared household group.
                </p>
            </div>

            <div className="inline-flex gap-1 p-1 rounded-lg bg-[#181817] border border-[#2c2c28] mb-6">
                <button
                    onClick={() => setTab("roommates")}
                    className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition ${
                        tab === "roommates"
                            ? "bg-[#262622] text-[#f2f0ec]"
                            : "text-[#9e9990] hover:text-[#f2f0ec]"
                    }`}
                >
                    Roommates ({incoming.length + outgoing.length})
                </button>
                <button
                    onClick={() => setTab("bookings")}
                    className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition ${
                        tab === "bookings"
                            ? "bg-[#262622] text-[#f2f0ec]"
                            : "text-[#9e9990] hover:text-[#f2f0ec]"
                    }`}
                >
                    Bookings ({sentBookings.length + receivedBookings.length})
                </button>
            </div>

            {loading ? (
                <div className="py-16 text-center">
                    <Loader2 className="w-6 h-6 animate-spin text-[#c96f4a] mx-auto" />
                </div>
            ) : tab === "roommates" ? (
                <div className="space-y-8">
                    <section>
                        <h2 className="text-xs font-medium uppercase tracking-wider text-[#9e9990] mb-3">
                            Incoming ({incoming.length})
                        </h2>
                        {incoming.length === 0 ? (
                            <div className="bg-[#181817] border border-[#2c2c28] rounded-xl p-5 text-xs text-[#9e9990]">
                                No incoming requests.
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {incoming.map((req) => (
                                    <div
                                        key={req._id}
                                        className="bg-[#181817] border border-[#2c2c28] rounded-xl p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                                    >
                                        <div className="flex items-start gap-3 min-w-0">
                                            <div className="w-9 h-9 rounded-lg bg-[#252420] border border-[#35342f] flex items-center justify-center text-xs font-semibold text-[#c96f4a] shrink-0">
                                                {getInitials(req.sender?.name)}
                                            </div>
                                            <div className="min-w-0">
                                                <div className="flex items-center gap-2 flex-wrap">
                                                    <span className="text-sm font-medium text-[#f2f0ec]">
                                                        {req.sender?.name}
                                                    </span>
                                                    <StatusBadge tone={toneFor(req.status)}>
                                                        {labelize(req.status)}
                                                    </StatusBadge>
                                                </div>
                                                {req.room && (
                                                    <p className="text-[11px] text-[#c96f4a] mt-0.5">
                                                        Property: {req.room.title}
                                                    </p>
                                                )}
                                                {renderProfileSummary(req.senderProfile)}
                                                {req.message && (
                                                    <p className="text-xs text-[#d6d2c9] mt-2 border-l-2 border-[#2c2c28] pl-2.5">
                                                        {req.message}
                                                    </p>
                                                )}
                                            </div>
                                        </div>

                                        <div className="flex flex-wrap gap-2 shrink-0">
                                            <button
                                                onClick={() =>
                                                    setViewingProfile({
                                                        title: req.sender?.name || "Profile",
                                                        profile: req.senderProfile
                                                    })
                                                }
                                                className="btn-secondary px-3 py-1.5 rounded-lg text-xs inline-flex items-center gap-1"
                                            >
                                                <Eye className="w-3.5 h-3.5" /> View Profile
                                            </button>
                                            {req.status === "pending" && (
                                                <>
                                                    <button
                                                        onClick={() => respondRequest(req._id, "accepted")}
                                                        className="px-3 py-1.5 rounded-lg bg-[#5c9a72]/18 border border-[#5c9a72]/45 text-[#8ac29d] hover:bg-[#5c9a72]/28 text-xs font-medium inline-flex items-center gap-1 transition"
                                                    >
                                                        <Check className="w-3.5 h-3.5" /> Accept
                                                    </button>
                                                    <button
                                                        onClick={() => respondRequest(req._id, "rejected")}
                                                        className="px-3 py-1.5 rounded-lg bg-[#c05a5a]/15 border border-[#c05a5a]/40 text-[#e08b8b] hover:bg-[#c05a5a]/25 text-xs font-medium inline-flex items-center gap-1 transition"
                                                    >
                                                        <X className="w-3.5 h-3.5" /> Reject
                                                    </button>
                                                </>
                                            )}
                                            {req.status === "accepted" && (
                                                <Link
                                                    to="/household"
                                                    className="btn-primary px-3 py-1.5 rounded-lg text-xs"
                                                >
                                                    Open Group
                                                </Link>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>

                    <section>
                        <h2 className="text-xs font-medium uppercase tracking-wider text-[#9e9990] mb-3">
                            Sent ({outgoing.length})
                        </h2>
                        {outgoing.length === 0 ? (
                            <div className="bg-[#181817] border border-[#2c2c28] rounded-xl p-5 text-xs text-[#9e9990]">
                                You haven&apos;t sent any requests yet.
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {outgoing.map((req) => (
                                    <div
                                        key={req._id}
                                        className="bg-[#181817] border border-[#2c2c28] rounded-xl p-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                                    >
                                        <div className="min-w-0">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <span className="text-sm font-medium text-[#f2f0ec]">
                                                    To: {req.receiver?.name}
                                                </span>
                                                <StatusBadge tone={toneFor(req.status)}>
                                                    {labelize(req.status)}
                                                </StatusBadge>
                                            </div>
                                            {req.room && (
                                                <p className="text-[11px] text-[#c96f4a] mt-0.5">
                                                    Property: {req.room.title}
                                                </p>
                                            )}
                                            {renderProfileSummary(req.receiverProfile)}
                                        </div>
                                        <div className="flex gap-2 shrink-0">
                                            <button
                                                onClick={() =>
                                                    setViewingProfile({
                                                        title: req.receiver?.name || "Profile",
                                                        profile: req.receiverProfile
                                                    })
                                                }
                                                className="btn-secondary px-3 py-1.5 rounded-lg text-xs inline-flex items-center gap-1"
                                            >
                                                <Eye className="w-3.5 h-3.5" /> View Profile
                                            </button>
                                            {req.status === "accepted" && (
                                                <Link
                                                    to="/household"
                                                    className="btn-primary px-3 py-1.5 rounded-lg text-xs"
                                                >
                                                    Open Group
                                                </Link>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>
                </div>
            ) : (
                <div className="space-y-8">
                    <section>
                        <h2 className="text-xs font-medium uppercase tracking-wider text-[#9e9990] mb-3">
                            Received on my listings ({receivedBookings.length})
                        </h2>
                        {receivedBookings.length === 0 ? (
                            <div className="bg-[#181817] border border-[#2c2c28] rounded-xl p-5 text-xs text-[#9e9990]">
                                No bookings received yet.
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {receivedBookings.map((b) => (
                                    <div
                                        key={b._id}
                                        className="bg-[#181817] border border-[#2c2c28] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                                    >
                                        <div>
                                            <div className="flex items-center gap-2">
                                                <span className="text-sm font-medium text-[#f2f0ec]">
                                                    {b.user?.name}
                                                </span>
                                                <StatusBadge tone={toneFor(b.status)}>
                                                    {labelize(b.status)}
                                                </StatusBadge>
                                            </div>
                                            <p className="text-xs text-[#9e9990] mt-0.5">
                                                {b.room?.title} · Move-in {formatDate(b.moveInDate)}
                                            </p>
                                            {b.message && (
                                                <p className="text-xs text-[#d6d2c9] mt-1">{b.message}</p>
                                            )}
                                        </div>
                                        {b.status === "pending" && (
                                            <div className="flex gap-2 shrink-0">
                                                <button
                                                    onClick={() => respondBooking(b._id, "approved")}
                                                    className="px-3 py-1.5 rounded-lg bg-[#5c9a72]/18 border border-[#5c9a72]/45 text-[#8ac29d] text-xs font-medium"
                                                >
                                                    Approve
                                                </button>
                                                <button
                                                    onClick={() => respondBooking(b._id, "rejected")}
                                                    className="px-3 py-1.5 rounded-lg bg-[#c05a5a]/15 border border-[#c05a5a]/40 text-[#e08b8b] text-xs font-medium"
                                                >
                                                    Reject
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>

                    <section>
                        <h2 className="text-xs font-medium uppercase tracking-wider text-[#9e9990] mb-3">
                            My booking requests ({sentBookings.length})
                        </h2>
                        {sentBookings.length === 0 ? (
                            <div className="bg-[#181817] border border-[#2c2c28] rounded-xl p-5 text-xs text-[#9e9990]">
                                No bookings submitted yet.
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {sentBookings.map((b) => (
                                    <div
                                        key={b._id}
                                        className="bg-[#181817] border border-[#2c2c28] rounded-xl p-4 flex items-center justify-between gap-4"
                                    >
                                        <div>
                                            <p className="text-sm font-medium text-[#f2f0ec]">{b.room?.title}</p>
                                            <p className="text-xs text-[#9e9990] mt-0.5">
                                                {b.room?.locality}, {b.room?.city} · {formatINR(b.room?.rent || 0)}/mo · Move-in {formatDate(b.moveInDate)}
                                            </p>
                                        </div>
                                        <StatusBadge tone={toneFor(b.status)}>
                                            {labelize(b.status)}
                                        </StatusBadge>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>
                </div>
            )}

            {/* Full Profile Modal (Both sides can inspect everything!) */}
            <AnimatedModal
                open={!!viewingProfile}
                onClose={() => setViewingProfile(null)}
                title={viewingProfile?.title || "Profile"}
                subtitle="Shared habits, background & preferences"
                maxWidth="max-w-lg"
            >
                {!viewingProfile?.profile ? (
                    <p className="text-xs text-[#9e9990]">
                        This user has not completed their roommate profile yet.
                    </p>
                ) : (
                    <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-3 text-xs">
                            {[
                                ["Age", String(viewingProfile.profile.age)],
                                ["Gender", labelize(viewingProfile.profile.gender)],
                                ["Location", `${viewingProfile.profile.locality}, ${viewingProfile.profile.city}`],
                                ["Profession", viewingProfile.profile.profession],
                                ["Organization", viewingProfile.profile.organization],
                                ["Education", viewingProfile.profile.education],
                                ["Religion", viewingProfile.profile.religion || "—"],
                                ["Caste", viewingProfile.profile.caste || "—"],
                                ["Languages", viewingProfile.profile.languages?.join(", ") || "—"],
                                ["Food Habits", labelize(viewingProfile.profile.foodHabits)],
                                ["Lifestyle", labelize(viewingProfile.profile.lifestyle)],
                                ["Smoking", labelize(viewingProfile.profile.smoking)],
                                ["Drinking", labelize(viewingProfile.profile.drinking)],
                                ["Sleep Schedule", labelize(viewingProfile.profile.sleepSchedule)],
                                ["Cleanliness", labelize(viewingProfile.profile.cleanliness)],
                                [
                                    "Rent Budget",
                                    `${formatINR(viewingProfile.profile.rentBudgetMin)} – ${formatINR(viewingProfile.profile.rentBudgetMax)}`
                                ],
                                ["Deposit Budget", formatINR(viewingProfile.profile.depositBudget)]
                            ].map(([label, value]) => (
                                <div key={label} className="bg-[#141413] border border-[#262622] rounded-lg p-2.5">
                                    <span className="text-[10px] uppercase tracking-wider text-[#8a857c] block">
                                        {label}
                                    </span>
                                    <span className="text-[#f2f0ec] font-medium mt-0.5 block">
                                        {value}
                                    </span>
                                </div>
                            ))}
                        </div>
                        <div className="bg-[#141413] border border-[#262622] rounded-lg p-3 text-xs">
                            <span className="text-[10px] uppercase tracking-wider text-[#8a857c] block mb-1">
                                Looking for
                            </span>
                            <p className="text-[#f2f0ec] leading-relaxed">
                                {viewingProfile.profile.preferredRoommateType}
                            </p>
                        </div>
                        {viewingProfile.profile.bio && (
                            <div className="bg-[#141413] border border-[#262622] rounded-lg p-3 text-xs">
                                <span className="text-[10px] uppercase tracking-wider text-[#8a857c] block mb-1">
                                    About
                                </span>
                                <p className="text-[#d6d2c9] leading-relaxed">{viewingProfile.profile.bio}</p>
                            </div>
                        )}
                    </div>
                )}
            </AnimatedModal>
        </PageTransition>
    );
}
