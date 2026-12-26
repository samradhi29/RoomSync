import { useEffect, useState, type FormEvent } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Loader2, Sparkles, UserCheck, Building2, HeartHandshake } from "lucide-react";
import { api, getErrorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { PageTransition } from "../components/ui/MotionPrimitives";
import type { Room } from "../types";

export default function CreateProfilePage() {
    const { user, isAuthenticated } = useAuth();
    const { toast } = useToast();
    const navigate = useNavigate();
    const [params] = useSearchParams();

    const [rooms, setRooms] = useState<Room[]>([]);
    const [saving, setSaving] = useState(false);

    const [form, setForm] = useState({
        room: params.get("roomId") || "",
        city: params.get("city") || "Bengaluru",
        locality: params.get("locality") || "",
        name: user?.name || "",
        age: "23",
        gender: "prefer-not-to-say",
        profession: "",
        education: "",
        organization: "",
        caste: "",
        religion: "",
        languages: "English, Hindi",
        foodHabits: "veg",
        lifestyle: "balanced",
        smoking: "no",
        drinking: "socially",
        sleepSchedule: "flexible",
        cleanliness: "tidy",
        rentBudgetMin: "10000",
        rentBudgetMax: "20000",
        depositBudget: "45000",
        preferredRoommateType: "",
        bio: ""
    });

    useEffect(() => {
        api.get("/rooms")
            .then(({ data }) => setRooms(data.data || []))
            .catch(() => {});

        if (isAuthenticated) {
            api.get("/profiles/me")
                .then(({ data }) => {
                    const p = data.data;
                    if (p) {
                        setForm((prev) => ({
                            ...prev,
                            room: params.get("roomId") || p.room?._id || "",
                            city: params.get("city") || p.city || prev.city,
                            locality: params.get("locality") || p.locality || prev.locality,
                            name: p.name || prev.name,
                            age: String(p.age || 23),
                            gender: p.gender || prev.gender,
                            profession: p.profession || "",
                            education: p.education || "",
                            organization: p.organization || "",
                            caste: p.caste || "",
                            religion: p.religion || "",
                            languages: (p.languages || []).join(", "),
                            foodHabits: p.foodHabits || "veg",
                            lifestyle: p.lifestyle || "balanced",
                            smoking: p.smoking || "no",
                            drinking: p.drinking || "socially",
                            sleepSchedule: p.sleepSchedule || "flexible",
                            cleanliness: p.cleanliness || "tidy",
                            rentBudgetMin: String(p.rentBudgetMin ?? 10000),
                            rentBudgetMax: String(p.rentBudgetMax ?? 20000),
                            depositBudget: String(p.depositBudget ?? 45000),
                            preferredRoommateType: p.preferredRoommateType || "",
                            bio: p.bio || ""
                        }));
                    }
                })
                .catch(() => {});
        }
    }, [isAuthenticated]);

    const update = (key: keyof typeof form, value: string) =>
        setForm((prev) => ({ ...prev, [key]: value }));

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (!isAuthenticated) {
            toast("Please sign in to save your roommate profile", "info");
            navigate("/login", { state: { from: "/profile/create" } });
            return;
        }
        setSaving(true);
        try {
            await api.post("/profiles", {
                room: form.room || null,
                city: form.city,
                locality: form.locality,
                name: form.name,
                age: Number(form.age),
                gender: form.gender,
                profession: form.profession,
                education: form.education,
                organization: form.organization,
                caste: form.caste,
                religion: form.religion,
                languages: form.languages
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean),
                foodHabits: form.foodHabits,
                lifestyle: form.lifestyle,
                smoking: form.smoking,
                drinking: form.drinking,
                sleepSchedule: form.sleepSchedule,
                cleanliness: form.cleanliness,
                rentBudgetMin: Number(form.rentBudgetMin),
                rentBudgetMax: Number(form.rentBudgetMax),
                depositBudget: Number(form.depositBudget),
                preferredRoommateType: form.preferredRoommateType,
                bio: form.bio
            });
            toast("Roommate profile saved! Now discover compatible matches.", "success");
            navigate(
                form.room
                    ? `/roommates?roomId=${form.room}&city=${encodeURIComponent(form.city)}`
                    : `/roommates?city=${encodeURIComponent(form.city)}`
            );
        } catch (err) {
            toast(getErrorMessage(err, "Could not save profile"), "error");
        } finally {
            setSaving(false);
        }
    };

    return (
        <PageTransition className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
            <div className="mb-8">
                <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#c96f4a] mb-2">
                    <Sparkles className="w-3.5 h-3.5" />
                    Roommate Profile
                </div>
                <h1 className="text-2xl font-semibold text-[#f2f0ec]">
                    Build your <span className="text-gradient">compatibility profile</span>
                </h1>
                <p className="text-[#9e9990] mt-1.5 text-sm">
                    Link your profile to a property or locality so compatible roommates can compare habits and connect.
                </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
                {/* Linked Property */}
                <div className="glass-strong rounded-xl p-6 border border-[#2c2c28] space-y-4">
                    <h2 className="text-base font-bold text-[#f2f0ec] flex items-center gap-2">
                        <Building2 className="w-4 h-4 text-[#c96f4a]" />
                        Linked Property & Location
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="sm:col-span-2">
                            <label className="text-xs text-[#c9c4bc] mb-1.5 block">
                                Link to a specific room (optional)
                            </label>
                            <select
                                value={form.room}
                                onChange={(e) => {
                                    const selected = rooms.find((r) => r._id === e.target.value);
                                    setForm((prev) => ({
                                        ...prev,
                                        room: e.target.value,
                                        city: selected?.city || prev.city,
                                        locality: selected?.locality || prev.locality
                                    }));
                                }}
                                className="input-dark"
                            >
                                <option value="">Not linked to a specific room (search by locality)</option>
                                {rooms.map((r) => (
                                    <option key={r._id} value={r._id}>
                                        {r.title} — {r.locality}, {r.city}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className="text-xs text-[#c9c4bc] mb-1.5 block">City</label>
                            <input
                                required
                                value={form.city}
                                onChange={(e) => update("city", e.target.value)}
                                placeholder="Bengaluru"
                                className="input-dark"
                            />
                        </div>
                        <div>
                            <label className="text-xs text-[#c9c4bc] mb-1.5 block">Locality</label>
                            <input
                                required
                                value={form.locality}
                                onChange={(e) => update("locality", e.target.value)}
                                placeholder="Indiranagar"
                                className="input-dark"
                            />
                        </div>
                    </div>
                </div>

                {/* Personal & Background */}
                <div className="glass-strong rounded-xl p-6 border border-[#2c2c28] space-y-4">
                    <h2 className="text-base font-bold text-[#f2f0ec] flex items-center gap-2">
                        <UserCheck className="w-4 h-4 text-[#c96f4a]" />
                        Personal & Background Details
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="sm:col-span-2">
                            <label className="text-xs text-[#c9c4bc] mb-1.5 block">Full Name</label>
                            <input
                                required
                                value={form.name}
                                onChange={(e) => update("name", e.target.value)}
                                className="input-dark"
                            />
                        </div>
                        <div>
                            <label className="text-xs text-[#c9c4bc] mb-1.5 block">Age</label>
                            <input
                                type="number"
                                required
                                min={18}
                                max={80}
                                value={form.age}
                                onChange={(e) => update("age", e.target.value)}
                                className="input-dark"
                            />
                        </div>
                        <div>
                            <label className="text-xs text-[#c9c4bc] mb-1.5 block">Gender</label>
                            <select
                                value={form.gender}
                                onChange={(e) => update("gender", e.target.value)}
                                className="input-dark"
                            >
                                <option value="female">Female</option>
                                <option value="male">Male</option>
                                <option value="non-binary">Non-binary</option>
                                <option value="prefer-not-to-say">Prefer not to say</option>
                            </select>
                        </div>
                        <div>
                            <label className="text-xs text-[#c9c4bc] mb-1.5 block">Profession</label>
                            <input
                                required
                                value={form.profession}
                                onChange={(e) => update("profession", e.target.value)}
                                placeholder="Software Engineer / Student"
                                className="input-dark"
                            />
                        </div>
                        <div>
                            <label className="text-xs text-[#c9c4bc] mb-1.5 block">Education</label>
                            <input
                                required
                                value={form.education}
                                onChange={(e) => update("education", e.target.value)}
                                placeholder="B.Tech CSE"
                                className="input-dark"
                            />
                        </div>
                        <div>
                            <label className="text-xs text-[#c9c4bc] mb-1.5 block">College / Company</label>
                            <input
                                required
                                value={form.organization}
                                onChange={(e) => update("organization", e.target.value)}
                                placeholder="Frigga Cloud / IIT / etc."
                                className="input-dark"
                            />
                        </div>
                        <div>
                            <label className="text-xs text-[#c9c4bc] mb-1.5 block">
                                Caste (Optional)
                            </label>
                            <input
                                value={form.caste}
                                onChange={(e) => update("caste", e.target.value)}
                                placeholder="Optional / Prefer not to say"
                                className="input-dark"
                            />
                        </div>
                        <div>
                            <label className="text-xs text-[#c9c4bc] mb-1.5 block">
                                Religion (Optional)
                            </label>
                            <input
                                value={form.religion}
                                onChange={(e) => update("religion", e.target.value)}
                                placeholder="Optional / Prefer not to say"
                                className="input-dark"
                            />
                        </div>
                        <div className="sm:col-span-3">
                            <label className="text-xs text-[#c9c4bc] mb-1.5 block">
                                Languages Spoken (comma separated)
                            </label>
                            <input
                                value={form.languages}
                                onChange={(e) => update("languages", e.target.value)}
                                placeholder="English, Hindi, Kannada"
                                className="input-dark"
                            />
                        </div>
                    </div>
                </div>

                {/* Lifestyle & Habits */}
                <div className="glass-strong rounded-xl p-6 border border-[#2c2c28] space-y-4">
                    <h2 className="text-base font-bold text-[#f2f0ec] flex items-center gap-2">
                        <HeartHandshake className="w-4 h-4 text-[#8ac29d]" />
                        Lifestyle, Habits & Budget
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div>
                            <label className="text-xs text-[#c9c4bc] mb-1.5 block">Food Habits</label>
                            <select
                                value={form.foodHabits}
                                onChange={(e) => update("foodHabits", e.target.value)}
                                className="input-dark"
                            >
                                <option value="veg">Vegetarian</option>
                                <option value="eggetarian">Eggetarian</option>
                                <option value="non-veg">Non-Vegetarian</option>
                                <option value="vegan">Vegan</option>
                                <option value="jain">Jain</option>
                            </select>
                        </div>
                        <div>
                            <label className="text-xs text-[#c9c4bc] mb-1.5 block">Lifestyle</label>
                            <select
                                value={form.lifestyle}
                                onChange={(e) => update("lifestyle", e.target.value)}
                                className="input-dark"
                            >
                                <option value="balanced">Balanced</option>
                                <option value="quiet">Quiet & Private</option>
                                <option value="social">Social & Outgoing</option>
                                <option value="work-from-home">Work From Home</option>
                            </select>
                        </div>
                        <div>
                            <label className="text-xs text-[#c9c4bc] mb-1.5 block">Smoking</label>
                            <select
                                value={form.smoking}
                                onChange={(e) => update("smoking", e.target.value)}
                                className="input-dark"
                            >
                                <option value="no">No</option>
                                <option value="occasionally">Occasionally</option>
                                <option value="yes">Yes</option>
                            </select>
                        </div>
                        <div>
                            <label className="text-xs text-[#c9c4bc] mb-1.5 block">Drinking</label>
                            <select
                                value={form.drinking}
                                onChange={(e) => update("drinking", e.target.value)}
                                className="input-dark"
                            >
                                <option value="no">No</option>
                                <option value="socially">Socially</option>
                                <option value="yes">Yes</option>
                            </select>
                        </div>
                        <div>
                            <label className="text-xs text-[#c9c4bc] mb-1.5 block">Sleep Schedule</label>
                            <select
                                value={form.sleepSchedule}
                                onChange={(e) => update("sleepSchedule", e.target.value)}
                                className="input-dark"
                            >
                                <option value="early-bird">Early Bird</option>
                                <option value="night-owl">Night Owl</option>
                                <option value="flexible">Flexible</option>
                            </select>
                        </div>
                        <div>
                            <label className="text-xs text-[#c9c4bc] mb-1.5 block">Cleanliness</label>
                            <select
                                value={form.cleanliness}
                                onChange={(e) => update("cleanliness", e.target.value)}
                                className="input-dark"
                            >
                                <option value="neat-freak">Neat Freak</option>
                                <option value="tidy">Tidy</option>
                                <option value="moderate">Moderate</option>
                                <option value="relaxed">Relaxed</option>
                            </select>
                        </div>
                        <div>
                            <label className="text-xs text-[#c9c4bc] mb-1.5 block">Min Rent Budget (₹)</label>
                            <input
                                type="number"
                                required
                                value={form.rentBudgetMin}
                                onChange={(e) => update("rentBudgetMin", e.target.value)}
                                className="input-dark"
                            />
                        </div>
                        <div>
                            <label className="text-xs text-[#c9c4bc] mb-1.5 block">Max Rent Budget (₹)</label>
                            <input
                                type="number"
                                required
                                value={form.rentBudgetMax}
                                onChange={(e) => update("rentBudgetMax", e.target.value)}
                                className="input-dark"
                            />
                        </div>
                        <div>
                            <label className="text-xs text-[#c9c4bc] mb-1.5 block">Deposit Budget (₹)</label>
                            <input
                                type="number"
                                required
                                value={form.depositBudget}
                                onChange={(e) => update("depositBudget", e.target.value)}
                                className="input-dark"
                            />
                        </div>
                        <div className="sm:col-span-3">
                            <label className="text-xs text-[#c9c4bc] mb-1.5 block">
                                Type of Roommate You&apos;re Looking For
                            </label>
                            <textarea
                                required
                                minLength={5}
                                rows={2}
                                value={form.preferredRoommateType}
                                onChange={(e) => update("preferredRoommateType", e.target.value)}
                                placeholder="e.g. Clean, respectful working professional or student who communicates well about bills and chores."
                                className="input-dark resize-none"
                            />
                        </div>
                        <div className="sm:col-span-3">
                            <label className="text-xs text-[#c9c4bc] mb-1.5 block">Short Bio (Optional)</label>
                            <textarea
                                rows={2}
                                value={form.bio}
                                onChange={(e) => update("bio", e.target.value)}
                                placeholder="Interests, hobbies, weekend vibe..."
                                className="input-dark resize-none"
                            />
                        </div>
                    </div>
                </div>

                <div className="flex justify-end gap-3">
                    <button
                        type="button"
                        onClick={() => navigate("/roommates")}
                        className="btn-secondary px-6 py-3 rounded-xl text-sm"
                    >
                        Skip for now
                    </button>
                    <button
                        type="submit"
                        disabled={saving}
                        className="btn-primary px-8 py-3 rounded-xl text-sm flex items-center gap-2"
                    >
                        {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                        Save & Discover Roommates
                    </button>
                </div>
            </form>
        </PageTransition>
    );
}
