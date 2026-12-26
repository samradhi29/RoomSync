import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
    Search,
    SlidersHorizontal,
    MapPin,
    PlusCircle,
    Users,
    ArrowUpRight,
    Sparkles,
    RotateCcw
} from "lucide-react";
import { api, getErrorMessage } from "../services/api";
import { formatINR, labelize } from "../utils/format";
import { PageTransition, SkeletonCard, StatusBadge } from "../components/ui/MotionPrimitives";
import type { Room } from "../types";

export default function RoomsPage() {
    const [rooms, setRooms] = useState<Room[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [showFilters, setShowFilters] = useState(true);

    const [search, setSearch] = useState("");
    const [city, setCity] = useState("");
    const [locality, setLocality] = useState("");
    const [minRent, setMinRent] = useState("");
    const [maxRent, setMaxRent] = useState("");
    const [roomType, setRoomType] = useState("all");
    const [furnishing, setFurnishing] = useState("all");
    const [listingKind, setListingKind] = useState("all");
    const [sort, setSort] = useState("newest");

    const fetchRooms = async () => {
        setLoading(true);
        setError("");
        try {
            const params: Record<string, string> = {};
            if (search.trim()) params.search = search.trim();
            if (city.trim()) params.city = city.trim();
            if (locality.trim()) params.locality = locality.trim();
            if (minRent) params.minRent = minRent;
            if (maxRent) params.maxRent = maxRent;
            if (roomType !== "all") params.roomType = roomType;
            if (furnishing !== "all") params.furnishing = furnishing;
            if (listingKind !== "all") params.listingKind = listingKind;
            if (sort) params.sort = sort;

            const { data } = await api.get("/rooms", { params });
            setRooms(data.data || []);
        } catch (err) {
            setError(getErrorMessage(err, "Failed to load rooms"));
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const timer = setTimeout(() => {
            void fetchRooms();
        }, 250);
        return () => clearTimeout(timer);
    }, [search, city, locality, minRent, maxRent, roomType, furnishing, listingKind, sort]);

    const resetFilters = () => {
        setSearch("");
        setCity("");
        setLocality("");
        setMinRent("");
        setMaxRent("");
        setRoomType("all");
        setFurnishing("all");
        setListingKind("all");
        setSort("newest");
    };

    return (
        <PageTransition className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
                <div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#c96f4a] mb-2">
                        <Sparkles className="w-3.5 h-3.5" />
                        Find a Room
                    </div>
                    <h1 className="text-2xl font-semibold text-[#f2f0ec]">
                        Discover your next <span className="text-gradient">space</span>
                    </h1>
                    <p className="text-[#9e9990] mt-1.5 text-sm sm:text-base">
                        Search by locality and budget, inspect amenities & map pins, then book or find roommates.
                    </p>
                </div>
                <Link
                    to="/add-room"
                    className="btn-primary px-5 py-3 rounded-xl text-sm flex items-center gap-2 self-start md:self-auto"
                >
                    <PlusCircle className="w-4 h-4" />
                    List a Room
                </Link>
            </div>

            {/* Search & Filter Panel */}
            <div className="glass-strong rounded-xl p-4 sm:p-5 border border-[#2c2c28] mb-8">
                <div className="flex flex-col sm:flex-row gap-3">
                    <div className="relative flex-1">
                        <Search className="w-4 h-4 text-[#9e9990] absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Search locality, title, or amenity (e.g. Indiranagar, WiFi, balcony)..."
                            className="input-dark pl-10"
                        />
                    </div>
                    <button
                        onClick={() => setShowFilters((s) => !s)}
                        className="btn-secondary px-4 py-2.5 rounded-xl text-sm flex items-center justify-center gap-2 shrink-0"
                    >
                        <SlidersHorizontal className="w-4 h-4 text-[#c96f4a]" />
                        Filters
                    </button>
                    <button
                        onClick={resetFilters}
                        className="btn-secondary px-4 py-2.5 rounded-xl text-sm flex items-center justify-center gap-2 shrink-0"
                        title="Reset filters"
                    >
                        <RotateCcw className="w-4 h-4" />
                    </button>
                </div>

                <AnimatePresence initial={false}>
                    {showFilters && (
                        <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            className="overflow-hidden"
                        >
                            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3 pt-4 mt-4 border-t border-[#262622]">
                                <input
                                    value={city}
                                    onChange={(e) => setCity(e.target.value)}
                                    placeholder="City"
                                    className="input-dark text-sm"
                                />
                                <input
                                    value={locality}
                                    onChange={(e) => setLocality(e.target.value)}
                                    placeholder="Locality"
                                    className="input-dark text-sm"
                                />
                                <input
                                    type="number"
                                    value={minRent}
                                    onChange={(e) => setMinRent(e.target.value)}
                                    placeholder="Min ₹"
                                    className="input-dark text-sm"
                                />
                                <input
                                    type="number"
                                    value={maxRent}
                                    onChange={(e) => setMaxRent(e.target.value)}
                                    placeholder="Max ₹"
                                    className="input-dark text-sm"
                                />
                                <select
                                    value={roomType}
                                    onChange={(e) => setRoomType(e.target.value)}
                                    className="input-dark text-sm"
                                >
                                    <option value="all">All Types</option>
                                    <option value="private">Private</option>
                                    <option value="single">Single</option>
                                    <option value="shared">Shared</option>
                                </select>
                                <select
                                    value={furnishing}
                                    onChange={(e) => setFurnishing(e.target.value)}
                                    className="input-dark text-sm"
                                >
                                    <option value="all">Any Furnishing</option>
                                    <option value="furnished">Furnished</option>
                                    <option value="semi-furnished">Semi-Furnished</option>
                                    <option value="unfurnished">Unfurnished</option>
                                </select>
                                <select
                                    value={sort}
                                    onChange={(e) => setSort(e.target.value)}
                                    className="input-dark text-sm"
                                >
                                    <option value="newest">Newest</option>
                                    <option value="rent-asc">Rent: Low → High</option>
                                    <option value="rent-desc">Rent: High → Low</option>
                                </select>
                            </div>

                            <div className="flex flex-wrap gap-2 mt-3">
                                {[
                                    { value: "all", label: "All Listings" },
                                    { value: "owner", label: "Property Owners" },
                                    { value: "shared", label: "Shared Spaces" }
                                ].map((pill) => (
                                    <button
                                        key={pill.value}
                                        onClick={() => setListingKind(pill.value)}
                                        className={`px-3 py-1 rounded-full text-xs font-medium border transition ${
                                            listingKind === pill.value
                                                ? "bg-[#c96f4a]/18 text-[#f2f0ec] border-[#c96f4a]/50"
                                                : "bg-[#1b1b19] text-[#9e9990] border-[#262622] hover:text-[#f2f0ec]"
                                        }`}
                                    >
                                        {pill.label}
                                    </button>
                                ))}
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {error && (
                <div className="mb-6 glass rounded-xl p-5 border border-[#c96f4a]/40 text-sm text-[#e5e1d8]">
                    {error}
                </div>
            )}

            {/* Results meta */}
            {!loading && !error && (
                <p className="text-sm text-[#9e9990] mb-5">
                    Showing <span className="text-[#f2f0ec] font-semibold">{rooms.length}</span>{" "}
                    available {rooms.length === 1 ? "property" : "properties"}
                </p>
            )}

            {/* Room Grid */}
            {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {[1, 2, 3, 4, 5, 6].map((i) => (
                        <SkeletonCard key={i} />
                    ))}
                </div>
            ) : rooms.length === 0 ? (
                <div className="glass-strong rounded-xl p-12 text-center border border-[#262622]">
                    <Search className="w-10 h-10 text-[#76716a] mx-auto mb-3" />
                    <h3 className="text-lg font-semibold text-[#f2f0ec]">No matching rooms found</h3>
                    <p className="text-sm text-[#9e9990] mt-1">
                        Try clearing filters, expanding your budget, or listing a room yourself.
                    </p>
                    <div className="flex justify-center gap-3 mt-6">
                        <button onClick={resetFilters} className="btn-secondary px-5 py-2.5 rounded-xl text-sm">
                            Reset Filters
                        </button>
                        <Link to="/add-room" className="btn-primary px-5 py-2.5 rounded-xl text-sm">
                            List a Room
                        </Link>
                    </div>
                </div>
            ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {rooms.map((room, idx) => (
                        <motion.div
                            key={room._id}
                            initial={{ opacity: 0, y: 18 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.35, delay: Math.min(idx * 0.05, 0.3) }}
                            className="glass-card rounded-xl overflow-hidden flex flex-col group"
                        >
                            <Link to={`/rooms/${room._id}`} className="relative h-52 overflow-hidden bg-[#20201e]">
                                <img
                                    src={
                                        room.images?.[0] ||
                                        "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800&q=80"
                                    }
                                    alt={room.title}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-[#111110]/85 via-transparent to-transparent" />
                                <div className="absolute top-3 left-3 flex gap-1.5">
                                    <StatusBadge tone="violet">{labelize(room.roomType)}</StatusBadge>
                                    {room.listingKind === "shared" && (
                                        <StatusBadge tone="cyan">Shared Flat</StatusBadge>
                                    )}
                                </div>
                                <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between">
                                    <div>
                                        <span className="font-mono font-bold text-xl text-[#f2f0ec] tabular-nums">
                                            {formatINR(room.rent)}
                                        </span>
                                        <span className="text-xs text-[#c9c4bc]">/month</span>
                                    </div>
                                    <span className="text-xs text-[#c9c4bc]">
                                        Deposit {formatINR(room.deposit)}
                                    </span>
                                </div>
                            </Link>

                            <div className="p-5 flex-1 flex flex-col">
                                <Link
                                    to={`/rooms/${room._id}`}
                                    className="font-bold text-[#f2f0ec] group-hover:text-[#c96f4a] transition line-clamp-1"
                                >
                                    {room.title}
                                </Link>
                                <div className="flex items-center gap-1.5 text-xs text-[#9e9990] mt-1">
                                    <MapPin className="w-3.5 h-3.5 text-[#c96f4a] shrink-0" />
                                    <span className="truncate">
                                        {room.locality}, {room.city}
                                    </span>
                                </div>

                                <div className="flex flex-wrap gap-1.5 mt-3.5">
                                    <span className="px-2.5 py-0.5 rounded-full text-[11px] bg-[#1f1f1c] border border-[#262622] text-[#c9c4bc]">
                                        {labelize(room.furnishing)}
                                    </span>
                                    {(room.amenities || []).slice(0, 3).map((a) => (
                                        <span
                                            key={a}
                                            className="px-2.5 py-0.5 rounded-full text-[11px] bg-[#1f1f1c] border border-[#262622] text-[#c9c4bc]"
                                        >
                                            {a}
                                        </span>
                                    ))}
                                </div>

                                <div className="mt-auto pt-4 flex items-center gap-2">
                                    <Link
                                        to={`/rooms/${room._id}`}
                                        className="btn-primary flex-1 py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5"
                                    >
                                        View & Book
                                        <ArrowUpRight className="w-3.5 h-3.5" />
                                    </Link>
                                    <Link
                                        to={`/roommates?roomId=${room._id}&city=${encodeURIComponent(room.city)}`}
                                        className="btn-secondary px-3 py-2.5 rounded-xl text-xs flex items-center gap-1.5"
                                        title="Find roommates for this room"
                                    >
                                        <Users className="w-3.5 h-3.5 text-[#c96f4a]" />
                                        Match
                                    </Link>
                                </div>
                            </div>
                        </motion.div>
                    ))}
                </div>
            )}
        </PageTransition>
    );
}
