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
        <PageTransition className="max-w-md mx-auto px-4 py-20">
            <div className="bg-[#1a1a18] rounded-2xl p-8 border border-[#33322c]">
                <h1 className="text-2xl font-bold text-[#f7f5f0] mb-6">Sign in</h1>

                {error && (
                    <div className="mb-4 px-3.5 py-2.5 rounded-lg bg-[#c05a5a]/15 border border-[#c05a5a]/45 text-sm font-medium text-[#f0a3a3]">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="text-sm font-semibold text-[#e4e0d8] mb-1.5 block">Email</label>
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
                        <label className="text-sm font-semibold text-[#e4e0d8] mb-1.5 block">Password</label>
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
                        className="btn-primary w-full py-3 rounded-xl text-sm flex items-center justify-center gap-2 mt-2 disabled:opacity-60"
                    >
                        {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                        Sign in
                    </button>
                </form>

                <p className="text-center text-sm text-[#c2bcb2] mt-6">
                    New here?{" "}
                    <Link to="/register" className="text-[#c96f4a] hover:text-[#db825c] font-semibold">
                        Create account
                    </Link>
                </p>
            </div>
        </PageTransition>
    );
}
