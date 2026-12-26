import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MapPin, ArrowRight } from "lucide-react";
import { api } from "../services/api";
import { formatINR, labelize } from "../utils/format";
import { PageTransition } from "../components/ui/MotionPrimitives";
import type { Room } from "../types";

export default function HomePage() {
    const [rooms, setRooms] = useState<Room[]>([]);

    useEffect(() => {
        api.get("/rooms")
            .then(({ data }) => setRooms((data.data || []).slice(0, 6)))
            .catch(() => setRooms([]));
    }, []);

    return (
        <PageTransition>
            {/* Simple, honest hero */}
            <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-14 sm:pt-20 pb-12 border-b border-[#242421]">
                <div className="max-w-2xl">
                    <h1 className="text-3xl sm:text-4xl font-semibold text-[#f2f0ec] leading-tight">
                        Find a room, match with compatible roommates, and manage shared living in one place.
                    </h1>
                    <p className="mt-4 text-sm text-[#9e9990] leading-relaxed">
                        Browse rooms by city, locality, and budget. Compare habits before connecting.
                        Once a roommate request is accepted, manage your shopping list, expenses, and reminders together.
                    </p>
                    <div className="mt-7 flex flex-wrap gap-3">
                        <Link
                            to="/rooms"
                            className="btn-primary px-5 py-2.5 rounded-lg text-sm inline-flex items-center gap-2"
                        >
                            Find a Room
                            <ArrowRight className="w-4 h-4" />
                        </Link>
                        <Link
                            to="/add-room"
                            className="btn-secondary px-5 py-2.5 rounded-lg text-sm inline-flex items-center"
                        >
                            List a Room
                        </Link>
                    </div>
                </div>
            </section>

            {/* Simple 3-step summary */}
            <section className="max-w-6xl mx-auto px-4 sm:px-6 py-10 border-b border-[#242421]">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    <div>
                        <p className="text-xs font-mono text-[#c96f4a] mb-1.5">01</p>
                        <h2 className="text-sm font-semibold text-[#f2f0ec]">Browse or List</h2>
                        <p className="text-xs text-[#9e9990] mt-1 leading-relaxed">
                            Search rooms with map locations and filters, or post your property or shared space.
                        </p>
                    </div>
                    <div>
                        <p className="text-xs font-mono text-[#c96f4a] mb-1.5">02</p>
                        <h2 className="text-sm font-semibold text-[#f2f0ec]">Match Roommates</h2>
                        <p className="text-xs text-[#9e9990] mt-1 leading-relaxed">
                            Create your profile so both people can review habits, background, and budget before accepting.
                        </p>
                    </div>
                    <div>
                        <p className="text-xs font-mono text-[#c96f4a] mb-1.5">03</p>
                        <h2 className="text-sm font-semibold text-[#f2f0ec]">Manage Household</h2>
                        <p className="text-xs text-[#9e9990] mt-1 leading-relaxed">
                            Use the shared shopping list, Split Now or Split Later expenses, settlements, and reminders.
                        </p>
                    </div>
                </div>
            </section>

            {/* Available rooms */}
            {rooms.length > 0 && (
                <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
                    <div className="flex items-center justify-between gap-4 mb-6">
                        <h2 className="text-lg font-semibold text-[#f2f0ec]">Available Rooms</h2>
                        <Link
                            to="/rooms"
                            className="text-xs text-[#c96f4a] hover:text-[#e09370] transition"
                        >
                            View all →
                        </Link>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                        {rooms.map((room) => (
                            <Link
                                key={room._id}
                                to={`/rooms/${room._id}`}
                                className="bg-[#181817] border border-[#2c2c28] hover:border-[#42413b] rounded-xl overflow-hidden transition group flex flex-col"
                            >
                                <div className="h-44 overflow-hidden bg-[#20201e]">
                                    <img
                                        src={
                                            room.images?.[0] ||
                                            "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800&q=80"
                                        }
                                        alt={room.title}
                                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                                    />
                                </div>
                                <div className="p-4 flex-1 flex flex-col">
                                    <h3 className="text-sm font-medium text-[#f2f0ec] line-clamp-1">
                                        {room.title}
                                    </h3>
                                    <p className="text-xs text-[#9e9990] flex items-center gap-1 mt-1">
                                        <MapPin className="w-3 h-3 text-[#c96f4a] shrink-0" />
                                        {room.locality}, {room.city}
                                    </p>
                                    <div className="mt-3 pt-3 border-t border-[#262622] flex items-center justify-between text-xs">
                                        <span className="font-mono font-medium text-[#f2f0ec] tabular-nums">
                                            {formatINR(room.rent)}/mo
                                        </span>
                                        <span className="text-[#9e9990]">
                                            {labelize(room.roomType)} · {labelize(room.furnishing)}
                                        </span>
                                    </div>
                                </div>
                            </Link>
                        ))}
                    </div>
                </section>
            )}
        </PageTransition>
    );
}
