import { z } from "zod";

export const upsertProfileSchema = z.object({
    room: z.string().trim().nullable().optional(),
    city: z.string().trim().min(2, "City is required"),
    locality: z.string().trim().min(2, "Locality is required"),
    name: z.string().trim().min(2).max(80),
    age: z.number().int().min(18, "Must be at least 18").max(80),
    gender: z.enum(["male", "female", "non-binary", "prefer-not-to-say"]),
    profession: z.string().trim().min(2).max(80),
    education: z.string().trim().min(2).max(100),
    organization: z.string().trim().min(2).max(120),
    caste: z.string().trim().max(60).optional(),
    religion: z.string().trim().max(60).optional(),
    languages: z.array(z.string().trim()).default([]),
    foodHabits: z.enum(["veg", "non-veg", "eggetarian", "vegan", "jain"]),
    lifestyle: z.enum(["quiet", "social", "balanced", "work-from-home"]),
    smoking: z.enum(["no", "occasionally", "yes"]),
    drinking: z.enum(["no", "socially", "yes"]),
    sleepSchedule: z.enum(["early-bird", "night-owl", "flexible"]),
    cleanliness: z.enum(["neat-freak", "tidy", "moderate", "relaxed"]),
    rentBudgetMin: z.number().min(0),
    rentBudgetMax: z.number().positive(),
    depositBudget: z.number().min(0),
    preferredRoommateType: z.string().trim().min(5).max(500),
    bio: z.string().trim().max(600).optional()
});

export const sendRequestSchema = z.object({
    receiverId: z.string().trim().min(1),
    roomId: z.string().trim().nullable().optional(),
    message: z.string().trim().max(500).optional()
});

export const respondRequestSchema = z.object({
    status: z.enum(["accepted", "rejected"])
});

export const createHouseholdSchema = z.object({
    name: z.string().trim().min(3).max(80),
    roomId: z.string().trim().nullable().optional(),
    description: z.string().trim().max(300).optional()
});

export const createShoppingItemSchema = z.object({
    name: z.string().trim().min(1, "Item name is required").max(100),
    quantity: z.string().trim().min(1).max(40).default("1"),
    category: z.enum(["groceries", "essentials", "cleaning", "utilities", "other"]).default("groceries"),
    notes: z.string().trim().max(200).optional(),
    estimatedCost: z.number().min(0).optional()
});

export const buyShoppingItemSchema = z.object({
    actualCost: z.number().min(0).optional(),
    splitStatus: z.enum(["none", "split-now", "split-later"]).optional()
});

export const createReminderSchema = z.object({
    title: z.string().trim().min(2).max(120),
    description: z.string().trim().max(300).optional(),
    type: z.enum(["shopping", "payment", "chore", "general"]).default("general"),
    priority: z.enum(["low", "medium", "high"]).default("medium"),
    dueDate: z.coerce.date(),
    assignedTo: z.array(z.string()).optional()
});
