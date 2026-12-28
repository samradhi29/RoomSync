import type { Request, Response } from "express";
import {
    upsertProfile,
    getMyProfile,
    getProfiles,
    getProfileById,
    sendRoommateRequest,
    getRoommateRequests,
    respondToRequest,
    getUserHouseholds,
    getHouseholdById,
    createHousehold,
    leaveHousehold,
    getShoppingItems,
    addShoppingItem,
    markItemBought,
    markItemUnbought,
    deleteShoppingItem,
    getHouseholdReminders,
    getMyReminders,
    createReminder,
    toggleReminder,
    deleteReminder
} from "../services/communityService.js";
import { getParamId } from "../utils/helpers.js";

// Profiles
export const upsertProfileController = async (req: Request, res: Response) => {
    const profile = await upsertProfile(req.userId!, req.body);
    res.status(200).json({ success: true, message: "Roommate profile saved", data: profile });
};

export const getMyProfileController = async (req: Request, res: Response) => {
    const profile = await getMyProfile(req.userId!);
    res.status(200).json({ success: true, data: profile });
};

export const getProfilesController = async (req: Request, res: Response) => {
    const { roomId, city, locality, foodHabits, smoking, drinking, gender } = req.query;
    const profiles = await getProfiles({
        roomId: roomId as string | undefined,
        city: city as string | undefined,
        locality: locality as string | undefined,
        foodHabits: foodHabits as string | undefined,
        smoking: smoking as string | undefined,
        drinking: drinking as string | undefined,
        gender: gender as string | undefined
    });
    res.status(200).json({ success: true, count: profiles.length, data: profiles });
};

export const getProfileByIdController = async (req: Request, res: Response) => {
    const profile = await getProfileById(getParamId(req.params.id));
    if (!profile) {
        res.status(404).json({ success: false, message: "Profile not found" });
        return;
    }
    res.status(200).json({ success: true, data: profile });
};

// Requests
export const sendRequestController = async (req: Request, res: Response) => {
    const request = await sendRoommateRequest(req.userId!, req.body);
    res.status(201).json({ success: true, message: "Roommate request sent", data: request });
};

export const getRequestsController = async (req: Request, res: Response) => {
    const data = await getRoommateRequests(req.userId!);
    res.status(200).json({ success: true, data });
};

export const respondRequestController = async (req: Request, res: Response) => {
    const result = await respondToRequest(
        getParamId(req.params.id),
        req.userId!,
        req.body.status
    );
    res.status(200).json({
        success: true,
        message:
            req.body.status === "accepted"
                ? "Request accepted! Household group ready."
                : "Request rejected",
        data: result
    });
};

// Households
export const getHouseholdsController = async (req: Request, res: Response) => {
    const households = await getUserHouseholds(req.userId!);
    res.status(200).json({ success: true, count: households.length, data: households });
};

export const getHouseholdByIdController = async (req: Request, res: Response) => {
    const household = await getHouseholdById(getParamId(req.params.id), req.userId!);
    res.status(200).json({ success: true, data: household });
};

export const createHouseholdController = async (req: Request, res: Response) => {
    const household = await createHousehold(req.userId!, req.body);
    res.status(201).json({ success: true, message: "Household created", data: household });
};

export const leaveHouseholdController = async (req: Request, res: Response) => {
    await leaveHousehold(getParamId(req.params.id), req.userId!);
    res.status(200).json({ success: true, message: "You left the household" });
};

// Shopping
export const getShoppingController = async (req: Request, res: Response) => {
    const items = await getShoppingItems(getParamId(req.params.householdId), req.userId!);
    res.status(200).json({ success: true, count: items.length, data: items });
};

export const addShoppingController = async (req: Request, res: Response) => {
    const item = await addShoppingItem(getParamId(req.params.householdId), req.userId!, req.body);
    res.status(201).json({ success: true, message: "Item added to shopping list", data: item });
};

export const buyShoppingController = async (req: Request, res: Response) => {
    const item = await markItemBought(getParamId(req.params.id), req.userId!, req.body);
    res.status(200).json({ success: true, message: "Item marked as bought", data: item });
};

export const unbuyShoppingController = async (req: Request, res: Response) => {
    const item = await markItemUnbought(getParamId(req.params.id), req.userId!);
    res.status(200).json({ success: true, message: "Item moved back to pending", data: item });
};

export const deleteShoppingController = async (req: Request, res: Response) => {
    await deleteShoppingItem(getParamId(req.params.id), req.userId!);
    res.status(200).json({ success: true, message: "Shopping item removed" });
};

// Reminders
export const getHouseholdRemindersController = async (req: Request, res: Response) => {
    const reminders = await getHouseholdReminders(getParamId(req.params.householdId), req.userId!);
    res.status(200).json({ success: true, count: reminders.length, data: reminders });
};

export const getMyRemindersController = async (req: Request, res: Response) => {
    const reminders = await getMyReminders(req.userId!);
    res.status(200).json({ success: true, count: reminders.length, data: reminders });
};

export const createReminderController = async (req: Request, res: Response) => {
    const reminder = await createReminder(
        getParamId(req.params.householdId),
        req.userId!,
        req.body
    );
    res.status(201).json({ success: true, message: "Reminder created", data: reminder });
};

export const toggleReminderController = async (req: Request, res: Response) => {
    const reminder = await toggleReminder(getParamId(req.params.id), req.userId!);
    res.status(200).json({ success: true, data: reminder });
};

export const deleteReminderController = async (req: Request, res: Response) => {
    await deleteReminder(getParamId(req.params.id), req.userId!);
    res.status(200).json({ success: true, message: "Reminder deleted" });
};
