import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import {
    Users,
    Send,
    GitCompare,
    MapPin,
    CheckCircle2,
    Loader2,
    UserPlus,
    AlertCircle
} from "lucide-react";
import { api, getErrorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { computeCompatibility, formatINR, getInitials, labelize } from "../utils/format";
import { AnimatedModal, PageTransition, StatusBadge } from "../components/ui/MotionPrimitives";
import type { RoommateProfile } from "../types";

export default function RoommatesPage() {
    const [params] = useSearchParams();
    const { user, isAuthenticated } = useAuth();
    const { toast } = useToast();
    const navigate = useNavigate();

    const [profiles, setProfiles] = useState<RoommateProfile[]>([]);
    const [myProfile, setMyProfile] = useState<RoommateProfile | null>(null);
    const [loading, setLoading] = useState(true);

    const [city, setCity] = useState(params.get("city") || "");
    const [roomIdFilter, setRoomIdFilter] = useState(params.get("roomId") || "");
    const [foodHabits, setFoodHabits] = useState("all");
    const [smoking, setSmoking] = useState("all");
    const [gender, setGender] = useState("all");

    const [compareProfile, setCompareProfile] = useState<RoommateProfile | null>(null);
    const [requestTarget, setRequestTarget] = useState<RoommateProfile | null>(null);
    const [requestMessage, setRequestMessage] = useState("");
    const [sending, setSending] = useState(false);

    const [profileRequiredOpen, setProfileRequiredOpen] = useState(false);
    const [pendingRoomId, setPendingRoomId] = useState<string>("");

    const fetchData = async () => {
        setLoading(true);
        try {
            const query: Record<string, string> = {};
            if (roomIdFilter) query.roomId = roomIdFilter;
            if (city.trim()) query.city = city.trim();
            if (foodHabits !== "all") query.foodHabits = foodHabits;
            if (smoking !== "all") query.smoking = smoking;
            if (gender !== "all") query.gender = gender;

            const [listRes, meRes] = await Promise.all([
                api.get("/profiles", { params: query }),
                isAuthenticated
                    ? api.get("/profiles/me").catch(() => ({ data: { data: null } }))
                    : Promise.resolve({ data: { data: null } })
            ]);
            setProfiles(listRes.data.data || []);
            setMyProfile(meRes.data.data || null);
        } catch (err) {
            toast(getErrorMessage(err, "Failed to load roommate profiles"), "error");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const timer = setTimeout(() => void fetchData(), 200);
        return () => clearTimeout(timer);
    }, [city, roomIdFilter, foodHabits, smoking, gender, isAuthenticated]);

    const handleRequestClick = (profile: RoommateProfile) => {
        if (!isAuthenticated) {
            navigate("/login", { state: { from: "/roommates" } });
            return;
        }
        if (!myProfile) {
            setPendingRoomId(profile.room?._id || roomIdFilter || "");
            setProfileRequiredOpen(true);
            return;
        }
        setRequestTarget(profile);
    };

    const sendRequest = async () => {
        if (!requestTarget) return;
        setSending(true);
        try {
            await api.post("/requests", {
                receiverId: requestTarget.user._id || requestTarget.user.id,
                roomId: requestTarget.room?._id || roomIdFilter || null,
                message: requestMessage
            });
            toast(`Request sent to ${requestTarget.name}. They can now view your profile.`, "success");
            setRequestTarget(null);
            setRequestMessage("");
        } catch (err) {
            const msg = getErrorMessage(err, "Could not send request");
            toast(msg, "error");
            if (msg.toLowerCase().includes("create your roommate profile")) {
                setRequestTarget(null);
                setPendingRoomId(requestTarget.room?._id || roomIdFilter || "");
                setProfileRequiredOpen(true);
            }
        } finally {
            setSending(false);
        }
    };

    const currentUserId = user?.id || user?._id;

    return (
        <PageTransition className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
                <div>
                    <h1 className="text-2xl font-semibold text-[#f2f0ec]">Roommates</h1>
                    <p className="text-xs text-[#9e9990] mt-1">
                        Compare habits, background, and budget. Both users can view each other&apos;s profile when a request is sent.
                    </p>
                </div>
                <Link
                    to="/profile/create"
                    className="btn-primary px-4 py-2 rounded-lg text-xs inline-flex items-center gap-1.5 self-start sm:self-auto"
                >
                    <UserPlus className="w-3.5 h-3.5" />
                    {myProfile ? "Edit my profile" : "Create my profile"}
                </Link>
            </div>

            {isAuthenticated && !loading && !myProfile && (
                <div className="mb-5 bg-[#181817] border border-[#c96f4a]/40 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                        <AlertCircle className="w-4 h-4 text-[#c96f4a] shrink-0 mt-0.5" />
                        <p className="text-xs text-[#e5e1d8]">
                            Create your roommate profile before sending requests so others can see your habits, education, and background.
                        </p>
                    </div>
                    <Link
                        to="/profile/create"
                        className="btn-primary px-3.5 py-1.5 rounded-lg text-xs whitespace-nowrap self-start sm:self-auto"
                    >
                        Create profile
                    </Link>
                </div>
            )}

            {/* Filters */}
            <div className="bg-[#181817] rounded-xl p-3 border border-[#2c2c28] mb-6 grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                <input
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="City"
                    className="input-dark text-xs"
                />
                <select
                    value={foodHabits}
                    onChange={(e) => setFoodHabits(e.target.value)}
                    className="input-dark text-xs"
                >
                    <option value="all">Food: Any</option>
                    <option value="veg">Veg</option>
                    <option value="eggetarian">Eggetarian</option>
                    <option value="non-veg">Non-Veg</option>
                    <option value="vegan">Vegan</option>
                    <option value="jain">Jain</option>
                </select>
                <select
                    value={smoking}
                    onChange={(e) => setSmoking(e.target.value)}
                    className="input-dark text-xs"
                >
                    <option value="all">Smoking: Any</option>
                    <option value="no">Non-smoker</option>
                    <option value="occasionally">Occasionally</option>
                </select>
                <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value)}
                    className="input-dark text-xs"
                >
                    <option value="all">Gender: Any</option>
                    <option value="female">Female</option>
                    <option value="male">Male</option>
                    <option value="non-binary">Non-binary</option>
                </select>
                <button
                    onClick={() => {
                        setCity("");
                        setRoomIdFilter("");
                        setFoodHabits("all");
                        setSmoking("all");
                        setGender("all");
                    }}
                    className="btn-secondary rounded-lg text-xs py-2"
                >
                    Reset
                </button>
            </div>

            {roomIdFilter && (
                <div className="mb-5 flex items-center justify-between bg-[#181817] rounded-xl px-4 py-2.5 border border-[#2c2c28] text-xs">
                    <span className="text-[#f2f0ec]">Filtered to the selected property</span>
                    <button
                        onClick={() => setRoomIdFilter("")}
                        className="text-[#c96f4a] hover:text-[#e09370]"
                    >
                        Show all
                    </button>
                </div>
            )}

            {loading ? (
                <div className="py-16 text-center">
                    <Loader2 className="w-6 h-6 animate-spin text-[#c96f4a] mx-auto" />
                </div>
            ) : profiles.length === 0 ? (
                <div className="bg-[#181817] rounded-xl p-10 text-center border border-[#2c2c28]">
                    <Users className="w-8 h-8 text-[#6e6a63] mx-auto mb-2" />
                    <h3 className="text-sm font-semibold text-[#f2f0ec]">No roommate profiles found</h3>
                    <p className="text-xs text-[#9e9990] mt-1">
                        Create your profile so people looking in this area can discover you.
                    </p>
                    <Link to="/profile/create" className="btn-primary inline-flex mt-4 px-4 py-2 rounded-lg text-xs">
                        Create profile
                    </Link>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {profiles.map((profile) => {
                        const isSelf =
                            !!currentUserId &&
                            (profile.user?._id === currentUserId || profile.user?.id === currentUserId);
                        const match = computeCompatibility(myProfile, profile);

                        return (
                            <div
                                key={profile._id}
                                className="bg-[#181817] border border-[#2c2c28] hover:border-[#42413b] rounded-xl p-5 flex flex-col transition"
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <div className="w-10 h-10 rounded-lg bg-[#252420] border border-[#35342f] flex items-center justify-center font-semibold text-xs text-[#c96f4a] shrink-0">
                                            {getInitials(profile.name)}
                                        </div>
                                        <div className="min-w-0">
                                            <h3 className="text-sm font-semibold text-[#f2f0ec] truncate">
                                                {profile.name}, {profile.age}
                                            </h3>
                                            <p className="text-xs text-[#9e9990] flex items-center gap-1 truncate">
                                                <MapPin className="w-3 h-3 text-[#c96f4a] shrink-0" />
                                                {profile.locality}, {profile.city}
                                            </p>
                                        </div>
                                    </div>
                                    <StatusBadge tone="slate">{match.score}%</StatusBadge>
                                </div>

                                <div className="mt-3.5 space-y-1 text-xs text-[#c9c4bc]">
                                    <p className="truncate">
                                        <span className="text-[#8a857c]">Work:</span> {profile.profession} at {profile.organization}
                                    </p>
                                    <p className="truncate">
                                        <span className="text-[#8a857c]">Education:</span> {profile.education}
                                    </p>
                                </div>

                                {profile.room && (
                                    <Link
                                        to={`/rooms/${profile.room._id}`}
                                        className="mt-3 px-2.5 py-1.5 rounded-lg bg-[#141413] border border-[#2c2c28] text-[11px] text-[#c96f4a] hover:border-[#42413b] truncate block"
                                    >
                                        Room: {profile.room.title}
                                    </Link>
                                )}

                                <div className="flex flex-wrap gap-1.5 mt-3.5">
                                    <StatusBadge tone="slate">{labelize(profile.foodHabits)}</StatusBadge>
                                    <StatusBadge tone="slate">{labelize(profile.sleepSchedule)}</StatusBadge>
                                    <StatusBadge tone="slate">{labelize(profile.cleanliness)}</StatusBadge>
                                    <StatusBadge tone="slate">Smoke: {labelize(profile.smoking)}</StatusBadge>
                                </div>

                                <div className="mt-3.5 pt-3 border-t border-[#262622] flex items-center justify-between text-xs">
                                    <span className="text-[#8a857c]">Budget</span>
                                    <span className="font-mono text-[#f2f0ec] tabular-nums">
                                        {formatINR(profile.rentBudgetMin)} – {formatINR(profile.rentBudgetMax)}
                                    </span>
                                </div>

                                <div className="mt-auto pt-4 flex gap-2">
                                    <button
                                        onClick={() => setCompareProfile(profile)}
                                        className="btn-secondary flex-1 py-2 rounded-lg text-xs inline-flex items-center justify-center gap-1.5"
                                    >
                                        <GitCompare className="w-3.5 h-3.5" />
                                        Compare
                                    </button>
                                    {isSelf ? (
                                        <Link
                                            to="/profile/create"
                                            className="btn-primary flex-1 py-2 rounded-lg text-xs inline-flex items-center justify-center"
                                        >
                                            Edit profile
                                        </Link>
                                    ) : (
                                        <button
                                            onClick={() => handleRequestClick(profile)}
                                            className="btn-primary flex-1 py-2 rounded-lg text-xs inline-flex items-center justify-center gap-1.5"
                                        >
                                            <Send className="w-3.5 h-3.5" />
                                            Request
                                        </button>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Profile Required Modal */}
            <AnimatedModal
                open={profileRequiredOpen}
                onClose={() => setProfileRequiredOpen(false)}
                title="Create your profile first"
                subtitle="So both sides can review habits & background"
                maxWidth="max-w-sm"
            >
                <p className="text-xs text-[#b5b0a7] leading-relaxed">
                    Before sending a roommate request, please fill in your roommate profile (profession, education, food habits, lifestyle, smoking/drinking, sleep schedule, cleanliness, and budget). The other person will be able to see it before deciding to accept.
                </p>
                <div className="flex justify-end gap-2 mt-5">
                    <button
                        onClick={() => setProfileRequiredOpen(false)}
                        className="btn-secondary px-4 py-2 rounded-lg text-xs"
                    >
                        Cancel
                    </button>
                    <Link
                        to={pendingRoomId ? `/profile/create?roomId=${pendingRoomId}` : "/profile/create"}
                        className="btn-primary px-4 py-2 rounded-lg text-xs"
                    >
                        Create profile
                    </Link>
                </div>
            </AnimatedModal>

            {/* Compare Modal */}
            <AnimatedModal
                open={!!compareProfile}
                onClose={() => setCompareProfile(null)}
                title={compareProfile ? `Compare with ${compareProfile.name}` : "Compare"}
                subtitle="Habits, background & budget"
                maxWidth="max-w-xl"
            >
                {compareProfile && (
                    <div className="space-y-3">
                        <div className="grid grid-cols-3 gap-2 text-[11px] font-medium text-[#8a857c] pb-2 border-b border-[#2c2c28]">
                            <span>Field</span>
                            <span>You</span>
                            <span className="text-[#c96f4a]">{compareProfile.name}</span>
                        </div>
                        {[
                            { label: "Age / Gender", mine: myProfile ? `${myProfile.age} / ${labelize(myProfile.gender)}` : "—", them: `${compareProfile.age} / ${labelize(compareProfile.gender)}` },
                            { label: "Profession", mine: myProfile?.profession || "—", them: `${compareProfile.profession} (${compareProfile.organization})` },
                            { label: "Education", mine: myProfile?.education || "—", them: compareProfile.education },
                            { label: "Religion / Caste", mine: myProfile ? `${myProfile.religion || "—"} / ${myProfile.caste || "—"}` : "—", them: `${compareProfile.religion || "—"} / ${compareProfile.caste || "—"}` },
                            { label: "Languages", mine: myProfile?.languages?.join(", ") || "—", them: compareProfile.languages?.join(", ") || "—" },
                            { label: "Food Habits", mine: myProfile ? labelize(myProfile.foodHabits) : "—", them: labelize(compareProfile.foodHabits) },
                            { label: "Lifestyle", mine: myProfile ? labelize(myProfile.lifestyle) : "—", them: labelize(compareProfile.lifestyle) },
                            { label: "Smoking", mine: myProfile ? labelize(myProfile.smoking) : "—", them: labelize(compareProfile.smoking) },
                            { label: "Drinking", mine: myProfile ? labelize(myProfile.drinking) : "—", them: labelize(compareProfile.drinking) },
                            { label: "Sleep Schedule", mine: myProfile ? labelize(myProfile.sleepSchedule) : "—", them: labelize(compareProfile.sleepSchedule) },
                            { label: "Cleanliness", mine: myProfile ? labelize(myProfile.cleanliness) : "—", them: labelize(compareProfile.cleanliness) },
                            { label: "Rent Budget", mine: myProfile ? `${formatINR(myProfile.rentBudgetMin)}–${formatINR(myProfile.rentBudgetMax)}` : "—", them: `${formatINR(compareProfile.rentBudgetMin)}–${formatINR(compareProfile.rentBudgetMax)}` },
                            { label: "Deposit Budget", mine: myProfile ? formatINR(myProfile.depositBudget) : "—", them: formatINR(compareProfile.depositBudget) }
                        ].map((row) => {
                            const same = myProfile && row.mine.toLowerCase() === row.them.toLowerCase();
                            return (
                                <div key={row.label} className="grid grid-cols-3 gap-2 text-xs py-1.5 border-b border-[#252521] items-center">
                                    <span className="text-[#8a857c]">{row.label}</span>
                                    <span className="text-[#d6d2c9]">{row.mine}</span>
                                    <span className="text-[#f2f0ec] flex items-center gap-1">
                                        {row.them}
                                        {same && <CheckCircle2 className="w-3 h-3 text-[#8ac29d] shrink-0" />}
                                    </span>
                                </div>
                            );
                        })}
                        {compareProfile.bio && (
                            <p className="text-xs text-[#b5b0a7] pt-2">
                                <span className="text-[#8a857c] font-medium">Bio: </span>
                                {compareProfile.bio}
                            </p>
                        )}
                    </div>
                )}
            </AnimatedModal>

            {/* Send Request Modal */}
            <AnimatedModal
                open={!!requestTarget}
                onClose={() => setRequestTarget(null)}
                title={requestTarget ? `Request ${requestTarget.name}` : "Send Request"}
                subtitle="Your saved profile will be shared with them automatically"
                maxWidth="max-w-md"
            >
                <div className="space-y-4">
                    <textarea
                        rows={4}
                        value={requestMessage}
                        onChange={(e) => setRequestMessage(e.target.value)}
                        placeholder="Add a short intro message..."
                        className="input-dark resize-none"
                    />
                    <div className="flex justify-end gap-2">
                        <button
                            onClick={() => setRequestTarget(null)}
                            className="btn-secondary px-4 py-2 rounded-lg text-xs"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={sendRequest}
                            disabled={sending}
                            className="btn-primary px-5 py-2 rounded-lg text-xs inline-flex items-center gap-1.5"
                        >
                            {sending && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                            Send request
                        </button>
                    </div>
                </div>
            </AnimatedModal>
        </PageTransition>
    );
}
