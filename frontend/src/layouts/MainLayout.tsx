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
            const [reminderResponse, unpaidExpenses] = await Promise.all([
                api.get("/reminders/my"),
                getAllPendingUnpaidExpenses()
            ]);
            setReminders((reminderResponse.data.data || []).filter((r: Reminder) => !r.completed));
            setUnpaidCount(unpaidExpenses.length);
        } catch (err) {
            console.error("Could not refresh household alerts", err);
        }
    };

    useEffect(() => {
        void fetchBellData();
        const listener = () => void fetchBellData();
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

            <header className="sticky top-0 z-40 border-b border-[#262622] bg-[#111110]/95 backdrop-blur-md">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
                    <Link to="/" className="font-semibold text-base tracking-tight text-[#f7f5f0] shrink-0">
                        Room<span className="text-[#c96f4a]">Sync</span>
                    </Link>

                    <nav className="hidden md:flex items-center gap-1">
                        {navLinks.map(({ to, label }) => {
                            const active = location.pathname.startsWith(to);
                            return (
                                <NavLink
                                    key={to}
                                    to={to}
                                    className={`px-3 py-1.5 rounded-lg text-[13px] font-medium transition-colors ${
                                        active
                                            ? "text-[#f7f5f0] bg-[#21211e]"
                                            : "text-[#c8c2b7] hover:text-[#f7f5f0]"
                                    }`}
                                >
                                    {label}
                                </NavLink>
                            );
                        })}
                    </nav>

                    <div className="flex items-center gap-2">
                        {/* Reminders Bell */}
                        <div className="relative">
                            <button
                                onClick={() => setBellOpen((o) => !o)}
                                className="relative p-2 rounded-lg border border-[#33322c] text-[#c8c2b7] hover:text-[#f7f5f0] hover:border-[#42413b] transition"
                                title="Reminders"
                            >
                                <Bell className="w-4 h-4" />
                                {totalAlerts > 0 && (
                                    <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-[#c96f4a] text-xs font-semibold text-[#111110] flex items-center justify-center">
                                        {totalAlerts > 9 ? "9+" : totalAlerts}
                                    </span>
                                )}
                            </button>

                            <AnimatePresence>
                                {bellOpen && (
                                    <>
                                        <div className="fixed inset-0 z-30" onClick={() => setBellOpen(false)} />
                                        <motion.div
                                            initial={{ opacity: 0, y: 6 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: 4 }}
                                            transition={{ duration: 0.14 }}
                                            className="absolute right-0 mt-2 w-72 sm:w-80 z-40 bg-[#1a1a18] rounded-xl border border-[#33322c] overflow-hidden"
                                        >
                                            <div className="px-3.5 py-2.5 border-b border-[#33322c] flex items-center justify-between">
                                                <span className="font-medium text-xs text-[#f7f5f0]">Reminders</span>
                                                <span className="text-xs text-[#c8c2b7]">{totalAlerts} active</span>
                                            </div>
                                            <div className="max-h-72 overflow-y-auto divide-y divide-[#252521]">
                                                {unpaidCount > 0 && (
                                                    <Link
                                                        to="/household/expenses"
                                                        onClick={() => setBellOpen(false)}
                                                        className="flex items-start gap-2.5 p-3 hover:bg-[#20201e] transition"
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
                                                    <div className="p-5 text-center text-[#c8c2b7] text-xs">
                                                        <CheckCircle2 className="w-6 h-6 text-[#8ac29d] mx-auto mb-1.5" />
                                                        All caught up
                                                    </div>
                                                ) : (
                                                    reminders.slice(0, 5).map((rem) => {
                                                        const due = formatRelativeDue(rem.dueDate);
                                                        return (
                                                            <Link
                                                                key={rem._id}
                                                                to="/household"
                                                                onClick={() => setBellOpen(false)}
                                                                className="flex items-start gap-2.5 p-3 hover:bg-[#20201e] transition"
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
                                    className="flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-lg border border-[#33322c] hover:border-[#42413b] transition"
                                    title="My Roommate Profile"
                                >
                                    <div className="w-6 h-6 rounded-md bg-[#c96f4a] flex items-center justify-center text-xs font-bold text-[#111110]">
                                        {getInitials(user.name)}
                                    </div>
                                    <span className="text-xs font-semibold text-[#f7f5f0] max-w-[90px] truncate">
                                        {user.name.split(" ")[0]}
                                    </span>
                                </Link>
                                <button
                                    onClick={() => {
                                        logout();
                                        navigate("/");
                                    }}
                                    className="p-2 rounded-lg border border-[#33322c] text-[#c8c2b7] hover:text-[#e08b8b] hover:border-[#c05a5a]/40 transition"
                                    title="Sign out"
                                >
                                    <LogOut className="w-3.5 h-3.5" />
                                </button>
                            </div>
                        ) : (
                            <div className="hidden sm:flex items-center gap-2">
                                <Link
                                    to="/login"
                                    className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[#c8c2b7] hover:text-[#f7f5f0] transition"
                                >
                                    Sign in
                                </Link>
                                <Link
                                    to="/register"
                                    className="btn-primary px-3.5 py-1.5 rounded-lg text-xs"
                                >
                                    Sign up
                                </Link>
                            </div>
                        )}

                        <button
                            onClick={() => setMobileOpen((o) => !o)}
                            className="md:hidden p-2 rounded-lg border border-[#33322c] text-[#f7f5f0]"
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
                            className="md:hidden overflow-hidden border-t border-[#262622] bg-[#141413]"
                        >
                            <div className="p-3 space-y-1">
                                {navLinks.map(({ to, label }) => (
                                    <Link
                                        key={to}
                                        to={to}
                                        onClick={() => setMobileOpen(false)}
                                        className="block px-3 py-2 rounded-lg text-sm text-[#f7f5f0] hover:bg-[#20201e]"
                                    >
                                        {label}
                                    </Link>
                                ))}
                                <div className="pt-2 mt-2 border-t border-[#262622] flex gap-2">
                                    {isAuthenticated ? (
                                        <>
                                            <Link
                                                to="/profile/create"
                                                onClick={() => setMobileOpen(false)}
                                                className="btn-secondary flex-1 py-2 rounded-lg text-center text-xs"
                                            >
                                                My Profile
                                            </Link>
                                            <button
                                                onClick={() => {
                                                    logout();
                                                    setMobileOpen(false);
                                                    navigate("/");
                                                }}
                                                className="px-4 py-2 rounded-lg text-xs text-[#e08b8b] border border-[#c05a5a]/40"
                                            >
                                                Logout
                                            </button>
                                        </>
                                    ) : (
                                        <>
                                            <Link
                                                to="/login"
                                                onClick={() => setMobileOpen(false)}
                                                className="btn-secondary flex-1 py-2 rounded-lg text-center text-xs"
                                            >
                                                Sign in
                                            </Link>
                                            <Link
                                                to="/register"
                                                onClick={() => setMobileOpen(false)}
                                                className="btn-primary flex-1 py-2 rounded-lg text-center text-xs"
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

            <footer className="border-t border-[#242421] mt-16">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#b3ada2]">
                    <span>RoomSync</span>
                    <div className="flex items-center gap-5">
                        <Link to="/rooms" className="hover:text-[#f7f5f0] transition">Rooms</Link>
                        <Link to="/roommates" className="hover:text-[#f7f5f0] transition">Roommates</Link>
                        <Link to="/household" className="hover:text-[#f7f5f0] transition">Household</Link>
                    </div>
                </div>
            </footer>
        </div>
    );
}
