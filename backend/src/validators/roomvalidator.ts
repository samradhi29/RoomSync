import { z } from "zod";

export const createRoomSchema = z.object({
    title: z.string().trim().min(5, "Title must be at least 5 characters").max(120),
    description: z.string().trim().min(20, "Description must be at least 20 characters").max(1500),
    city: z.string().trim().min(2, "City is required"),
    locality: z.string().trim().min(2, "Locality is required"),
    address: z.string().trim().max(300).optional(),
    location: z
        .object({
            lat: z.number().min(-90).max(90),
            lng: z.number().min(-180).max(180)
        })
        .optional(),
    rent: z.number().positive("Rent must be greater than 0"),
    deposit: z.number().min(0, "Deposit cannot be negative"),
    roomType: z.enum(["single", "shared", "private"]),
    listingKind: z.enum(["owner", "shared"]).default("owner"),
    furnishing: z.enum(["furnished", "semi-furnished", "unfurnished"]),
    genderPreference: z.enum(["any", "male", "female"]).default("any"),
    capacity: z.number().int().min(1).max(10).default(2),
    availableFrom: z.coerce.date(),
    amenities: z.array(z.string().trim()).optional(),
    images: z.array(z.string().url("Each image must be a valid URL")).optional()
});

export const updateRoomSchema = createRoomSchema.partial().extend({
    status: z.enum(["available", "occupied"]).optional()
});

export const createBookingSchema = z.object({
    roomId: z.string().trim().min(1),
    moveInDate: z.coerce.date(),
    message: z.string().trim().max(500).optional()
});

export const updateBookingStatusSchema = z.object({
    status: z.enum(["approved", "rejected"])
});
