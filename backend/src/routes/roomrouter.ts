import { Router } from "express";
import {
    createRoomController,
    getRoomsController,
    getMyRoomsController,
    getRoomByIdController,
    updateRoomController,
    deleteRoomController,
    createBookingController,
    getMyBookingsController,
    updateBookingStatusController
} from "../controllers/roomcontroller.js";
import validate from "../middlewares/validate.js";
import protect from "../middlewares/auth.js";
import {
    createRoomSchema,
    updateRoomSchema,
    createBookingSchema,
    updateBookingStatusSchema
} from "../validators/roomvalidator.js";

const router = Router();

router.get("/", getRoomsController);
router.get("/mine", protect, getMyRoomsController);
router.post("/", protect, validate(createRoomSchema), createRoomController);

// Bookings
router.get("/bookings/my", protect, getMyBookingsController);
router.post("/bookings", protect, validate(createBookingSchema), createBookingController);
router.patch(
    "/bookings/:id/status",
    protect,
    validate(updateBookingStatusSchema),
    updateBookingStatusController
);

router.get("/:id", getRoomByIdController);
router.patch("/:id", protect, validate(updateRoomSchema), updateRoomController);
router.delete("/:id", protect, deleteRoomController);

export default router;
