import mongoose, { Schema, Document } from "mongoose";

export interface IShoppingItem extends Document {
    household: mongoose.Types.ObjectId;
    name: string;
    quantity: string;
    category: "groceries" | "essentials" | "cleaning" | "utilities" | "other";
    notes?: string;
    addedBy: mongoose.Types.ObjectId;
    status: "pending" | "bought";
    boughtBy?: mongoose.Types.ObjectId;
    boughtAt?: Date;
    estimatedCost?: number;
    actualCost?: number;
    splitStatus: "none" | "split-now" | "split-later";
}

const shoppingItemSchema = new Schema<IShoppingItem>(
    {
        household: { type: Schema.Types.ObjectId, ref: "Household", required: true, index: true },
        name: { type: String, required: true, trim: true },
        quantity: { type: String, trim: true, default: "1" },
        category: {
            type: String,
            enum: ["groceries", "essentials", "cleaning", "utilities", "other"],
            default: "groceries"
        },
        notes: { type: String, trim: true, maxlength: 200, default: "" },
        addedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
        status: {
            type: String,
            enum: ["pending", "bought"],
            default: "pending"
        },
        boughtBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
        boughtAt: { type: Date, default: null },
        estimatedCost: { type: Number, min: 0, default: 0 },
        actualCost: { type: Number, min: 0, default: 0 },
        splitStatus: {
            type: String,
            enum: ["none", "split-now", "split-later"],
            default: "none"
        }
    },
    { timestamps: true }
);

const ShoppingItem = mongoose.model<IShoppingItem>("ShoppingItem", shoppingItemSchema);

export default ShoppingItem;
