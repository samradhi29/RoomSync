import Room from "../models/rooms.js";
import Booking from "../models/booking.js";
import { AppError, escapeRegex } from "../utils/helpers.js";

export interface RoomFilters {
    city?: string;
    locality?: string;
    search?: string;
    roomType?: string;
    furnishing?: string;
    listingKind?: string;
    minRent?: number;
    maxRent?: number;
    sort?: string;
}

export const createRoom = async (data: Record<string, unknown>) => {
    return Room.create(data);
};

export const getRooms = async (filters: RoomFilters) => {
    const query: Record<string, unknown> = { status: "available" };

    if (filters.city) {
        query.city = new RegExp(escapeRegex(filters.city), "i");
    }
    if (filters.locality) {
        query.locality = new RegExp(escapeRegex(filters.locality), "i");
    }
    if (filters.search) {
        const regex = new RegExp(escapeRegex(filters.search), "i");
        query.$or = [
            { title: regex },
            { description: regex },
            { city: regex },
            { locality: regex },
            { amenities: regex }
        ];
    }
    if (filters.roomType && filters.roomType !== "all") {
        query.roomType = filters.roomType;
    }
    if (filters.furnishing && filters.furnishing !== "all") {
        query.furnishing = filters.furnishing;
    }
    if (filters.listingKind && filters.listingKind !== "all") {
        query.listingKind = filters.listingKind;
    }
    if (filters.minRent !== undefined || filters.maxRent !== undefined) {
        const rentFilter: Record<string, number> = {};
        if (filters.minRent !== undefined && !Number.isNaN(filters.minRent)) {
            rentFilter.$gte = filters.minRent;
        }
        if (filters.maxRent !== undefined && !Number.isNaN(filters.maxRent)) {
            rentFilter.$lte = filters.maxRent;
        }
        if (Object.keys(rentFilter).length > 0) {
            query.rent = rentFilter;
        }
    }

    let sortObj: Record<string, 1 | -1> = { createdAt: -1 };
    if (filters.sort === "rent-asc") sortObj = { rent: 1 };
    if (filters.sort === "rent-desc") sortObj = { rent: -1 };

    return Room.find(query)
        .populate("owner", "name email profileImage")
        .sort(sortObj);
};

export const getRoomById = async (roomId: string) => {
    return Room.findById(roomId).populate("owner", "name email profileImage");
};

export const getMyRooms = async (userId: string) => {
    return Room.find({ owner: userId }).sort({ createdAt: -1 });
};

export const updateRoom = async (roomId: string, userId: string, data: Record<string, unknown>) => {
    const room = await Room.findById(roomId);
    if (!room) throw new AppError("Room not found", 404);
    if (room.owner.toString() !== userId) {
        throw new AppError("Not authorized to edit this room", 403);
    }
    Object.assign(room, data);
    await room.save();
    return room.populate("owner", "name email profileImage");
};

export const deleteRoom = async (roomId: string, userId: string) => {
    const room = await Room.findById(roomId);
    if (!room) throw new AppError("Room not found", 404);
    if (room.owner.toString() !== userId) {
        throw new AppError("Not authorized to delete this room", 403);
    }
    await room.deleteOne();
    return { deleted: true };
};

export const createBooking = async (
    userId: string,
    payload: { roomId: string; moveInDate: Date; message?: string }
) => {
    const room = await Room.findById(payload.roomId);
    if (!room) throw new AppError("Room not found", 404);
    if (room.status === "occupied") {
        throw new AppError("This property is already occupied", 409);
    }
    if (room.owner.toString() === userId) {
        throw new AppError("You cannot book your own property", 400);
    }

    const existing = await Booking.findOne({
        room: room._id,
        user: userId,
        status: "pending"
    });
    if (existing) {
        throw new AppError("You already have a pending booking request for this property", 409);
    }

    const booking = await Booking.create({
        room: room._id,
        user: userId,
        owner: room.owner,
        moveInDate: payload.moveInDate,
        message: payload.message ?? ""
    });

    return booking.populate([
        { path: "room", select: "title city locality rent images" },
        { path: "user", select: "name email" },
        { path: "owner", select: "name email" }
    ]);
};

export const getUserBookings = async (userId: string) => {
    const [sent, received] = await Promise.all([
        Booking.find({ user: userId })
            .populate("room", "title city locality rent images status")
            .populate("owner", "name email")
            .sort({ createdAt: -1 }),
        Booking.find({ owner: userId })
            .populate("room", "title city locality rent images status")
            .populate("user", "name email")
            .sort({ createdAt: -1 })
    ]);
    return { sent, received };
};

export const updateBookingStatus = async (
    bookingId: string,
    ownerId: string,
    status: "approved" | "rejected"
) => {
    const booking = await Booking.findById(bookingId);
    if (!booking) throw new AppError("Booking not found", 404);
    if (booking.owner.toString() !== ownerId) {
        throw new AppError("Only the property owner can respond to this booking", 403);
    }
    if (booking.status !== "pending") {
        throw new AppError("This booking has already been decided", 409);
    }

    if (status === "approved") {
        const room = await Room.findById(booking.room);
        if (!room) throw new AppError("Room not found", 404);

        const claimedBooking = await Booking.findOneAndUpdate(
            { _id: booking._id, status: "pending" },
            { $set: { status: "approved" } },
            { new: true }
        );
        if (!claimedBooking) {
            throw new AppError("This booking has already been decided", 409);
        }

        const occupiedRoom = await Room.findOneAndUpdate(
            { _id: room._id, status: "available" },
            { $set: { status: "occupied" } },
            { new: true }
        );
        if (!occupiedRoom) {
            await Booking.updateOne(
                { _id: claimedBooking._id, status: "approved" },
                { $set: { status: "pending" } }
            );
            throw new AppError("This property is already occupied", 409);
        }

        await Booking.updateMany(
            {
                room: room._id,
                _id: { $ne: claimedBooking._id },
                status: "pending"
            },
            { $set: { status: "rejected" } }
        );
    } else {
        const decidedBooking = await Booking.findOneAndUpdate(
            { _id: booking._id, status: "pending" },
            { $set: { status } },
            { new: true }
        );
        if (!decidedBooking) {
            throw new AppError("This booking has already been decided", 409);
        }
    }

    const updatedBooking = await Booking.findById(booking._id);
    if (!updatedBooking) throw new AppError("Booking not found", 404);
    return updatedBooking.populate([
        { path: "room", select: "title city locality rent images" },
        { path: "user", select: "name email" }
    ]);
};
