import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
    ArrowLeft,
    MapPin,
    Calendar,
    Home,
    Users,
    CheckCircle2,
    Shield,
    Sparkles,
    Loader2
} from "lucide-react";
import { api, getErrorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { formatDate, formatINR, getInitials, labelize } from "../utils/format";
import {
    AnimatedModal,
    DarkMapEmbed,
    PageTransition,
    StatusBadge
} from "../components/ui/MotionPrimitives";
import type { Room, RoommateProfile, User } from "../types";

export default function RoomDetailsPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { isAuthenticated } = useAuth();
    const { toast } = useToast();

    const [room, setRoom] = useState<Room | null>(null);
    const [profiles, setProfiles] = useState<RoommateProfile[]>([]);
    const [activeImg, setActiveImg] = useState(0);
    const [loading, setLoading] = useState(true);
    const [bookOpen, setBookOpen] = useState(false);
    const [moveInDate, setMoveInDate] = useState(
        new Date(Date.now() + 1000 * 60 * 60 * 24 * 7).toISOString().split("T")[0]
    );
    const [bookMessage, setBookMessage] = useState("");
    const [booking, setBooking] = useState(false);

    useEffect(() => {
        if (!id) return;
        setLoading(true);
        Promise.all([
            api.get(`/rooms/${id}`),
            api.get("/profiles", { params: { roomId: id } }).catch(() => ({ data: { data: [] } }))
        ])
            .then(([roomRes, profRes]) => {
                setRoom(roomRes.data.data);
                setProfiles(profRes.data.data || []);
            })
            .catch((err) => toast(getErrorMessage(err, "Failed to load room"), "error"))
            .finally(() => setLoading(false));
    }, [id]);

    const handleBook = async (e: FormEvent) => {
        e.preventDefault();
        if (!isAuthenticated) {
            navigate("/login", { state: { from: `/rooms/${id}` } });
            return;
        }
        setBooking(true);
        try {
            await api.post("/rooms/bookings", {
                roomId: id,
                moveInDate,
                message: bookMessage
            });
            toast("Booking request sent to the property owner!", "success");
            setBookOpen(false);
            setBookMessage("");
        } catch (err) {
            toast(getErrorMessage(err, "Could not send booking request"), "error");
        } finally {
            setBooking(false);
        }
    };

    if (loading) {
        return (
            <div className="max-w-6xl mx-auto px-4 py-20 text-center">
                <Loader2 className="w-6 h-6 animate-spin text-[#c96f4a] mx-auto" />
            </div>
        );
    }

    if (!room) {
        return (
            <div className="max-w-3xl mx-auto px-4 py-20 text-center">
                <h2 className="text-2xl font-bold text-[#f7f5f0]">Room not found</h2>
                <Link to="/rooms" className="btn-primary inline-flex mt-6 px-6 py-3 rounded-xl text-sm">
                    Back to Rooms
                </Link>
            </div>
        );
    }

    const images =
        room.images && room.images.length > 0
            ? room.images
            : ["https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=1200&q=80"];
    const owner = typeof room.owner === "object" ? (room.owner as User) : null;

    return (
        <PageTransition className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <Link
                to="/rooms"
                className="inline-flex items-center gap-2 text-sm text-[#c8c2b7] hover:text-[#f7f5f0] mb-6 transition"
            >
                <ArrowLeft className="w-4 h-4" /> Back to Explore Rooms
            </Link>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Main Column */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Gallery */}
                    <div className="space-y-3">
                        <motion.div
                            key={activeImg}
                            initial={{ opacity: 0.4, scale: 0.99 }}
                            animate={{ opacity: 1, scale: 1 }}
                            className="relative h-72 sm:h-96 rounded-2xl overflow-hidden border border-[#33322c]"
                        >
                            <img
                                src={images[activeImg]}
                                alt={room.title}
                                className="w-full h-full object-cover"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-[#111110]/70 via-transparent to-transparent" />
                            <div className="absolute top-4 left-4 flex flex-wrap gap-2">
                                <StatusBadge tone="violet">{labelize(room.roomType)}</StatusBadge>
                                <StatusBadge tone="cyan">{labelize(room.furnishing)}</StatusBadge>
                                {room.listingKind === "shared" && (
                                    <StatusBadge tone="emerald">Shared Space</StatusBadge>
                                )}
                            </div>
                        </motion.div>

                        {images.length > 1 && (
                            <div className="flex gap-3 overflow-x-auto pb-1">
                                {images.map((img, i) => (
                                    <button
                                        key={img}
                                        onClick={() => setActiveImg(i)}
                                        className={`h-20 w-28 shrink-0 rounded-2xl overflow-hidden border-2 transition ${
                                            i === activeImg
                                                ? "border-[#c96f4a] scale-[1.02]"
                                                : "border-transparent opacity-60 hover:opacity-100"
                                        }`}
                                    >
                                        <img src={img} alt="" className="w-full h-full object-cover" />
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Details Card */}
                    <div className="glass-strong rounded-2xl p-6 sm:p-8 border border-[#33322c]">
                        <h1 className="text-xl sm:text-2xl font-semibold text-[#f7f5f0]">{room.title}</h1>
                        <div className="flex items-center gap-2 text-[#c9c4bc] text-sm mt-2">
                            <MapPin className="w-4 h-4 text-[#c96f4a]" />
                            {room.address || `${room.locality}, ${room.city}`}
                        </div>

                        <p className="text-[#c9c4bc] text-sm sm:text-base leading-relaxed mt-5">
                            {room.description}
                        </p>

                        {/* Specs grid */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6">
                            {[
                                { label: "Room Type", value: labelize(room.roomType), icon: Home },
                                {
                                    label: "Available From",
                                    value: formatDate(room.availableFrom),
                                    icon: Calendar
                                },
                                { label: "Capacity", value: `${room.capacity || 2} people`, icon: Users },
                                {
                                    label: "Gender Pref",
                                    value: labelize(room.genderPreference || "any"),
                                    icon: Shield
                                }
                            ].map((spec) => (
                                <div key={spec.label} className="glass rounded-xl p-3.5">
                                    <spec.icon className="w-4 h-4 text-[#c96f4a] mb-1.5" />
                                    <p className="text-xs text-[#c8c2b7]">{spec.label}</p>
                                    <p className="text-sm font-semibold text-[#f7f5f0] mt-0.5">{spec.value}</p>
                                </div>
                            ))}
                        </div>

                        {/* Amenities */}
                        <div className="mt-7">
                            <h3 className="text-sm font-semibold text-[#f7f5f0] uppercase tracking-wider mb-3">
                                Amenities & Facilities
                            </h3>
                            <div className="flex flex-wrap gap-2">
                                {(room.amenities || []).length === 0 ? (
                                    <span className="text-sm text-[#c8c2b7]">No amenities listed</span>
                                ) : (
                                    room.amenities.map((a) => (
                                        <span
                                            key={a}
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1f1f1c] border border-[#33322c] text-xs font-semibold text-[#e5e1d8]"
                                        >
                                            <CheckCircle2 className="w-3.5 h-3.5 text-[#8ac29d]" />
                                            {a}
                                        </span>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Map Pin Location */}
                    <div className="glass-strong rounded-2xl p-6 border border-[#33322c]">
                        <h3 className="text-lg font-bold text-[#f7f5f0] mb-3 flex items-center gap-2">
                            <MapPin className="w-5 h-5 text-[#c96f4a]" />
                            Map Location
                        </h3>
                        <DarkMapEmbed
                            lat={room.location?.lat ?? 12.9352}
                            lng={room.location?.lng ?? 77.6245}
                            label={`${room.locality}, ${room.city}`}
                            heightClass="h-72"
                        />
                    </div>

                    {/* People looking for roommates here */}
                    <div className="glass-strong rounded-2xl p-6 border border-[#33322c]">
                        <div className="flex items-center justify-between gap-3 mb-4">
                            <div>
                                <h3 className="text-lg font-bold text-[#f7f5f0]">
                                    Roommates interested in this property
                                </h3>
                                <p className="text-xs text-[#c8c2b7] mt-0.5">
                                    {profiles.length} linked profile{profiles.length === 1 ? "" : "s"}
                                </p>
                            </div>
                            <Link
                                to={`/roommates?roomId=${room._id}&city=${encodeURIComponent(room.city)}`}
                                className="text-xs text-[#c96f4a] hover:text-[#f7f5f0] font-medium"
                            >
                                Explore all →
                            </Link>
                        </div>
                        {profiles.length === 0 ? (
                            <div className="glass rounded-2xl p-5 text-sm text-[#c8c2b7] flex items-center justify-between gap-4">
                                <span>Be the first to link your roommate profile to this space!</span>
                                <Link
                                    to={`/profile/create?roomId=${room._id}&city=${encodeURIComponent(room.city)}&locality=${encodeURIComponent(room.locality)}`}
                                    className="btn-secondary px-4 py-2 rounded-xl text-xs whitespace-nowrap"
                                >
                                    Create Profile
                                </Link>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                {profiles.map((p) => (
                                    <Link
                                        key={p._id}
                                        to={`/roommates?roomId=${room._id}`}
                                        className="glass rounded-xl p-4 hover:border-[#c96f4a]/40 transition flex items-center gap-3"
                                    >
                                        <div className="w-10 h-10 rounded-xl bg-[#c96f4a] flex items-center justify-center font-bold text-sm text-[#f7f5f0] shrink-0">
                                            {getInitials(p.name)}
                                        </div>
                                        <div className="min-w-0">
                                            <p className="font-semibold text-[#f7f5f0] text-sm truncate">
                                                {p.name}, {p.age}
                                            </p>
                                            <p className="text-xs text-[#c8c2b7] truncate">
                                                {p.profession} · {labelize(p.foodHabits)} · {labelize(p.sleepSchedule)}
                                            </p>
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Sticky Action Sidebar */}
                <div className="space-y-5">
                    <div className="glass-strong rounded-2xl p-6 border border-[#33322c] sticky top-24">
                        <div className="flex items-baseline justify-between">
                            <div>
                                <p className="text-xs text-[#c8c2b7]">Monthly Rent</p>
                                <p className="font-mono text-2xl font-semibold text-[#f7f5f0] tabular-nums mt-0.5">
                                    {formatINR(room.rent)}
                                </p>
                            </div>
                            <div className="text-right">
                                <p className="text-xs text-[#c8c2b7]">Deposit</p>
                                <p className="font-mono text-lg font-semibold text-[#c96f4a] tabular-nums mt-0.5">
                                    {formatINR(room.deposit)}
                                </p>
                            </div>
                        </div>

                        {/* The TWO Core Options */}
                        <div className="space-y-3 mt-6">
                            <button
                                onClick={() => {
                                    if (!isAuthenticated) {
                                        navigate("/login", { state: { from: `/rooms/${id}` } });
                                        return;
                                    }
                                    setBookOpen(true);
                                }}
                                className="btn-primary w-full py-3.5 rounded-xl text-sm flex items-center justify-center gap-2"
                            >
                                <Home className="w-4 h-4" />
                                Book Property
                            </button>

                            <Link
                                to={`/profile/create?roomId=${room._id}&city=${encodeURIComponent(room.city)}&locality=${encodeURIComponent(room.locality)}`}
                                className="btn-secondary w-full py-3.5 rounded-xl text-sm flex items-center justify-center gap-2 border-[#33322c] text-[#e5e1d8] hover:bg-[#1f1f1c]"
                            >
                                <Users className="w-4 h-4 text-[#c96f4a]" />
                                Find Roommate
                            </Link>
                        </div>

                        <p className="text-xs text-[#c8c2b7] text-center mt-3 leading-relaxed">
                            Choosing <span className="text-[#c96f4a]">Find Roommate</span> links your
                            detailed lifestyle profile directly to this property so compatible people
                            can discover you and form a shared group.
                        </p>

                        {owner && (
                            <div className="mt-6 pt-5 border-t border-[#262622] flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-[#2a2925] flex items-center justify-center font-bold text-sm text-[#f7f5f0]">
                                    {getInitials(owner.name)}
                                </div>
                                <div className="min-w-0">
                                    <p className="text-xs text-[#c8c2b7]">Listed by</p>
                                    <p className="text-sm font-semibold text-[#f7f5f0] truncate">
                                        {owner.name}
                                    </p>
                                </div>
                            </div>
                        )}

                        <div className="mt-5 p-3.5 rounded-xl bg-[#c96f4a]/10 border border-[#33322c] flex items-start gap-2.5 text-xs text-[#f7f5f0]">
                            <Sparkles className="w-4 h-4 text-[#c96f4a] shrink-0 mt-0.5" />
                            <span>
                                Once you match with a roommate here, you get a shared Shopping List,
                                Splitwise-style Expense Dashboard & Reminders automatically.
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Book Property Modal */}
            <AnimatedModal
                open={bookOpen}
                onClose={() => setBookOpen(false)}
                title="Book Property"
                subtitle={`Request to book ${room.title}`}
            >
                <form onSubmit={handleBook} className="space-y-4">
                    <div>
                        <label className="text-xs font-semibold text-[#c9c4bc] mb-1.5 block">
                            Preferred Move-in Date
                        </label>
                        <input
                            type="date"
                            required
                            value={moveInDate}
                            onChange={(e) => setMoveInDate(e.target.value)}
                            className="input-dark"
                        />
                    </div>
                    <div>
                        <label className="text-xs font-semibold text-[#c9c4bc] mb-1.5 block">
                            Intro Message to Owner
                        </label>
                        <textarea
                            rows={4}
                            value={bookMessage}
                            onChange={(e) => setBookMessage(e.target.value)}
                            placeholder="Share a quick intro about your occupation, stay duration, or when you'd like to visit..."
                            className="input-dark resize-none"
                        />
                    </div>
                    <div className="flex justify-end gap-2 pt-2">
                        <button
                            type="button"
                            onClick={() => setBookOpen(false)}
                            className="btn-secondary px-5 py-2.5 rounded-xl text-sm"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={booking}
                            className="btn-primary px-6 py-2.5 rounded-xl text-sm flex items-center gap-2"
                        >
                            {booking && <Loader2 className="w-4 h-4 animate-spin" />}
                            Send Booking Request
                        </button>
                    </div>
                </form>
            </AnimatedModal>
        </PageTransition>
    );
}
