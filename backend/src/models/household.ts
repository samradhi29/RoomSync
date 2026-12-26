import mongoose, { Schema, Document } from "mongoose";

export interface IHousehold extends Document {
    name: string;
    room?: mongoose.Types.ObjectId;
    members: mongoose.Types.ObjectId[];
    createdBy: mongoose.Types.ObjectId;
    description?: string;
}

const householdSchema = new Schema<IHousehold>(
    {
        name: { type: String, required: true, trim: true },
        room: { type: Schema.Types.ObjectId, ref: "Room", default: null },
        members: [{ type: Schema.Types.ObjectId, ref: "User", required: true }],
        createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
        description: { type: String, trim: true, default: "" }
    },
    { timestamps: true }
);

householdSchema.index({ members: 1 });

const Household = mongoose.model<IHousehold>("Household", householdSchema);

export default Household;
