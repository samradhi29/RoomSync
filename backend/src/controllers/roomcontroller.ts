import type { Request, Response } from "express";
import {
    createRoom,
    getRooms,
    getRoomById,
    getMyRooms,
    updateRoom,
    deleteRoom,
    createBooking,
    getUserBookings,
    updateBookingStatus
} from "../services/roomservice.js";
import { getParamId } from "../utils/helpers.js";

export const createRoomController = async (req: Request, res: Response) => {
    const room = await createRoom({
        ...req.body,
        owner: req.userId!
    });

    res.status(201).json({
        success: true,
        message: "Room listed successfully",
        data: room
    });
};

export const getRoomsController = async (req: Request, res: Response) => {
    const { city, locality, search, roomType, furnishing, listingKind, minRent, maxRent, sort } =
        req.query;

    const rooms = await getRooms({
        city: city as string | undefined,
        locality: locality as string | undefined,
        search: search as string | undefined,
        roomType: roomType as string | undefined,
        furnishing: furnishing as string | undefined,
        listingKind: listingKind as string | undefined,
        minRent: minRent ? Number(minRent) : undefined,
        maxRent: maxRent ? Number(maxRent) : undefined,
        sort: sort as string | undefined
    });

    res.status(200).json({
        success: true,
        count: rooms.length,
        data: rooms
    });
};

export const getMyRoomsController = async (req: Request, res: Response) => {
    const rooms = await getMyRooms(req.userId!);
    res.status(200).json({ success: true, count: rooms.length, data: rooms });
};

export const getRoomByIdController = async (req: Request, res: Response) => {
    const room = await getRoomById(getParamId(req.params.id));

    if (!room) {
        res.status(404).json({ success: false, message: "Room not found" });
        return;
    }

    res.status(200).json({ success: true, data: room });
};

export const updateRoomController = async (req: Request, res: Response) => {
    const room = await updateRoom(getParamId(req.params.id), req.userId!, req.body);
    res.status(200).json({ success: true, message: "Room updated", data: room });
};

export const deleteRoomController = async (req: Request, res: Response) => {
    await deleteRoom(getParamId(req.params.id), req.userId!);
    res.status(200).json({ success: true, message: "Room deleted" });
};

export const createBookingController = async (req: Request, res: Response) => {
    const booking = await createBooking(req.userId!, req.body);
    res.status(201).json({
        success: true,
        message: "Booking request sent to property owner",
        data: booking
    });
};

export const getMyBookingsController = async (req: Request, res: Response) => {
    const bookings = await getUserBookings(req.userId!);
    res.status(200).json({ success: true, data: bookings });
};

export const updateBookingStatusController = async (req: Request, res: Response) => {
    const booking = await updateBookingStatus(
        getParamId(req.params.id),
        req.userId!,
        req.body.status
    );
    res.status(200).json({
        success: true,
        message: `Booking ${req.body.status}`,
        data: booking
    });
};
