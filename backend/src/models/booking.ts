import mongoose, { Schema, Document } from "mongoose";

export interface IBooking extends Document {
    room: mongoose.Types.ObjectId;
    user: mongoose.Types.ObjectId;
    owner: mongoose.Types.ObjectId;
    moveInDate: Date;
    message?: string;
    status: "pending" | "approved" | "rejected";
}

const bookingSchema = new Schema<IBooking>(
    {
        room: { type: Schema.Types.ObjectId, ref: "Room", required: true, index: true },
        user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
        owner: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
        moveInDate: { type: Date, required: true },
        message: { type: String, trim: true, maxlength: 500, default: "" },
        status: {
            type: String,
            enum: ["pending", "approved", "rejected"],
            default: "pending"
        }
    },
    { timestamps: true }
);

bookingSchema.index({ room: 1, user: 1, status: 1 });

const Booking = mongoose.model<IBooking>("Booking", bookingSchema);

export default Booking;
