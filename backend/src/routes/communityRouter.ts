import { Router } from "express";
import protect from "../middlewares/auth.js";
import validate from "../middlewares/validate.js";
import {
    upsertProfileController,
    getMyProfileController,
    getProfilesController,
    getProfileByIdController,
    sendRequestController,
    getRequestsController,
    respondRequestController,
    getHouseholdsController,
    getHouseholdByIdController,
    createHouseholdController,
    leaveHouseholdController,
    getShoppingController,
    addShoppingController,
    buyShoppingController,
    unbuyShoppingController,
    deleteShoppingController,
    getHouseholdRemindersController,
    getMyRemindersController,
    createReminderController,
    toggleReminderController,
    deleteReminderController
} from "../controllers/communityController.js";
import {
    upsertProfileSchema,
    sendRequestSchema,
    respondRequestSchema,
    createHouseholdSchema,
    createShoppingItemSchema,
    buyShoppingItemSchema,
    createReminderSchema
} from "../validators/communityValidator.js";

export const profileRouter = Router();
profileRouter.get("/", getProfilesController);
profileRouter.get("/me", protect, getMyProfileController);
profileRouter.post("/", protect, validate(upsertProfileSchema), upsertProfileController);
profileRouter.get("/:id", getProfileByIdController);

export const requestRouter = Router();
requestRouter.use(protect);
requestRouter.get("/", getRequestsController);
requestRouter.post("/", validate(sendRequestSchema), sendRequestController);
requestRouter.patch("/:id/respond", validate(respondRequestSchema), respondRequestController);

export const householdRouter = Router();
householdRouter.use(protect);
householdRouter.get("/", getHouseholdsController);
householdRouter.post("/", validate(createHouseholdSchema), createHouseholdController);
householdRouter.delete("/:id/leave", leaveHouseholdController);
householdRouter.get("/:id", getHouseholdByIdController);
householdRouter.get("/:householdId/shopping", getShoppingController);
householdRouter.post(
    "/:householdId/shopping",
    validate(createShoppingItemSchema),
    addShoppingController
);
householdRouter.get("/:householdId/reminders", getHouseholdRemindersController);
householdRouter.post(
    "/:householdId/reminders",
    validate(createReminderSchema),
    createReminderController
);

export const shoppingRouter = Router();
shoppingRouter.use(protect);
shoppingRouter.patch("/:id/buy", validate(buyShoppingItemSchema), buyShoppingController);
shoppingRouter.patch("/:id/unbuy", unbuyShoppingController);
shoppingRouter.delete("/:id", deleteShoppingController);

export const reminderRouter = Router();
reminderRouter.use(protect);
reminderRouter.get("/my", getMyRemindersController);
reminderRouter.patch("/:id/toggle", toggleReminderController);
reminderRouter.delete("/:id", deleteReminderController);
