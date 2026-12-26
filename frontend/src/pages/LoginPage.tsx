import { useState, type FormEvent } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { PageTransition } from "../components/ui/MotionPrimitives";

export default function LoginPage() {
    const { login } = useAuth();
    const { toast } = useToast();
    const navigate = useNavigate();
    const location = useLocation();
    const redirectTo = (location.state as { from?: string } | null)?.from || "/rooms";

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError("");
        setSubmitting(true);
        try {
            await login(email, password);
            toast("Signed in successfully", "success");
            navigate(redirectTo);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Login failed");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <PageTransition className="max-w-sm mx-auto px-4 py-16">
            <div className="bg-[#181817] rounded-xl p-6 border border-[#2c2c28]">
                <h1 className="text-xl font-semibold text-[#f2f0ec]">Sign in</h1>
                <p className="text-xs text-[#9e9990] mt-1 mb-6">
                    Access your listings, roommate profile, and household group.
                </p>

                {error && (
                    <div className="mb-4 px-3 py-2.5 rounded-lg bg-[#c05a5a]/12 border border-[#c05a5a]/35 text-xs text-[#e08b8b]">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-3.5">
                    <div>
                        <label className="text-xs text-[#9e9990] mb-1 block">Email</label>
                        <input
                            type="email"
                            required
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="you@example.com"
                            className="input-dark"
                        />
                    </div>

                    <div>
                        <label className="text-xs text-[#9e9990] mb-1 block">Password</label>
                        <input
                            type="password"
                            required
                            minLength={8}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            placeholder="••••••••"
                            className="input-dark"
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={submitting}
                        className="btn-primary w-full py-2.5 rounded-lg text-sm flex items-center justify-center gap-2 mt-1 disabled:opacity-60"
                    >
                        {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                        Sign in
                    </button>
                </form>

                <button
                    type="button"
                    onClick={() => {
                        setEmail("aarav@roomsync.dev");
                        setPassword("RoomSync@123");
                    }}
                    className="btn-secondary w-full py-2 rounded-lg text-xs mt-3"
                >
                    Use demo credentials
                </button>

                <p className="text-center text-xs text-[#9e9990] mt-5">
                    Don&apos;t have an account?{" "}
                    <Link to="/register" className="text-[#c96f4a] hover:text-[#e09370] font-medium">
                        Sign up
                    </Link>
                </p>
            </div>
        </PageTransition>
    );
}
