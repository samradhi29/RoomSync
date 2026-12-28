import type { ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, MapPin, ExternalLink } from "lucide-react";

const EASE = [0.22, 1, 0.36, 1] as const;

export function AmbientBackground() {
    return (
        <div className="fixed inset-0 -z-10 bg-architectural bg-grain pointer-events-none" />
    );
}

export function PageTransition({
    children,
    className = ""
}: {
    children: ReactNode;
    className?: string;
}) {
    return (
        <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.32, ease: EASE }}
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
            transition={{ duration: 0.38, delay, ease: EASE }}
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
                        transition={{ duration: 0.2 }}
                        onClick={onClose}
                        className="absolute inset-0 bg-black/72 backdrop-blur-sm"
                    />
                    <motion.div
                        initial={{ opacity: 0, y: 16, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.97 }}
                        transition={{ duration: 0.24, ease: EASE }}
                        className={`relative w-full ${maxWidth} bg-[#1a1a18] rounded-2xl border border-[#3d3c35] shadow-[0_30px_70px_-16px_rgba(0,0,0,0.9),0_1px_0_rgba(255,255,255,0.06)_inset] max-h-[90vh] flex flex-col overflow-hidden`}
                    >
                        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-[#2e2d28]">
                            <div>
                                <h3 className="text-base font-bold text-[#f7f5f0]">{title}</h3>
                                {subtitle && (
                                    <p className="text-xs text-[#c8c2b7] mt-0.5">{subtitle}</p>
                                )}
                            </div>
                            <button
                                onClick={onClose}
                                className="p-1.5 rounded-lg text-[#c8c2b7] hover:text-[#f7f5f0] hover:bg-[#262622] transition"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        <div className="p-6 overflow-y-auto">{children}</div>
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
    const styles: Record<string, string> = {
        violet: "bg-[#c96f4a]/14 text-[#e7a080] border-[#c96f4a]/35",
        cyan: "bg-[#242420] text-[#e4e0d8] border-[#3a3933]",
        amber: "bg-[#c96f4a]/14 text-[#e7a080] border-[#c96f4a]/35",
        emerald: "bg-[#5c9a72]/15 text-[#98cfa9] border-[#5c9a72]/40",
        rose: "bg-[#c05a5a]/15 text-[#eba0a0] border-[#c05a5a]/40",
        slate: "bg-[#232320] text-[#d6d1c8] border-[#363530]"
    };
    return (
        <span
            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-xs font-semibold border ${styles[tone]}`}
        >
            {children}
        </span>
    );
}

export function DarkMapEmbed({
    lat = 12.9352,
    lng = 77.6245,
    label,
    heightClass = "h-64"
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
        <div
            className={`relative w-full ${heightClass} rounded-2xl overflow-hidden border border-[#3d3c35] bg-[#1a1a18] shadow-[0_12px_28px_-14px_rgba(0,0,0,0.75)]`}
        >
            <iframe
                title={label || "Property location map"}
                src={src}
                className="w-full h-full dark-map-frame border-0"
                loading="lazy"
            />
            <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none">
                <div className="pointer-events-auto bg-[#1a1a18]/95 border border-[#3d3c35] shadow-lg px-3 py-1.5 rounded-xl flex items-center gap-1.5 text-xs font-semibold text-[#f7f5f0]">
                    <MapPin className="w-3.5 h-3.5 text-[#c96f4a]" />
                    <span className="truncate max-w-[200px]">
                        {label || `${lat.toFixed(4)}, ${lng.toFixed(4)}`}
                    </span>
                </div>
                <a
                    href={gmapsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="pointer-events-auto bg-[#1a1a18]/95 border border-[#3d3c35] shadow-lg px-3 py-1.5 rounded-xl flex items-center gap-1 text-xs font-semibold text-[#c96f4a] hover:text-[#e7a080] transition"
                >
                    Open Maps <ExternalLink className="w-3 h-3" />
                </a>
            </div>
        </div>
    );
}

export function SkeletonCard() {
    return (
        <div className="bg-[#1a1a18] border border-[#2e2d28] rounded-2xl overflow-hidden animate-pulse shadow-[0_12px_30px_-14px_rgba(0,0,0,0.7)]">
            <div className="h-48 bg-[#232320]" />
            <div className="p-5 space-y-3">
                <div className="h-4 bg-[#292925] rounded-lg w-3/4" />
                <div className="h-3.5 bg-[#232320] rounded-lg w-1/2" />
                <div className="flex gap-2 pt-2">
                    <div className="h-6 bg-[#232320] rounded-lg w-16" />
                    <div className="h-6 bg-[#232320] rounded-lg w-20" />
                </div>
            </div>
        </div>
    );
}
