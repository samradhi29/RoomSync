import mongoose, { Schema, Document } from "mongoose";

export interface IRoommateProfile extends Document {
    user: mongoose.Types.ObjectId;
    room?: mongoose.Types.ObjectId;
    city: string;
    locality: string;
    name: string;
    age: number;
    gender: "male" | "female" | "non-binary" | "prefer-not-to-say";
    profession: string;
    education: string;
    organization: string;
    caste?: string;
    religion?: string;
    languages: string[];
    foodHabits: "veg" | "non-veg" | "eggetarian" | "vegan" | "jain";
    lifestyle: "quiet" | "social" | "balanced" | "work-from-home";
    smoking: "no" | "occasionally" | "yes";
    drinking: "no" | "socially" | "yes";
    sleepSchedule: "early-bird" | "night-owl" | "flexible";
    cleanliness: "neat-freak" | "tidy" | "moderate" | "relaxed";
    rentBudgetMin: number;
    rentBudgetMax: number;
    depositBudget: number;
    preferredRoommateType: string;
    bio?: string;
    isActive: boolean;
}

const roommateProfileSchema = new Schema<IRoommateProfile>(
    {
        user: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
        room: { type: Schema.Types.ObjectId, ref: "Room", default: null, index: true },
        city: { type: String, required: true, trim: true, index: true },
        locality: { type: String, required: true, trim: true, index: true },
        name: { type: String, required: true, trim: true },
        age: { type: Number, required: true, min: 18, max: 80 },
        gender: {
            type: String,
            enum: ["male", "female", "non-binary", "prefer-not-to-say"],
            required: true
        },
        profession: { type: String, required: true, trim: true },
        education: { type: String, required: true, trim: true },
        organization: { type: String, required: true, trim: true },
        caste: { type: String, trim: true, default: "" },
        religion: { type: String, trim: true, default: "" },
        languages: { type: [String], default: [] },
        foodHabits: {
            type: String,
            enum: ["veg", "non-veg", "eggetarian", "vegan", "jain"],
            required: true
        },
        lifestyle: {
            type: String,
            enum: ["quiet", "social", "balanced", "work-from-home"],
            required: true
        },
        smoking: {
            type: String,
            enum: ["no", "occasionally", "yes"],
            required: true
        },
        drinking: {
            type: String,
            enum: ["no", "socially", "yes"],
            required: true
        },
        sleepSchedule: {
            type: String,
            enum: ["early-bird", "night-owl", "flexible"],
            required: true
        },
        cleanliness: {
            type: String,
            enum: ["neat-freak", "tidy", "moderate", "relaxed"],
            required: true
        },
        rentBudgetMin: { type: Number, required: true, min: 0 },
        rentBudgetMax: { type: Number, required: true, min: 0 },
        depositBudget: { type: Number, required: true, min: 0 },
        preferredRoommateType: { type: String, required: true, trim: true, maxlength: 500 },
        bio: { type: String, trim: true, maxlength: 600, default: "" },
        isActive: { type: Boolean, default: true }
    },
    { timestamps: true }
);

const RoommateProfile = mongoose.model<IRoommateProfile>("RoommateProfile", roommateProfileSchema);

export default RoommateProfile;
