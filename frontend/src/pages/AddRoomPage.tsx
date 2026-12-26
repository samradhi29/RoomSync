import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { MapPin, Plus, X, Loader2, Sparkles, Image as ImageIcon } from "lucide-react";
import { api, getErrorMessage } from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { DarkMapEmbed, PageTransition } from "../components/ui/MotionPrimitives";

const AMENITY_OPTIONS = [
    "WiFi",
    "AC",
    "Washing Machine",
    "Kitchen",
    "Power Backup",
    "Parking",
    "Security",
    "Balcony",
    "Gym",
    "Elevator",
    "Cook",
    "Maid",
    "Pet Friendly",
    "Housekeeping"
];

const CITY_PINS: Array<{ label: string; city: string; locality: string; lat: number; lng: number }> = [
    { label: "Indiranagar, BLR", city: "Bengaluru", locality: "Indiranagar", lat: 12.9716, lng: 77.6412 },
    { label: "Koramangala, BLR", city: "Bengaluru", locality: "Koramangala", lat: 12.9352, lng: 77.6245 },
    { label: "Bandra West, MUM", city: "Mumbai", locality: "Bandra West", lat: 19.0596, lng: 72.8295 },
    { label: "Cyber City, GGN", city: "Gurugram", locality: "DLF Phase 3", lat: 28.4949, lng: 77.0895 },
    { label: "Koregaon Park, PNQ", city: "Pune", locality: "Koregaon Park", lat: 18.5362, lng: 73.894 }
];

