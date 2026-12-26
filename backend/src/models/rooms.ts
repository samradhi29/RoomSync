import mongoose, { Schema, Document } from "mongoose";

export interface IRoom extends Document {
    title: string;
    description: string;
    city: string;
    locality: string;
    address?: string;
    location: {
        lat: number;
        lng: number;
    };
    rent: number;
    deposit: number;
    roomType: "single" | "shared" | "private";
    listingKind: "owner" | "shared";
    furnishing: "furnished" | "semi-furnished" | "unfurnished";
    genderPreference: "any" | "male" | "female";
    capacity: number;
    availableFrom: Date;
    amenities: string[];
    images: string[];
    owner: mongoose.Types.ObjectId;
    status: "available" | "occupied";
}

const roomSchema = new Schema<IRoom>(
    {
        title: { type: String, required: true, trim: true },
        description: { type: String, required: true, trim: true },
        city: { type: String, required: true, trim: true, index: true },
        locality: { type: String, required: true, trim: true, index: true },
        address: { type: String, trim: true, default: "" },
        location: {
            lat: { type: Number, default: 12.9352 },
            lng: { type: Number, default: 77.6245 }
        },
        rent: { type: Number, required: true, min: 0 },
        deposit: { type: Number, required: true, min: 0 },
        roomType: {
            type: String,
            enum: ["single", "shared", "private"],
            required: true
        },
        listingKind: {
            type: String,
            enum: ["owner", "shared"],
            default: "owner"
        },
        furnishing: {
            type: String,
            enum: ["furnished", "semi-furnished", "unfurnished"],
            required: true
        },
        genderPreference: {
            type: String,
            enum: ["any", "male", "female"],
            default: "any"
        },
        capacity: { type: Number, default: 2, min: 1, max: 10 },
        availableFrom: { type: Date, required: true },
        amenities: { type: [String], default: [] },
        images: { type: [String], default: [] },
        owner: { type: Schema.Types.ObjectId, ref: "User", required: true },
        status: {
            type: String,
            enum: ["available", "occupied"],
            default: "available"
        }
    },
    { timestamps: true }
);

const Room = mongoose.model<IRoom>("Room", roomSchema);

export default Room;
