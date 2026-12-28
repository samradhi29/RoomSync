import RoommateProfile from "../models/roommateProfile.js";
import RoommateRequest from "../models/roommateRequest.js";
import Household from "../models/household.js";
import ShoppingItem from "../models/shoppingItem.js";
import Reminder from "../models/reminder.js";
import Room from "../models/rooms.js";
import { AppError, escapeRegex } from "../utils/helpers.js";

// ---- Roommate Profiles ----
export const upsertProfile = async (userId: string, data: Record<string, unknown>) => {
    const roomId = typeof data.room === "string" && data.room.trim() ? data.room : null;
    const profile = await RoommateProfile.findOneAndUpdate(
        { user: userId },
        { ...data, user: userId, room: roomId, isActive: true },
        { new: true, upsert: true, runValidators: true }
    )
        .populate("user", "name email profileImage")
        .populate("room", "title city locality rent images");

    return profile;
};

export const getMyProfile = async (userId: string) => {
    return RoommateProfile.findOne({ user: userId })
        .populate("user", "name email profileImage")
        .populate("room", "title city locality rent images");
};

export const getProfiles = async (filters: {
    roomId?: string;
    city?: string;
    locality?: string;
    foodHabits?: string;
    smoking?: string;
    drinking?: string;
    gender?: string;
}) => {
    const query: Record<string, unknown> = { isActive: true };
    if (filters.roomId) query.room = filters.roomId;
    if (filters.city) query.city = new RegExp(escapeRegex(filters.city), "i");
    if (filters.locality) query.locality = new RegExp(escapeRegex(filters.locality), "i");
    if (filters.foodHabits && filters.foodHabits !== "all") query.foodHabits = filters.foodHabits;
    if (filters.smoking && filters.smoking !== "all") query.smoking = filters.smoking;
    if (filters.drinking && filters.drinking !== "all") query.drinking = filters.drinking;
    if (filters.gender && filters.gender !== "all") query.gender = filters.gender;

    return RoommateProfile.find(query)
        .populate("user", "name email profileImage")
        .populate("room", "title city locality rent images")
        .sort({ updatedAt: -1 });
};

export const getProfileById = async (id: string) => {
    return RoommateProfile.findById(id)
        .populate("user", "name email profileImage")
        .populate("room", "title city locality rent images");
};

// ---- Roommate Requests ----
export const sendRoommateRequest = async (
    senderId: string,
    payload: { receiverId: string; roomId?: string | null; message?: string }
) => {
    if (senderId === payload.receiverId) {
        throw new AppError("You cannot send a roommate request to yourself", 400);
    }

    const senderProfile = await RoommateProfile.findOne({ user: senderId });
    if (!senderProfile) {
        throw new AppError(
            "Please create your roommate profile before sending a request so the other person can view your habits and background.",
            400
        );
    }

    const existing = await RoommateRequest.findOne({
        $or: [
            { sender: senderId, receiver: payload.receiverId },
            { sender: payload.receiverId, receiver: senderId }
        ],
        status: { $in: ["pending", "accepted"] }
    });

    if (existing) {
        throw new AppError("A request or connection already exists with this user", 409);
    }

    const request = await RoommateRequest.create({
        sender: senderId,
        receiver: payload.receiverId,
        room: payload.roomId || undefined,
        message: payload.message ?? ""
    });

    return request.populate([
        { path: "sender", select: "name email profileImage" },
        { path: "receiver", select: "name email profileImage" },
        { path: "room", select: "title city locality rent images" }
    ]);
};

