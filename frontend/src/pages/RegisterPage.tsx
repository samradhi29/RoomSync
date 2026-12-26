import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { PageTransition } from "../components/ui/MotionPrimitives";

export default function RegisterPage() {
    const { register } = useAuth();
    const { toast } = useToast();
    const navigate = useNavigate();

    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState("");

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        setError("");
        setSubmitting(true);
        try {
            await register(name, email, password);
            toast("Account created", "success");
            navigate("/rooms");
        } catch (err) {
            setError(err instanceof Error ? err.message : "Registration failed");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <PageTransition className="max-w-sm mx-auto px-4 py-16">
            <div className="bg-[#181817] rounded-xl p-6 border border-[#2c2c28]">
                <h1 className="text-xl font-semibold text-[#f2f0ec]">Create account</h1>
                <p className="text-xs text-[#9e9990] mt-1 mb-6">
                    Join RoomSync to find rooms and connect with roommates.
                </p>

                {error && (
                    <div className="mb-4 px-3 py-2.5 rounded-lg bg-[#c05a5a]/12 border border-[#c05a5a]/35 text-xs text-[#e08b8b]">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-3.5">
                    <div>
                        <label className="text-xs text-[#9e9990] mb-1 block">Full name</label>
                        <input
                            type="text"
                            required
                            minLength={2}
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Your name"
                            className="input-dark"
                        />
                    </div>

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
                        <label className="text-xs text-[#9e9990] mb-1 block">Password (min 8 chars)</label>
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
                        Create account
                    </button>
                </form>

                <p className="text-center text-xs text-[#9e9990] mt-5">
                    Already have an account?{" "}
                    <Link to="/login" className="text-[#c96f4a] hover:text-[#e09370] font-medium">
                        Sign in
                    </Link>
                </p>
            </div>
        </PageTransition>
    );
}
