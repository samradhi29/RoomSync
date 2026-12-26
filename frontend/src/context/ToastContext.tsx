import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

type ToastKind = "success" | "error" | "info";

interface Toast {
    id: string;
    message: string;
    kind: ToastKind;
}

interface ToastContextValue {
    toast: (message: string, kind?: ToastKind) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
    const [toasts, setToasts] = useState<Toast[]>([]);

    const dismiss = useCallback((id: string) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    }, []);

    const toast = useCallback(
        (message: string, kind: ToastKind = "info") => {
            const id = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
            setToasts((prev) => [...prev, { id, message, kind }]);
            setTimeout(() => dismiss(id), 4000);
        },
        [dismiss]
    );

    return (
        <ToastContext.Provider value={{ toast }}>
            {children}
            <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0">
                <AnimatePresence>
                    {toasts.map((t) => (
                        <motion.div
                            key={t.id}
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: 8 }}
                            transition={{ duration: 0.16 }}
                            className={`pointer-events-auto bg-[#1b1b19] rounded-xl px-3.5 py-2.5 flex items-start gap-2.5 border ${
                                t.kind === "success"
                                    ? "border-[#5c9a72]/50"
                                    : t.kind === "error"
                                      ? "border-[#c05a5a]/50"
                                      : "border-[#33322c]"
                            }`}
                        >
                            {t.kind === "success" && (
                                <CheckCircle2 className="w-4 h-4 text-[#8ac29d] shrink-0 mt-0.5" />
                            )}
                            {t.kind === "error" && (
                                <AlertCircle className="w-4 h-4 text-[#e08b8b] shrink-0 mt-0.5" />
                            )}
                            {t.kind === "info" && (
                                <Info className="w-4 h-4 text-[#c96f4a] shrink-0 mt-0.5" />
                            )}
                            <p className="text-xs text-[#f7f5f0] leading-snug flex-1">{t.message}</p>
                            <button
                                onClick={() => dismiss(t.id)}
                                className="text-[#c8c2b7] hover:text-[#f7f5f0] transition"
                            >
                                <X className="w-3.5 h-3.5" />
                            </button>
                        </motion.div>
                    ))}
                </AnimatePresence>
            </div>
        </ToastContext.Provider>
    );
}

export const useToast = () => {
    const ctx = useContext(ToastContext);
    if (!ctx) throw new Error("useToast must be used inside ToastProvider");
    return ctx;
};
