export interface User {
    id: string;
    _id?: string;
    name: string;
    email: string;
    profileImage?: string;
}

export interface Room {
    _id: string;
    title: string;
    description: string;
    city: string;
    locality: string;
    address?: string;
    location?: { lat: number; lng: number };
    rent: number;
    deposit: number;
    roomType: "single" | "shared" | "private";
    listingKind?: "owner" | "shared";
    furnishing: "furnished" | "semi-furnished" | "unfurnished";
    genderPreference?: "any" | "male" | "female";
    capacity?: number;
    availableFrom: string;
    amenities: string[];
    images: string[];
    owner: User | string;
    status: "available" | "occupied";
    createdAt?: string;
}

export interface Booking {
    _id: string;
    room: Room;
    user: User;
    owner: User;
    moveInDate: string;
    message?: string;
    status: "pending" | "approved" | "rejected";
    createdAt: string;
}

export interface RoommateProfile {
    _id: string;
    user: User;
    room?: Room | null;
    city: string;
    locality: string;
    name: string;
    age: number;
    gender: "male" | "female" | "non-binary" | "prefer-not-to-say";
    profession: string;
    education: string;
    organization: string;
    caste?: string;
    religion?: string;
    languages: string[];
    foodHabits: "veg" | "non-veg" | "eggetarian" | "vegan" | "jain";
    lifestyle: "quiet" | "social" | "balanced" | "work-from-home";
    smoking: "no" | "occasionally" | "yes";
    drinking: "no" | "socially" | "yes";
    sleepSchedule: "early-bird" | "night-owl" | "flexible";
    cleanliness: "neat-freak" | "tidy" | "moderate" | "relaxed";
    rentBudgetMin: number;
    rentBudgetMax: number;
    depositBudget: number;
    preferredRoommateType: string;
    bio?: string;
    updatedAt?: string;
}

export interface RoommateRequest {
    _id: string;
    sender: User;
    receiver: User;
    senderProfile?: RoommateProfile | null;
    receiverProfile?: RoommateProfile | null;
    room?: Room | null;
    message?: string;
    status: "pending" | "accepted" | "rejected";
    household?: { _id: string; name: string } | null;
    createdAt: string;
}

export interface Household {
    _id: string;
    name: string;
    room?: Room | null;
    members: User[];
    createdBy: string;
    description?: string;
    createdAt?: string;
}

export interface ShoppingItem {
    _id: string;
    household: string;
    name: string;
    quantity: string;
    category: "groceries" | "essentials" | "cleaning" | "utilities" | "other";
    notes?: string;
    addedBy: User;
    status: "pending" | "bought";
    boughtBy?: User | null;
    boughtAt?: string | null;
    estimatedCost?: number;
    actualCost?: number;
    splitStatus: "none" | "split-now" | "split-later";
    createdAt?: string;
}

export interface Reminder {
    _id: string;
    household: string | { _id: string; name: string };
    title: string;
    description?: string;
    type: "shopping" | "payment" | "chore" | "general";
    priority: "low" | "medium" | "high";
    dueDate: string;
    assignedTo: User[];
    createdBy: User;
    completed: boolean;
    createdAt?: string;
}

// ---- Splitwise Module Types (Frontend-Only Adapter until Code0 Backend is built) ----
export interface ExpenseSplitShare {
    userId: string;
    userName: string;
    amount: number;
    settled: boolean;
    settledAt?: string | null;
}

export interface ExpenseRecord {
    id: string;
    householdId: string;
    title: string;
    category: "groceries" | "utilities" | "rent" | "essentials" | "food" | "other";
    totalAmount: number;
    paidById: string;
    paidByName: string;
    splitMode: "equal" | "custom";
    status: "split" | "pending-split";
    shares: ExpenseSplitShare[];
    dueDate?: string;
    notes?: string;
    sourceShoppingItemId?: string;
    createdAt: string;
}

export interface MemberBalance {
    userId: string;
    userName: string;
    totalPaid: number;
    totalOwed: number;
    toReceive: number;
    toPay: number;
    netBalance: number;
}

export interface SettlementRecord {
    id: string;
    householdId: string;
    expenseId: string;
    expenseTitle: string;
    fromUserId: string;
    fromUserName: string;
    toUserId: string;
    toUserName: string;
    amount: number;
    status: "pending" | "received";
    dueDate?: string;
    receivedAt?: string | null;
}
