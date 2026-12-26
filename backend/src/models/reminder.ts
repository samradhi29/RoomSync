import mongoose, { Schema, Document } from "mongoose";

export interface IReminder extends Document {
    household: mongoose.Types.ObjectId;
    title: string;
    description?: string;
    type: "shopping" | "payment" | "chore" | "general";
    priority: "low" | "medium" | "high";
    dueDate: Date;
    assignedTo: mongoose.Types.ObjectId[];
    createdBy: mongoose.Types.ObjectId;
    completed: boolean;
}

const reminderSchema = new Schema<IReminder>(
    {
        household: { type: Schema.Types.ObjectId, ref: "Household", required: true, index: true },
        title: { type: String, required: true, trim: true },
        description: { type: String, trim: true, maxlength: 300, default: "" },
        type: {
            type: String,
            enum: ["shopping", "payment", "chore", "general"],
            default: "general"
        },
        priority: {
            type: String,
            enum: ["low", "medium", "high"],
            default: "medium"
        },
        dueDate: { type: Date, required: true },
        assignedTo: [{ type: Schema.Types.ObjectId, ref: "User" }],
        createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
        completed: { type: Boolean, default: false }
    },
    { timestamps: true }
);

const Reminder = mongoose.model<IReminder>("Reminder", reminderSchema);

export default Reminder;
