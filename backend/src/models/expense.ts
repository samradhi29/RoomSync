import mongoose, { Schema, Document } from "mongoose";

export type ExpenseCategory = "groceries" | "utilities" | "rent" | "essentials" | "food" | "other";
export type ExpenseSplitMode = "equal" | "custom";
export type ExpenseStatus = "split" | "pending-split";

export interface IExpenseShare {
    user: mongoose.Types.ObjectId;
    amount: number;
    settled: boolean;
    settledAt: Date | null;
}

export interface IExpense extends Document {
    household: mongoose.Types.ObjectId;
    title: string;
    category: ExpenseCategory;
    totalAmount: number;
    paidBy: mongoose.Types.ObjectId;
    splitMode: ExpenseSplitMode;
    status: ExpenseStatus;
    shares: IExpenseShare[];
    dueDate?: Date | null;
    notes?: string;
    sourceShoppingItem?: mongoose.Types.ObjectId | null;
}

const expenseShareSchema = new Schema<IExpenseShare>(
    {
        user: { type: Schema.Types.ObjectId, ref: "User", required: true },
        amount: { type: Number, required: true, min: 0 },
        settled: { type: Boolean, default: false },
        settledAt: { type: Date, default: null }
    },
    { _id: false }
);

const expenseSchema = new Schema<IExpense>(
    {
        household: { type: Schema.Types.ObjectId, ref: "Household", required: true },
        title: { type: String, required: true, trim: true },
        category: {
            type: String,
            enum: ["groceries", "utilities", "rent", "essentials", "food", "other"],
            default: "other"
        },
        totalAmount: { type: Number, required: true, min: 0.01 },
        paidBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
        splitMode: { type: String, enum: ["equal", "custom"], default: "equal" },
        status: { type: String, enum: ["split", "pending-split"], default: "split" },
        shares: { type: [expenseShareSchema], default: [] },
        dueDate: { type: Date, default: null },
        notes: { type: String, trim: true, default: "" },
        sourceShoppingItem: {
            type: Schema.Types.ObjectId,
            ref: "ShoppingItem",
            default: null
        }
    },
    { timestamps: true }
);

expenseSchema.index({ household: 1, status: 1 });

const Expense = mongoose.model<IExpense>("Expense", expenseSchema);

export default Expense;
