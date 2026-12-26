import { useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { LogOut, Menu, X } from "lucide-react";
import { AmbientBackground } from "../components/ui/MotionPrimitives";
import { useAuth } from "../context/AuthContext";
import { getInitials } from "../utils/format";

export default function MainLayout() {
    const { user, isAuthenticated, logout } = useAuth();
    const location = useLocation();
    const navigate = useNavigate();
    const [mobileOpen, setMobileOpen] = useState(false);

    const navLinks = [
        { to: "/rooms", label: "Find a Room" },
        { to: "/add-room", label: "List a Room" },
        { to: "/roommates", label: "Roommates" },
        { to: "/requests", label: "Requests" },
        { to: "/household", label: "Household" }
    ];

    return (
        <div className="min-h-screen flex flex-col relative">
            <AmbientBackground />

            <header className="sticky top-0 z-40 border-b border-[rgba(247,245,240,0.07)] bg-[#0f0e0d]/85 backdrop-blur-xl shadow-[0_10px_32px_-18px_rgba(0,0,0,0.9)]">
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
                                            className="absolute left-0 right-0 -bottom-[1px] h-[2px] rounded-full bg-[#c96f4a]"
                                        />
                                    )}
                                </NavLink>
                            );
                        })}
                    </nav>

                    <div className="flex items-center gap-2.5">
                        {isAuthenticated && user ? (
                            <div className="hidden sm:flex items-center gap-2">
                                <Link
                                    to="/profile/create"
                                    className="flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-xl bg-[#181816] border border-[rgba(247,245,240,0.1)] hover:border-[#c96f4a]/50 transition"
                                    title="My Profile"
                                >
                                    <div className="w-7 h-7 rounded-lg bg-[#c96f4a] flex items-center justify-center text-xs font-bold text-[#11100e]">
                                        {getInitials(user.name)}
                                    </div>
                                    <span className="text-xs font-semibold text-[#f7f4ee] max-w-[96px] truncate">
                                        {user.name.split(" ")[0]}
                                    </span>
                                </Link>
                                <button
                                    onClick={() => {
                                        logout();
                                        navigate("/");
                                    }}
                                    className="p-2.5 rounded-xl bg-[#181816] border border-[rgba(247,245,240,0.1)] text-[#c2bbb0] hover:text-[#eba0a0] hover:border-[#c05a5a]/45 transition"
                                    title="Sign out"
                                >
                                    <LogOut className="w-4 h-4" />
                                </button>
                            </div>
                        ) : (
                            <div className="hidden sm:flex items-center gap-3">
                                <Link
                                    to="/login"
                                    className="link-underline text-sm font-semibold text-[#e6e0d6]"
                                >
                                    Sign in
                                </Link>
                                <Link to="/register" className="btn-primary px-4 py-2 text-xs">
                                    Sign up
                                </Link>
                            </div>
                        )}

                        <button
                            onClick={() => setMobileOpen((o) => !o)}
                            className="md:hidden p-2.5 rounded-xl bg-[#181816] border border-[rgba(247,245,240,0.1)] text-[#f7f4ee]"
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
                            transition={{ duration: 0.2 }}
                            className="md:hidden overflow-hidden border-t border-[rgba(247,245,240,0.08)] bg-[#141312]"
                        >
                            <div className="p-4 space-y-1.5">
                                {navLinks.map(({ to, label }) => (
                                    <Link
                                        key={to}
                                        to={to}
                                        onClick={() => setMobileOpen(false)}
                                        className="block px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#f7f4ee] hover:bg-[#22201d]"
                                    >
                                        {label}
                                    </Link>
                                ))}
                                <div className="pt-3 mt-2 border-t border-[rgba(247,245,240,0.08)] flex gap-2">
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

            <footer className="border-t border-[rgba(247,245,240,0.07)] mt-20">
                <div className="max-w-6xl mx-auto px-4 sm:px-6 py-7 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-semibold text-[#b3ada2]">
                    <span className="text-[#f7f4ee]">RoomSync</span>
                    <div className="flex items-center gap-6">
                        <Link to="/rooms" className="hover:text-[#f7f4ee] transition">Rooms</Link>
                        <Link to="/roommates" className="hover:text-[#f7f4ee] transition">Roommates</Link>
                        <Link to="/household" className="hover:text-[#f7f4ee] transition">Household</Link>
                    </div>
                </div>
            </footer>
        </div>
    );
}
