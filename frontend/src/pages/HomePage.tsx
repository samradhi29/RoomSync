import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { MapPin, ArrowRight } from "lucide-react";
import { api } from "../services/api";
import { formatINR, labelize } from "../utils/format";
import { PageTransition, RevealItem } from "../components/ui/MotionPrimitives";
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
            {/* Open, uncluttered Hero */}
            <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-20 sm:pt-28 pb-16">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-end">
                    <motion.div
                        initial={{ opacity: 0, y: 18 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                        className="lg:col-span-7"
                    >
                        <h1 className="text-4xl sm:text-5xl font-bold text-[#f7f4ee] leading-[1.12] tracking-tight">
                            Find rooms.
                            <br />
                            Match roommates.{" "}
                            <span className="text-[#c96f4a] border-b-2 border-[#c96f4a]/70 pb-0.5">
                                Live sorted.
                            </span>
                        </h1>
                        <p className="mt-6 text-base text-[#c2bbb0] leading-relaxed max-w-lg">
                            Search verified listings, compare habits before connecting, and manage
                            shared shopping, expenses, and reminders together.
                        </p>
                        <div className="mt-9 flex flex-wrap items-center gap-4">
                            <Link
                                to="/rooms"
                                className="btn-primary px-6 py-3 text-sm inline-flex items-center gap-2"
                            >
                                Find a Room
                                <ArrowRight className="w-4 h-4" />
                            </Link>
                            <Link
                                to="/add-room"
                                className="link-underline text-sm font-semibold text-[#f7f4ee] py-2"
                            >
                                List a Room
                            </Link>
                        </div>
                    </motion.div>

                    {/* Borderless editorial list with hairline underlines — no extra boxes */}
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.5, delay: 0.12, ease: [0.22, 1, 0.36, 1] }}
                        className="lg:col-span-5 divide-y divide-[rgba(247,245,240,0.09)] border-t border-b border-[rgba(247,245,240,0.09)]"
                    >
                        {[
                            { step: "01", title: "Explore or List", desc: "Filter by locality, budget & map pins." },
                            { step: "02", title: "Match Roommates", desc: "Review habits & background first." },
                            { step: "03", title: "Run Your Flat", desc: "Shopping list, bill splits & reminders." }
                        ].map((item) => (
                            <div key={item.step} className="py-4 flex items-baseline gap-4">
                                <span className="font-mono text-xs font-semibold text-[#c96f4a] shrink-0">
                                    {item.step}
                                </span>
                                <div>
                                    <h2 className="text-sm font-bold text-[#f7f4ee]">{item.title}</h2>
                                    <p className="text-xs text-[#c2bbb0] mt-0.5">{item.desc}</p>
                                </div>
                            </div>
                        ))}
                    </motion.div>
                </div>
            </section>

            {/* Available rooms */}
            {rooms.length > 0 && (
                <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-6 pb-16">
                    <div className="flex items-end justify-between gap-4 mb-9 pb-3 border-b border-[rgba(247,245,240,0.08)]">
                        <h2 className="text-2xl font-bold text-[#f7f4ee] heading-rule">
                            Available Rooms
                        </h2>
                        <Link
                            to="/rooms"
                            className="link-underline text-sm font-semibold text-[#c96f4a]"
                        >
                            View all <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
                        {rooms.map((room, idx) => (
                            <RevealItem key={room._id} delay={idx * 0.05}>
                                <Link
                                    to={`/rooms/${room._id}`}
                                    className="glass-card overflow-hidden flex flex-col h-full group"
                                >
                                    <div className="relative h-52 overflow-hidden bg-[#201e1b]">
                                        <img
                                            src={
                                                room.images?.[0] ||
                                                "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=800&q=80"
                                            }
                                            alt={room.title}
                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
                                        />
                                        <div className="absolute inset-0 bg-gradient-to-t from-[#0f0e0d]/70 via-transparent to-transparent" />
                                        <span className="absolute bottom-3 left-3 px-3 py-1 rounded-lg bg-[#0f0e0d]/88 shadow-[0_6px_16px_rgba(0,0,0,0.6)] font-mono text-sm font-bold text-[#f7f4ee] tabular-nums">
                                            {formatINR(room.rent)}/mo
                                        </span>
                                    </div>
                                    <div className="p-5 flex-1 flex flex-col">
                                        <h3 className="text-base font-bold text-[#f7f4ee] line-clamp-1 group-hover:text-[#c96f4a] transition-colors">
                                            {room.title}
                                        </h3>
                                        <p className="text-sm text-[#c2bbb0] flex items-center gap-1.5 mt-1.5">
                                            <MapPin className="w-3.5 h-3.5 text-[#c96f4a] shrink-0" />
                                            {room.locality}, {room.city}
                                        </p>
                                        <div className="mt-auto pt-4">
                                            <div className="pt-3 border-t border-[rgba(247,245,240,0.07)] flex items-center justify-between text-xs font-semibold text-[#c2bbb0]">
                                                <span>{labelize(room.roomType)}</span>
                                                <span>{labelize(room.furnishing)}</span>
                                            </div>
                                        </div>
                                    </div>
                                </Link>
                            </RevealItem>
                        ))}
                    </div>
                </section>
            )}
        </PageTransition>
    );
}
