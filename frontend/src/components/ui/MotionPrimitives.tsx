import type { ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, MapPin, ExternalLink } from "lucide-react";

export function AmbientBackground() {
    // Clean solid warm-charcoal background — no neon orbs or grid clutter
    return <div className="fixed inset-0 -z-10 bg-[#111110]" />;
}

export function PageTransition({ children, className = "" }: { children: ReactNode; className?: string }) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className={className}
        >
            {children}
        </motion.div>
    );
}

export function RevealItem({
    children,
    delay = 0,
    className = ""
}: {
    children: ReactNode;
    delay?: number;
    className?: string;
}) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.12 }}
            transition={{ duration: 0.38, delay, ease: [0.22, 1, 0.36, 1] }}
            className={className}
        >
            {children}
        </motion.div>
    );
}

export function AnimatedModal({
    open,
    onClose,
    title,
    subtitle,
    maxWidth = "max-w-lg",
    children
}: {
    open: boolean;
    onClose: () => void;
    title: string;
    subtitle?: string;
    maxWidth?: string;
    children: ReactNode;
}) {
    return (
        <AnimatePresence>
            {open && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={onClose}
                        className="absolute inset-0 bg-black/70"
                    />
                    <motion.div
                        initial={{ opacity: 0, y: 12, scale: 0.98 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 8, scale: 0.98 }}
                        transition={{ duration: 0.18, ease: "easeOut" }}
                        className={`relative w-full ${maxWidth} bg-[#181817] rounded-2xl border border-[#2c2c28] max-h-[90vh] flex flex-col overflow-hidden`}
                    >
                        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[#2c2c28]">
                            <div>
                                <h3 className="text-base font-semibold text-[#f2f0ec]">{title}</h3>
                                {subtitle && <p className="text-xs text-[#9e9990] mt-0.5">{subtitle}</p>}
                            </div>
                            <button
                                onClick={onClose}
                                className="p-1.5 rounded-lg text-[#9e9990] hover:text-[#f2f0ec] hover:bg-[#242421] transition"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        <div className="p-5 overflow-y-auto">{children}</div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}

export function StatusBadge({
    children,
    tone = "slate"
}: {
    children: ReactNode;
    tone?: "violet" | "cyan" | "emerald" | "amber" | "rose" | "slate";
}) {
    // Strictly limited palette: neutral stone, single terracotta accent, muted green/red only for status
    const styles: Record<string, string> = {
        violet: "bg-[#c96f4a]/12 text-[#e09370] border-[#c96f4a]/30",
        cyan: "bg-[#232320] text-[#d6d2c9] border-[#35342f]",
        amber: "bg-[#c96f4a]/12 text-[#e09370] border-[#c96f4a]/30",
        emerald: "bg-[#5c9a72]/12 text-[#8ac29d] border-[#5c9a72]/30",
        rose: "bg-[#c05a5a]/12 text-[#e08b8b] border-[#c05a5a]/30",
        slate: "bg-[#21211e] text-[#a8a29a] border-[#2e2e2a]"
    };
    return (
        <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium border ${styles[tone]}`}
        >
            {children}
        </span>
    );
}

export function DarkMapEmbed({
    lat = 12.9352,
    lng = 77.6245,
    label,
    heightClass = "h-60"
}: {
    lat?: number;
    lng?: number;
    label?: string;
    heightClass?: string;
}) {
    const delta = 0.015;
    const bbox = `${lng - delta}%2C${lat - delta}%2C${lng + delta}%2C${lat + delta}`;
    const src = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat}%2C${lng}`;
    const gmapsUrl = `https://www.google.com/maps?q=${lat},${lng}`;

    return (
        <div className={`relative w-full ${heightClass} rounded-xl overflow-hidden border border-[#2c2c28] bg-[#181817]`}>
            <iframe
                title={label || "Property location map"}
                src={src}
                className="w-full h-full dark-map-frame border-0"
                loading="lazy"
            />
            <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 pointer-events-none">
                <div className="pointer-events-auto bg-[#181817]/95 border border-[#2c2c28] px-2.5 py-1 rounded-lg flex items-center gap-1.5 text-[11px] text-[#f2f0ec]">
                    <MapPin className="w-3 h-3 text-[#c96f4a]" />
                    <span className="truncate max-w-[200px]">
                        {label || `${lat.toFixed(4)}, ${lng.toFixed(4)}`}
                    </span>
                </div>
                <a
                    href={gmapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="pointer-events-auto bg-[#181817]/95 border border-[#2c2c28] px-2.5 py-1 rounded-lg flex items-center gap-1 text-[11px] text-[#c96f4a] hover:text-[#e09370] transition"
                >
                    Open Maps <ExternalLink className="w-3 h-3" />
                </a>
            </div>
        </div>
    );
}

export function SkeletonCard() {
    return (
        <div className="bg-[#181817] border border-[#2c2c28] rounded-xl overflow-hidden animate-pulse">
            <div className="h-44 bg-[#22221f]" />
            <div className="p-4 space-y-2.5">
                <div className="h-4 bg-[#262622] rounded w-3/4" />
                <div className="h-3 bg-[#22221f] rounded w-1/2" />
                <div className="flex gap-2 pt-2">
                    <div className="h-5 bg-[#22221f] rounded w-14" />
                    <div className="h-5 bg-[#22221f] rounded w-16" />
                </div>
            </div>
        </div>
    );
}