export default function AddRoomPage() {
    const { isAuthenticated } = useAuth();
    const { toast } = useToast();
    const navigate = useNavigate();

    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [city, setCity] = useState("Bengaluru");
    const [locality, setLocality] = useState("");
    const [address, setAddress] = useState("");
    const [lat, setLat] = useState(12.9716);
    const [lng, setLng] = useState(77.6412);
    const [rent, setRent] = useState("15000");
    const [deposit, setDeposit] = useState("40000");
    const [roomType, setRoomType] = useState<"private" | "single" | "shared">("private");
    const [listingKind, setListingKind] = useState<"owner" | "shared">("owner");
    const [furnishing, setFurnishing] = useState<"furnished" | "semi-furnished" | "unfurnished">("furnished");
    const [genderPreference, setGenderPreference] = useState<"any" | "male" | "female">("any");
    const [capacity, setCapacity] = useState("2");
    const [availableFrom, setAvailableFrom] = useState(
        new Date(Date.now() + 1000 * 60 * 60 * 24 * 5).toISOString().split("T")[0]
    );
    const [amenities, setAmenities] = useState<string[]>(["WiFi", "Kitchen", "Security"]);
    const [imageInput, setImageInput] = useState("");
    const [images, setImages] = useState<string[]>([
        "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=1200&q=80"
    ]);
    const [submitting, setSubmitting] = useState(false);

    const toggleAmenity = (item: string) => {
        setAmenities((prev) =>
            prev.includes(item) ? prev.filter((a) => a !== item) : [...prev, item]
        );
    };

    const addImage = () => {
        if (!imageInput.trim()) return;
        try {
            new URL(imageInput.trim());
            setImages((prev) => [...prev, imageInput.trim()]);
            setImageInput("");
        } catch {
            toast("Please enter a valid image URL", "error");
        }
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        if (!isAuthenticated) {
            toast("Please sign in to list a property", "info");
            navigate("/login", { state: { from: "/add-room" } });
            return;
        }
        setSubmitting(true);
        try {
            const { data } = await api.post("/rooms", {
                title,
                description,
                city,
                locality,
                address,
                location: { lat: Number(lat), lng: Number(lng) },
                rent: Number(rent),
                deposit: Number(deposit),
                roomType,
                listingKind,
                furnishing,
                genderPreference,
                capacity: Number(capacity),
                availableFrom,
                amenities,
                images
            });
            toast("Property listed successfully!", "success");
            navigate(`/rooms/${data.data._id}`);
        } catch (err) {
            toast(getErrorMessage(err, "Failed to create listing"), "error");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <PageTransition className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
            <div className="mb-8">
                <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#c96f4a] mb-2">
                    <Sparkles className="w-3.5 h-3.5" />
                    List a Room
                </div>
                <h1 className="text-2xl font-semibold text-[#f2f0ec]">
                    List your property or <span className="text-gradient">shared space</span>
                </h1>
                <p className="text-[#9e9990] mt-1.5 text-sm">
                    Whether you&apos;re an owner or already living in a flat looking for a roommate, publish it in minutes.
                </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
                {/* Listing Type & Basics */}
                <div className="glass-strong rounded-xl p-6 border border-[#2c2c28] space-y-5">
                    <h2 className="text-lg font-bold text-[#f2f0ec]">Property Basics</h2>

                    <div className="grid grid-cols-2 gap-3">
                        {[
                            { id: "owner" as const, title: "Property Owner", desc: "Listing a room or full unit" },
                            { id: "shared" as const, title: "Existing Tenant", desc: "Sharing an occupied flat" }
                        ].map((opt) => (
                            <button
                                key={opt.id}
                                type="button"
                                onClick={() => setListingKind(opt.id)}
                                className={`p-4 rounded-xl border text-left transition ${
                                    listingKind === opt.id
                                        ? "bg-[#c96f4a]/12 border-[#c96f4a]/60"
                                        : "bg-[#161614] border-[#262622] hover:border-white/20"
                                }`}
                            >
                                <p className="font-semibold text-[#f2f0ec] text-sm">{opt.title}</p>
                                <p className="text-xs text-[#9e9990] mt-0.5">{opt.desc}</p>
                            </button>
                        ))}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="sm:col-span-2">
                            <label className="text-xs font-medium text-[#c9c4bc] mb-1.5 block">
                                Listing Title
                            </label>
                            <input
                                required
                                minLength={5}
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="e.g. Sunlit 2BHK Private Room near Metro"
                                className="input-dark"
                            />
                        </div>

                        <div className="sm:col-span-2">
                            <label className="text-xs font-medium text-[#c9c4bc] mb-1.5 block">
                                Description (min 20 characters)
                            </label>
                            <textarea
                                required
                                minLength={20}
                                rows={3}
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder="Describe the space, vibe, nearby cafes/transit, and house rules..."
                                className="input-dark resize-none"
                            />
                        </div>

                        <div>
                            <label className="text-xs font-medium text-[#c9c4bc] mb-1.5 block">
                                Monthly Rent (₹)
                            </label>
                            <input
                                type="number"
                                required
                                min={1}
                                value={rent}
                                onChange={(e) => setRent(e.target.value)}
                                className="input-dark"
                            />
                        </div>
                        <div>
                            <label className="text-xs font-medium text-[#c9c4bc] mb-1.5 block">
                                Security Deposit (₹)
                            </label>
                            <input
                                type="number"
                                required
                                min={0}
                                value={deposit}
                                onChange={(e) => setDeposit(e.target.value)}
                                className="input-dark"
                            />
                        </div>

                        <div>
                            <label className="text-xs font-medium text-[#c9c4bc] mb-1.5 block">
                                Room Type
                            </label>
                            <select
                                value={roomType}
                                onChange={(e) => setRoomType(e.target.value as typeof roomType)}
                                className="input-dark"
                            >
                                <option value="private">Private Room</option>
                                <option value="single">Single / Studio</option>
                                <option value="shared">Shared Room</option>
                            </select>
                        </div>

                        <div>
                            <label className="text-xs font-medium text-[#c9c4bc] mb-1.5 block">
                                Furnishing
                            </label>
                            <select
                                value={furnishing}
                                onChange={(e) => setFurnishing(e.target.value as typeof furnishing)}
                                className="input-dark"
                            >
                                <option value="furnished">Furnished</option>
                                <option value="semi-furnished">Semi-Furnished</option>
                                <option value="unfurnished">Unfurnished</option>
                            </select>
                        </div>

                        <div>
                            <label className="text-xs font-medium text-[#c9c4bc] mb-1.5 block">
                                Gender Preference
                            </label>
                            <select
                                value={genderPreference}
                                onChange={(e) =>
                                    setGenderPreference(e.target.value as typeof genderPreference)
                                }
                                className="input-dark"
                            >
                                <option value="any">Any</option>
                                <option value="female">Female only</option>
                                <option value="male">Male only</option>
                            </select>
                        </div>

                        <div>
                            <label className="text-xs font-medium text-[#c9c4bc] mb-1.5 block">
                                Available From
                            </label>
                            <input
                                type="date"
                                required
                                value={availableFrom}
                                onChange={(e) => setAvailableFrom(e.target.value)}
                                className="input-dark"
                            />
                        </div>

                        <div>
                            <label className="text-xs font-medium text-[#c9c4bc] mb-1.5 block">
                                Flat Capacity
                            </label>
                            <input
                                type="number"
                                min={1}
                                max={10}
                                value={capacity}
                                onChange={(e) => setCapacity(e.target.value)}
                                className="input-dark"
                            />
                        </div>
                    </div>
                </div>

                {/* Location & Map Pin */}
                <div className="glass-strong rounded-xl p-6 border border-[#2c2c28] space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-lg font-bold text-[#f2f0ec] flex items-center gap-2">
                            <MapPin className="w-5 h-5 text-[#c96f4a]" />
                            Location & Map Pin
                        </h2>
                        <div className="flex flex-wrap gap-1.5">
                            {CITY_PINS.map((pin) => (
                                <button
                                    key={pin.label}
                                    type="button"
                                    onClick={() => {
                                        setCity(pin.city);
                                        setLocality(pin.locality);
                                        setLat(pin.lat);
                                        setLng(pin.lng);
                                    }}
                                    className="px-2.5 py-1 rounded-full text-[11px] bg-[#1f1f1c] border border-[#2c2c28] text-[#c9c4bc] hover:border-[#c96f4a]/50 hover:text-[#e5e1d8] transition"
                                >
                                    {pin.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <input
                            required
                            value={city}
                            onChange={(e) => setCity(e.target.value)}
                            placeholder="City"
                            className="input-dark"
                        />
                        <input
                            required
                            value={locality}
                            onChange={(e) => setLocality(e.target.value)}
                            placeholder="Locality (e.g. Indiranagar)"
                            className="input-dark"
                        />
                        <input
                            value={address}
                            onChange={(e) => setAddress(e.target.value)}
                            placeholder="Full street address or landmark"
                            className="input-dark sm:col-span-2"
                        />
                        <input
                            type="number"
                            step="any"
                            value={lat}
                            onChange={(e) => setLat(Number(e.target.value))}
                            placeholder="Latitude"
                            className="input-dark font-mono text-sm"
                        />
                        <input
                            type="number"
                            step="any"
                            value={lng}
                            onChange={(e) => setLng(Number(e.target.value))}
                            placeholder="Longitude"
                            className="input-dark font-mono text-sm"
                        />
                    </div>

                    <DarkMapEmbed lat={lat} lng={lng} label={`${locality || "Pin"}, ${city}`} heightClass="h-56" />
                </div>

                {/* Amenities & Photos */}
                <div className="glass-strong rounded-xl p-6 border border-[#2c2c28] space-y-5">
                    <div>
                        <h2 className="text-lg font-bold text-[#f2f0ec] mb-3">Facilities & Amenities</h2>
                        <div className="flex flex-wrap gap-2">
                            {AMENITY_OPTIONS.map((item) => {
                                const selected = amenities.includes(item);
                                return (
                                    <button
                                        key={item}
                                        type="button"
                                        onClick={() => toggleAmenity(item)}
                                        className={`px-3.5 py-1.5 rounded-xl text-xs font-medium border transition ${
                                            selected
                                                ? "bg-[#c96f4a]/18 border-[#c96f4a]/60 text-[#f2f0ec]"
                                                : "bg-[#1b1b19] border-[#2c2c28] text-[#9e9990] hover:text-[#f2f0ec]"
                                        }`}
                                    >
                                        {item}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="pt-4 border-t border-[#262622]">
                        <h2 className="text-lg font-bold text-[#f2f0ec] mb-3 flex items-center gap-2">
                            <ImageIcon className="w-5 h-5 text-[#c96f4a]" />
                            Photos
                        </h2>
                        <div className="flex gap-2">
                            <input
                                value={imageInput}
                                onChange={(e) => setImageInput(e.target.value)}
                                placeholder="Paste image URL (https://...)"
                                className="input-dark"
                            />
                            <button
                                type="button"
                                onClick={addImage}
                                className="btn-secondary px-4 rounded-xl text-sm flex items-center gap-1.5 shrink-0"
                            >
                                <Plus className="w-4 h-4" /> Add
                            </button>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
                            {images.map((url, idx) => (
                                <div key={`${url}-${idx}`} className="relative h-24 rounded-xl overflow-hidden border border-[#2c2c28] group">
                                    <img src={url} alt="" className="w-full h-full object-cover" />
                                    <button
                                        type="button"
                                        onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                                        className="absolute top-1.5 right-1.5 p-1 rounded-full bg-black/70 text-[#f2f0ec] opacity-0 group-hover:opacity-100 transition"
                                    >
                                        <X className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="flex justify-end gap-3">
                    <button
                        type="button"
                        onClick={() => navigate("/rooms")}
                        className="btn-secondary px-6 py-3 rounded-xl text-sm"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={submitting}
                        className="btn-primary px-8 py-3 rounded-xl text-sm flex items-center gap-2"
                    >
                        {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                        Publish Listing
                    </button>
                </div>
            </form>
        </PageTransition>
    );
}
