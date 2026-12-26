import { z } from "zod";

const shareSchema = z.object({
    user: z.string().regex(/^[a-f\d]{24}$/i, "Valid member ID required"),
    amount: z.number().min(0).multipleOf(0.01)
});

const sharesMatchTotal = (
    shares: Array<{ amount: number }>,
    total: number,
    ctx: z.RefinementCtx
) => {
    const sum = shares.reduce((amount, share) => amount + share.amount, 0);
    if (Math.abs(sum - total) > 0.01) {
        ctx.addIssue({
            code: "custom",
            path: ["shares"],
            message: "Shares must add up to the exact total amount"
        });
    }
};

export const createExpenseSchema = z
    .object({
        title: z.string().trim().min(1).max(120),
        category: z.enum(["groceries", "utilities", "rent", "essentials", "food", "other"]),
        totalAmount: z.number().positive(),
        splitMode: z.enum(["equal", "custom"]).default("equal"),
        status: z.enum(["split", "pending-split"]).default("split"),
        shares: z.array(shareSchema).default([]),
        dueDate: z.coerce.date().optional(),
        notes: z.string().trim().max(500).optional(),
        sourceShoppingItem: z.string().regex(/^[a-f\d]{24}$/i).optional()
    })
    .superRefine((expense, ctx) => {
        if (expense.status === "split") {
            sharesMatchTotal(expense.shares, expense.totalAmount, ctx);
        }
    });

export const splitExpenseSchema = z.object({
    splitMode: z.enum(["equal", "custom"]),
    shares: z.array(shareSchema).min(1),
    dueDate: z.coerce.date().optional()
});
