import mongoose, { Schema, Document } from "mongoose";

export interface IRoommateRequest extends Document {
    sender: mongoose.Types.ObjectId;
    receiver: mongoose.Types.ObjectId;
    room?: mongoose.Types.ObjectId;
    message?: string;
    status: "pending" | "accepted" | "rejected";
    household?: mongoose.Types.ObjectId;
}

const roommateRequestSchema = new Schema<IRoommateRequest>(
    {
        sender: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
        receiver: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
        room: { type: Schema.Types.ObjectId, ref: "Room", default: null },
        message: { type: String, trim: true, maxlength: 500, default: "" },
        status: {
            type: String,
            enum: ["pending", "accepted", "rejected"],
            default: "pending"
        },
        household: { type: Schema.Types.ObjectId, ref: "Household", default: null }
    },
    { timestamps: true }
);

roommateRequestSchema.index({ sender: 1, receiver: 1, room: 1 });

const RoommateRequest = mongoose.model<IRoommateRequest>("RoommateRequest", roommateRequestSchema);

export default RoommateRequest;
