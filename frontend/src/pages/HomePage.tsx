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
            <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-16 sm:pt-24 pb-14 border-b border-[#2c2c27]">
                <div className="max-w-2xl">
                    <h1 className="text-3xl sm:text-5xl font-bold text-[#f7f5f0] leading-[1.12]">
                        Find rooms. Match roommates.{" "}
                        <span className="text-[#c96f4a]">Live sorted.</span>
                    </h1>
                    <p className="mt-4 text-base text-[#c2bcb2] leading-relaxed max-w-xl">
                        Search verified listings, compare roommate habits, and manage shared shopping,
                        expenses, and reminders in one place.
                    </p>
                    <div className="mt-8 flex flex-wrap gap-3">
                        <Link
                            to="/rooms"
                            className="btn-primary px-6 py-3 rounded-xl text-sm inline-flex items-center gap-2"
                        >
                            Find a Room
                            <ArrowRight className="w-4 h-4" />
                        </Link>
                        <Link
                            to="/add-room"
                            className="btn-secondary px-6 py-3 rounded-xl text-sm inline-flex items-center"
                        >
                            List a Room
                        </Link>
                    </div>
                </div>
            </section>

            <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12 border-b border-[#2c2c27]">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {[
                        {
                            step: "01",
                            title: "Explore or List",
                            desc: "Filter by city, locality, and budget with map pins."
                        },
                        {
                            step: "02",
                            title: "Match Roommates",
                            desc: "Share habits and background before connecting."
                        },
                        {
                            step: "03",
                            title: "Run Your Flat",
                            desc: "Shared shopping list, bill splits, and reminders."
                        }
                    ].map((item) => (
                        <div
                            key={item.step}
                            className="bg-[#1a1a18] border border-[#33322c] rounded-xl p-5"
                        >
                            <span className="font-mono text-xs font-semibold text-[#c96f4a]">
                                {item.step}
                            </span>
                            <h2 className="text-base font-bold text-[#f7f5f0] mt-1.5">
                                {item.title}
                            </h2>
                            <p className="text-sm text-[#c2bcb2] mt-1">{item.desc}</p>
                        </div>
                    ))}
                </div>
            </section>

            {rooms.length > 0 && (
                <section className="max-w-6xl mx-auto px-4 sm:px-6 py-12">
                    <div className="flex items-center justify-between gap-4 mb-6">
                        <h2 className="text-xl font-bold text-[#f7f5f0]">Available Rooms</h2>
                        <Link
                            to="/rooms"
                            className="text-sm font-semibold text-[#c96f4a] hover:text-[#db825c] transition"
                        >
                            View all →
                        </Link>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                        {rooms.map((room) => (
                            <Link
                                key={room._id}
                                to={`/rooms/${room._id}`}
                                className="bg-[#1a1a18] border border-[#33322c] hover:border-[#524f46] rounded-xl overflow-hidden transition group flex flex-col"
                            >
                                <div className="relative h-48 overflow-hidden bg-[#22221f]">
                                    <img
                                        src={
                                            room.images?.[0] ||
                                            "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800&q=80"
                                        }
                                        alt={room.title}
                                        className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
                                    />
                                    <span className="absolute bottom-3 left-3 px-2.5 py-1 rounded-lg bg-[#111110]/90 border border-[#33322c] font-mono text-sm font-semibold text-[#f7f5f0] tabular-nums">
                                        {formatINR(room.rent)}/mo
                                    </span>
                                </div>
                                <div className="p-4 flex-1 flex flex-col">
                                    <h3 className="text-base font-bold text-[#f7f5f0] line-clamp-1">
                                        {room.title}
                                    </h3>
                                    <p className="text-sm text-[#c2bcb2] flex items-center gap-1.5 mt-1">
                                        <MapPin className="w-3.5 h-3.5 text-[#c96f4a] shrink-0" />
                                        {room.locality}, {room.city}
                                    </p>
                                    <div className="mt-3 pt-3 border-t border-[#2d2d28] flex items-center justify-between text-xs font-semibold text-[#c2bcb2]">
                                        <span>{labelize(room.roomType)}</span>
                                        <span>{labelize(room.furnishing)}</span>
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