export const getRoommateRequests = async (userId: string) => {
    const [incomingRaw, outgoingRaw] = await Promise.all([
        RoommateRequest.find({ receiver: userId })
            .populate("sender", "name email profileImage")
            .populate("receiver", "name email profileImage")
            .populate("room", "title city locality rent images")
            .populate("household", "name")
            .sort({ createdAt: -1 }),
        RoommateRequest.find({ sender: userId })
            .populate("sender", "name email profileImage")
            .populate("receiver", "name email profileImage")
            .populate("room", "title city locality rent images")
            .populate("household", "name")
            .sort({ createdAt: -1 })
    ]);

    const userIds = new Set<string>();
    for (const r of [...incomingRaw, ...outgoingRaw]) {
        if (r.sender && "_id" in r.sender) userIds.add(String(r.sender._id));
        if (r.receiver && "_id" in r.receiver) userIds.add(String(r.receiver._id));
    }

    const profiles = await RoommateProfile.find({ user: { $in: Array.from(userIds) } })
        .populate("user", "name email profileImage")
        .populate("room", "title city locality rent images")
        .lean();

    const profileMap = new Map<string, unknown>();
    for (const p of profiles) {
        const uid = p.user && typeof p.user === "object" && "_id" in p.user ? String(p.user._id) : String(p.user);
        profileMap.set(uid, p);
    }

    const attachProfiles = (r: (typeof incomingRaw)[number]) => {
        const obj = r.toObject() as unknown as Record<string, unknown>;
        const sid = r.sender && "_id" in r.sender ? String(r.sender._id) : String(r.sender);
        const rid = r.receiver && "_id" in r.receiver ? String(r.receiver._id) : String(r.receiver);
        obj.senderProfile = profileMap.get(sid) ?? null;
        obj.receiverProfile = profileMap.get(rid) ?? null;
        return obj;
    };

    return {
        incoming: incomingRaw.map(attachProfiles),
        outgoing: outgoingRaw.map(attachProfiles)
    };
};

export const respondToRequest = async (
    requestId: string,
    userId: string,
    status: "accepted" | "rejected"
) => {
    const request = await RoommateRequest.findById(requestId);
    if (!request) throw new AppError("Request not found", 404);
    if (request.receiver.toString() !== userId) {
        throw new AppError("Only the recipient can respond to this request", 403);
    }
    if (request.status !== "pending") {
        throw new AppError("This request has already been answered", 400);
    }

    request.status = status;

    let household = null;
    if (status === "accepted") {
        let roomTitle = "RoomSync Household";
        if (request.room) {
            const room = await Room.findById(request.room);
            if (room) {
                roomTitle = `${room.locality} Crew`;
            }
        }

        // Reuse an existing household for the same room & member, or create a fresh one
        const existingHousehold = request.room
            ? await Household.findOne({
                  room: request.room,
                  members: { $in: [request.sender, request.receiver] }
              })
            : null;

        for (const memberId of [request.sender, request.receiver]) {
            const memberHouseholds = await Household.find({ members: memberId }).select("_id");
            if (
                memberHouseholds.some(
                    (memberHousehold) =>
                        !existingHousehold ||
                        memberHousehold._id.toString() !== existingHousehold._id.toString()
                )
            ) {
                throw new AppError("You must leave your current household before joining another", 409);
            }
        }

        if (existingHousehold) {
            const memberSet = new Set(existingHousehold.members.map((m) => m.toString()));
            memberSet.add(request.sender.toString());
            memberSet.add(request.receiver.toString());
            existingHousehold.members = Array.from(memberSet) as unknown as typeof existingHousehold.members;
            await existingHousehold.save();
            household = existingHousehold;
        } else {
            household = await Household.create({
                name: roomTitle,
                room: request.room ?? undefined,
                members: [request.sender, request.receiver],
                createdBy: userId,
                description: "Shared household created automatically from accepted roommate match."
            });
        }

        request.household = household._id as typeof request.household;
    }

    await request.save();
    await request.populate([
        { path: "sender", select: "name email profileImage" },
        { path: "receiver", select: "name email profileImage" },
        { path: "room", select: "title city locality rent images" },
        { path: "household", select: "name members" }
    ]);

    return { request, household };
};

// ---- Households ----
export const assertMember = async (householdId: string, userId: string) => {
    const household = await Household.findById(householdId);
    if (!household) throw new AppError("Household not found", 404);
    const isMember = household.members.some((m) => m.toString() === userId);
    if (!isMember) throw new AppError("You are not a member of this household", 403);
    return household;
};

export const getUserHouseholds = async (userId: string) => {
    return Household.find({ members: userId })
        .populate("members", "name email profileImage")
        .populate("room", "title city locality rent deposit images address location")
        .sort({ updatedAt: -1 });
};

export const getHouseholdById = async (householdId: string, userId: string) => {
    await assertMember(householdId, userId);
    return Household.findById(householdId)
        .populate("members", "name email profileImage")
        .populate("room", "title city locality rent deposit images address location amenities");
};

export const createHousehold = async (
    userId: string,
    payload: { name: string; roomId?: string | null; description?: string }
) => {
    if (await Household.exists({ members: userId })) {
        throw new AppError("You must leave your current household before creating another", 409);
    }

    const household = await Household.create({
        name: payload.name,
        room: payload.roomId || undefined,
        members: [userId],
        createdBy: userId,
        description: payload.description ?? ""
    });
    return household.populate("members", "name email profileImage");
};

