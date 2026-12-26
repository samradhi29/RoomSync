import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
    Bell,
    LogOut,
    Menu,
    X,
    CheckCircle2,
    Clock,
    ShoppingBag,
    Wallet
} from "lucide-react";
import { AmbientBackground } from "../components/ui/MotionPrimitives";
import { useAuth } from "../context/AuthContext";
import { api } from "../services/api";
import { getAllPendingUnpaidExpenses } from "../services/expenseLocalService";
import { formatRelativeDue, getInitials } from "../utils/format";
import type { Reminder } from "../types";

export default function MainLayout() {
    const { user, isAuthenticated, logout } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();

    const [mobileOpen, setMobileOpen] = useState(false);
    const [bellOpen, setBellOpen] = useState(false);
    const [reminders, setReminders] = useState<Reminder[]>([]);
    const [unpaidCount, setUnpaidCount] = useState(0);

    const fetchBellData = async () => {
        if (!isAuthenticated) {
            setReminders([]);
            setUnpaidCount(0);
            return;
        }
        try {
            const [remRes, unpaid] = await Promise.all([
                api.get("/reminders/my"),
                getAllPendingUnpaidExpenses().catch(() => [])
            ]);
            setReminders((remRes.data.data || []).filter((r: Reminder) => !r.completed));
            setUnpaidCount(unpaid.length);
        } catch {
            // Silent when offline
        }
    };

    useEffect(() => {
        void fetchBellData();
        const listener = () => {
            if (!isAuthenticated) {
                setUnpaidCount(0);
                return;
            }
            void getAllPendingUnpaidExpenses()
                .then((list) => setUnpaidCount(list.length))
                .catch(() => {});
        };
        window.addEventListener("roomsync:expenses-updated", listener);
        return () => window.removeEventListener("roomsync:expenses-updated", listener);
    }, [isAuthenticated, location.pathname]);

    const navLinks = [
        { to: "/rooms", label: "Find a Room" },
        { to: "/add-room", label: "List a Room" },
        { to: "/roommates", label: "Roommates" },
        { to: "/requests", label: "Requests" },
        { to: "/household", label: "Household" }
    ];

    const totalAlerts = reminders.length + unpaidCount;

    return (
        <div className="min-h-screen flex flex-col relative">
            <AmbientBackground />

            <header className="sticky top-0 z-40 border-b border-[rgba(247,245,240,0.07)] bg-[#0f0e0d]/82 backdrop-blur-xl shadow-[0_10px_32px_-18px_rgba(0,0,0,0.9)]">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
                    <Link
                        to="/"
                        className="font-bold text-lg tracking-tight text-[#f7f4ee] shrink-0"
                    >
                        Room<span className="text-[#c96f4a]">Sync</span>
                    </Link>

                    <nav className="hidden md:flex items-center gap-7">
                        {navLinks.map(({ to, label }) => {
                            const active = location.pathname.startsWith(to);
                            return (
                                <NavLink
                                    key={to}
                                    to={to}
                                    className={`relative py-2 text-[14px] font-semibold transition-colors ${
                                        active
                                            ? "text-[#f7f4ee]"
                                            : "text-[#c2bbb0] hover:text-[#f7f4ee]"
                                    }`}
                                >
                                    {label}
                                    {active && (
                                        <motion.span
                                            layoutId="navUnderline"
                                            transition={{ type: "spring", stiffness: 420, damping: 34 }}
                                            className="absolute left-0 right-0 -bottom-[1px] h-[2px] rounded-full bg-[#c96f4a] shadow-[0_2px_10px_rgba(201,111,74,0.7)]"
                                        />
                                    )}
                                </NavLink>
                            );
                        })}
                    </nav>

                    <div className="flex items-center gap-2.5">
                        {/* Reminders Bell */}
                        <div className="relative">
                            <button
                                onClick={() => setBellOpen((o) => !o)}
                                className="relative p-2.5 rounded-xl bg-[#181816] border border-[#33322c] text-[#c8c2b7] hover:text-[#f7f5f0] hover:border-[#565248] shadow-[0_2px_8px_rgba(0,0,0,0.4)] transition"
                                title="Reminders"
                            >
                                <Bell className="w-4 h-4" />
                                {totalAlerts > 0 && (
                                    <motion.span
                                        initial={{ scale: 0 }}
                                        animate={{ scale: 1 }}
                                        className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#c96f4a] text-[11px] font-bold text-[#111110] flex items-center justify-center shadow-[0_2px_8px_rgba(201,111,74,0.6)]"
                                    >
                                        {totalAlerts > 9 ? "9+" : totalAlerts}
                                    </motion.span>
                                )}
                            </button>

                            <AnimatePresence>
                                {bellOpen && (
                                    <>
                                        <div className="fixed inset-0 z-30" onClick={() => setBellOpen(false)} />
                                        <motion.div
                                            initial={{ opacity: 0, y: 10, scale: 0.97 }}
                                            animate={{ opacity: 1, y: 0, scale: 1 }}
                                            exit={{ opacity: 0, y: 6, scale: 0.97 }}
                                            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                                            className="absolute right-0 mt-2.5 w-76 sm:w-84 z-40 bg-[#1a1a18] rounded-2xl border border-[#3d3c35] shadow-[0_24px_60px_-14px_rgba(0,0,0,0.9)] overflow-hidden"
                                        >
                                            <div className="px-4 py-3 border-b border-[#2e2d28] flex items-center justify-between">
                                                <span className="font-bold text-xs text-[#f7f5f0]">Reminders</span>
                                                <span className="text-xs font-semibold text-[#c96f4a]">
                                                    {totalAlerts} active
                                                </span>
                                            </div>
                                            <div className="max-h-76 overflow-y-auto divide-y divide-[#292924]">
                                                {unpaidCount > 0 && (
                                                    <Link
                                                        to="/household/expenses"
                                                        onClick={() => setBellOpen(false)}
                                                        className="flex items-start gap-3 p-3.5 hover:bg-[#23231f] transition"
                                                    >
                                                        <Wallet className="w-4 h-4 text-[#c96f4a] shrink-0 mt-0.5" />
                                                        <div>
                                                            <p className="text-xs font-semibold text-[#f7f5f0]">
                                                                {unpaidCount} pending expense{unpaidCount > 1 ? "s" : ""}
                                                            </p>
                                                            <p className="text-xs text-[#c8c2b7]">Review in Expenses</p>
                                                        </div>
                                                    </Link>
                                                )}
                                                {reminders.length === 0 && unpaidCount === 0 ? (
                                                    <div className="p-6 text-center text-[#c8c2b7] text-xs font-semibold">
                                                        <CheckCircle2 className="w-6 h-6 text-[#8ac29d] mx-auto mb-1.5" />
                                                        All caught up
                                                    </div>
                                                ) : (
                                                    reminders.slice(0, 5).map((rem) => {
                                                        const due = formatRelativeDue(rem.dueDate);
                                                        return (
                                                            <Link
                                                                key={rem._id}
                                                                to="/household/reminders"
                                                                onClick={() => setBellOpen(false)}
                                                                className="flex items-start gap-3 p-3.5 hover:bg-[#23231f] transition"
                                                            >
                                                                {rem.type === "shopping" ? (
                                                                    <ShoppingBag className="w-4 h-4 text-[#c96f4a] shrink-0 mt-0.5" />
                                                                ) : (
                                                                    <Clock className="w-4 h-4 text-[#c96f4a] shrink-0 mt-0.5" />
                                                                )}
                                                                <div className="min-w-0">
                                                                    <p className="text-xs font-semibold text-[#f7f5f0] truncate">
                                                                        {rem.title}
                                                                    </p>
                                                                    <p className="text-xs text-[#c8c2b7]">{due.label}</p>
                                                                </div>
                                                            </Link>
                                                        );
                                                    })
                                                )}
                                            </div>
                                        </motion.div>
                                    </>
                                )}
                            </AnimatePresence>
                        </div>

                        {isAuthenticated && user ? (
                            <div className="hidden sm:flex items-center gap-2">
                                <Link
                                    to="/profile/create"
                                    className="flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-xl bg-[#181816] border border-[#33322c] hover:border-[#565248] shadow-[0_2px_8px_rgba(0,0,0,0.4)] transition"
                                    title="My Roommate Profile"
                                >
                                    <div className="w-7 h-7 rounded-lg bg-[#c96f4a] flex items-center justify-center text-xs font-bold text-[#111110]">
                                        {getInitials(user.name)}
                                    </div>
                                    <span className="text-xs font-semibold text-[#f7f5f0] max-w-[96px] truncate">
                                        {user.name.split(" ")[0]}
                                    </span>
                                </Link>
                                <button
                                    onClick={() => {
                                        logout();
                                        navigate("/");
                                    }}
                                    className="p-2.5 rounded-xl bg-[#181816] border border-[#33322c] text-[#c8c2b7] hover:text-[#eba0a0] hover:border-[#c05a5a]/45 shadow-[0_2px_8px_rgba(0,0,0,0.4)] transition"
                                    title="Sign out"
                                >
                                    <LogOut className="w-4 h-4" />
                                </button>
                            </div>
                        ) : (
                            <div className="hidden sm:flex items-center gap-2">
                                <Link
                                    to="/login"
                                    className="px-3.5 py-2 rounded-xl text-xs font-semibold text-[#e6e1d9] hover:text-[#f7f5f0] transition"
                                >
                                    Sign in
                                </Link>
                                <Link
                                    to="/register"
                                    className="btn-primary px-4 py-2 text-xs"
                                >
                                    Sign up
                                </Link>
                            </div>
                        )}

                        <button
                            onClick={() => setMobileOpen((o) => !o)}
                            className="md:hidden p-2.5 rounded-xl bg-[#181816] border border-[#33322c] text-[#f7f5f0]"
                        >
                            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
                        </button>
                    </div>
                </div>

                <AnimatePresence>
                    {mobileOpen && (
                        <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            transition={{ duration: 0.22 }}
                            className="md:hidden overflow-hidden border-t border-[#2a2924] bg-[#141413]"
                        >
                            <div className="p-4 space-y-1.5">
                                {navLinks.map(({ to, label }) => (
                                    <Link
                                        key={to}
                                        to={to}
                                        onClick={() => setMobileOpen(false)}
                                        className="block px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#f7f5f0] hover:bg-[#22221f]"
                                    >
                                        {label}
                                    </Link>
                                ))}
                                <div className="pt-3 mt-2 border-t border-[#2a2924] flex gap-2">
                                    {isAuthenticated ? (
                                        <>
                                            <Link
                                                to="/profile/create"
                                                onClick={() => setMobileOpen(false)}
                                                className="btn-secondary flex-1 py-2.5 text-center text-xs"
                                            >
                                                My Profile
                                            </Link>
                                            <button
                                                onClick={() => {
                                                    logout();
                                                    setMobileOpen(false);
                                                    navigate("/");
                                                }}
                                                className="px-4 py-2.5 rounded-xl text-xs font-semibold text-[#eba0a0] border border-[#c05a5a]/45"
                                            >
                                                Logout
                                            </button>
                                        </>
                                    ) : (
                                        <>
                                            <Link
                                                to="/login"
                                                onClick={() => setMobileOpen(false)}
                                                className="btn-secondary flex-1 py-2.5 text-center text-xs"
                                            >
                                                Sign in
                                            </Link>
                                            <Link
                                                to="/register"
                                                onClick={() => setMobileOpen(false)}
                                                className="btn-primary flex-1 py-2.5 text-center text-xs"
                                            >
                                                Sign up
                                            </Link>
                                        </>
                                    )}
                                </div>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </header>

            <main className="flex-1 w-full">
                <Outlet />
            </main>

            <footer className="border-t border-[#262622] mt-20 bg-[#0d0d0c]/60">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 py-7 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-semibold text-[#b3ada2]">
                    <span className="flex items-center gap-2 text-[#f7f5f0]">
                        <span className="w-2 h-2 rounded-full bg-[#c96f4a]" />
                        RoomSync
                    </span>
                    <div className="flex items-center gap-6">
                        <Link to="/rooms" className="hover:text-[#f7f5f0] transition">Rooms</Link>
                        <Link to="/roommates" className="hover:text-[#f7f5f0] transition">Roommates</Link>
                        <Link to="/household" className="hover:text-[#f7f5f0] transition">Household</Link>
                    </div>
                </div>
            </footer>
        </div>
    );
}
