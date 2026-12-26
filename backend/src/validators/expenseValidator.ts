import { z } from "zod";

const shareSchema = z.object({
    user: z.string().regex(/^[a-f\d]{24}$/i, "A valid user ID is required"),
    amount: z.number().min(0).multipleOf(0.01)
});

const sharesEqualTotal = (
    shares: Array<{ amount: number }>,
    totalAmount: number,
    ctx: z.RefinementCtx
) => {
    const sharesTotal = shares.reduce((sum, share) => sum + share.amount, 0);
    if (Math.abs(sharesTotal - totalAmount) > 0.5) {
        ctx.addIssue({
            code: "custom",
            path: ["shares"],
            message: "Share amounts must equal the total amount within 0.50"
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
        sourceShoppingItem: z
            .string()
            .regex(/^[a-f\d]{24}$/i, "A valid shopping item ID is required")
            .optional()
    })
    .superRefine((expense, ctx) => {
        if (expense.status === "split") {
            sharesEqualTotal(expense.shares, expense.totalAmount, ctx);
        }
    });

export const splitExpenseSchema = z.object({
    splitMode: z.enum(["equal", "custom"]),
    shares: z.array(shareSchema).min(1),
    dueDate: z.coerce.date().optional()
});