export const leaveHousehold = async (householdId: string, userId: string) => {
    const household = await assertMember(householdId, userId);
    household.members = household.members.filter((member) => member.toString() !== userId);
    await household.save();
    return { left: true };
};

// ---- Shared Shopping List ----
export const getShoppingItems = async (householdId: string, userId: string) => {
    await assertMember(householdId, userId);
    return ShoppingItem.find({ household: householdId })
        .populate("addedBy", "name email")
        .populate("boughtBy", "name email")
        .sort({ status: 1, createdAt: -1 });
};

export const addShoppingItem = async (
    householdId: string,
    userId: string,
    payload: Record<string, unknown>
) => {
    await assertMember(householdId, userId);
    const item = await ShoppingItem.create({
        ...payload,
        household: householdId,
        addedBy: userId
    });
    return item.populate("addedBy", "name email");
};

export const markItemBought = async (
    itemId: string,
    userId: string,
    payload: { actualCost?: number; splitStatus?: "none" | "split-now" | "split-later" }
) => {
    const item = await ShoppingItem.findById(itemId);
    if (!item) throw new AppError("Shopping item not found", 404);
    await assertMember(item.household.toString(), userId);

    item.status = "bought";
    item.boughtBy = userId as unknown as typeof item.boughtBy;
    item.boughtAt = new Date();
    if (payload.actualCost !== undefined) item.actualCost = payload.actualCost;
    if (payload.splitStatus !== undefined) item.splitStatus = payload.splitStatus;

    await item.save();
    return item.populate([
        { path: "addedBy", select: "name email" },
        { path: "boughtBy", select: "name email" }
    ]);
};

export const markItemUnbought = async (itemId: string, userId: string) => {
    const item = await ShoppingItem.findById(itemId);
    if (!item) throw new AppError("Shopping item not found", 404);
    await assertMember(item.household.toString(), userId);

    item.status = "pending";
    item.boughtBy = undefined;
    item.boughtAt = undefined;
    item.splitStatus = "none";

    await item.save();
    return item.populate("addedBy", "name email");
};

export const deleteShoppingItem = async (itemId: string, userId: string) => {
    const item = await ShoppingItem.findById(itemId);
    if (!item) throw new AppError("Shopping item not found", 404);
    await assertMember(item.household.toString(), userId);
    await item.deleteOne();
    return { deleted: true };
};

// ---- Reminders ----
export const getHouseholdReminders = async (householdId: string, userId: string) => {
    await assertMember(householdId, userId);
    return Reminder.find({ household: householdId })
        .populate("assignedTo", "name email")
        .populate("createdBy", "name email")
        .sort({ completed: 1, dueDate: 1 });
};

export const getMyReminders = async (userId: string) => {
    const households = await Household.find({ members: userId }).select("_id");
    const ids = households.map((h) => h._id);
    return Reminder.find({ household: { $in: ids } })
        .populate("household", "name")
        .populate("assignedTo", "name email")
        .populate("createdBy", "name email")
        .sort({ completed: 1, dueDate: 1 });
};

export const createReminder = async (
    householdId: string,
    userId: string,
    payload: Record<string, unknown>
) => {
    const household = await assertMember(householdId, userId);
    const assigned =
        Array.isArray(payload.assignedTo) && payload.assignedTo.length > 0
            ? payload.assignedTo
            : household.members;

    const reminder = await Reminder.create({
        ...payload,
        household: householdId,
        createdBy: userId,
        assignedTo: assigned
    });
    return reminder.populate([
        { path: "assignedTo", select: "name email" },
        { path: "createdBy", select: "name email" }
    ]);
};

export const toggleReminder = async (reminderId: string, userId: string) => {
    const reminder = await Reminder.findById(reminderId);
    if (!reminder) throw new AppError("Reminder not found", 404);
    await assertMember(reminder.household.toString(), userId);
    reminder.completed = !reminder.completed;
    await reminder.save();
    return reminder.populate([
        { path: "assignedTo", select: "name email" },
        { path: "createdBy", select: "name email" }
    ]);
};

export const deleteReminder = async (reminderId: string, userId: string) => {
    const reminder = await Reminder.findById(reminderId);
    if (!reminder) throw new AppError("Reminder not found", 404);
    await assertMember(reminder.household.toString(), userId);
    await reminder.deleteOne();
    return { deleted: true };
};
