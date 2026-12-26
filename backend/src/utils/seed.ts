import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import connectDatabase from "../config/database.js";
import User from "../models/user.js";
import Room from "../models/rooms.js";
import RoommateProfile from "../models/roommateProfile.js";
import Household from "../models/household.js";
import ShoppingItem from "../models/shoppingItem.js";
import Reminder from "../models/reminder.js";
import RoommateRequest from "../models/roommateRequest.js";
import Expense from "../models/expense.js";

const seed = async () => {
    await connectDatabase();

    console.log("Clearing existing demo records...");
    await Promise.all([
        User.deleteMany({}),
        Room.deleteMany({}),
        RoommateProfile.deleteMany({}),
        Household.deleteMany({}),
        ShoppingItem.deleteMany({}),
        Reminder.deleteMany({}),
        RoommateRequest.deleteMany({}),
        Expense.deleteMany({})
    ]);

    const hashedPassword = await bcrypt.hash("RoomSync@123", 12);

    const [aarav, meera, kabir, ananya] = await User.insertMany([
        { name: "Aarav Sharma", email: "aarav@roomsync.dev", password: hashedPassword },
        { name: "Meera Nair", email: "meera@roomsync.dev", password: hashedPassword },
        { name: "Kabir Verma", email: "kabir@roomsync.dev", password: hashedPassword },
        { name: "Ananya Iyer", email: "ananya@roomsync.dev", password: hashedPassword }
    ]);

    const rooms = await Room.insertMany([
        {
            title: "Sunlit 2BHK Private Suite near Indiranagar Metro",
            description:
                "Modern corner-unit apartment with floor-to-ceiling windows, high-speed fiber WiFi, dedicated WFH desk, modular kitchen, and walking distance to cafes and metro station. Ideal for young tech professionals looking for a peaceful, vibrant space.",
            city: "Bengaluru",
            locality: "Indiranagar",
            address: "100 Feet Road, HAL 2nd Stage, Indiranagar, Bengaluru",
            location: { lat: 12.9716, lng: 77.6412 },
            rent: 18500,
            deposit: 50000,
            roomType: "private",
            listingKind: "shared",
            furnishing: "furnished",
            genderPreference: "any",
            capacity: 2,
            availableFrom: new Date("2027-01-05"),
            amenities: ["WiFi", "AC", "Washing Machine", "Kitchen", "Power Backup", "Parking", "Security", "Balcony"],
            images: [
                "https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?w=1200&q=80",
                "https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?w=1200&q=80",
                "https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?w=1200&q=80"
            ],
            owner: aarav._id,
            status: "available"
        },
        {
            title: "Designer Loft Studio in Koramangala 4th Block",
            description:
                "Minimalist dark-wood and glass studio room inside a gated residential lane. Comes with smart lock access, RO water purifier, balcony overlooking lush trees, and 24/7 CCTV surveillance.",
            city: "Bengaluru",
            locality: "Koramangala",
            address: "80 Feet Road, 4th Block, Koramangala, Bengaluru",
            location: { lat: 12.9352, lng: 77.6245 },
            rent: 14500,
            deposit: 40000,
            roomType: "single",
            listingKind: "owner",
            furnishing: "furnished",
            genderPreference: "any",
            capacity: 1,
            availableFrom: new Date("2027-01-10"),
            amenities: ["WiFi", "AC", "Gym", "Security", "Power Backup", "Kitchen"],
            images: [
                "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?w=1200&q=80",
                "https://images.unsplash.com/photo-1493809842364-78817add7ffb?w=1200&q=80"
            ],
            owner: meera._id,
            status: "available"
        },
        {
            title: "Spacious 3BHK Shared Flat in HSR Layout Sector 2",
            description:
                "Looking for a friendly flatmate to take the master bedroom with attached balcony and wardrobe. Full kitchen setup with maid and cook already arranged.",
            city: "Bengaluru",
            locality: "HSR Layout",
            address: "27th Main Road, Sector 2, HSR Layout, Bengaluru",
            location: { lat: 12.9121, lng: 77.6446 },
            rent: 11000,
            deposit: 30000,
            roomType: "shared",
            listingKind: "shared",
            furnishing: "semi-furnished",
            genderPreference: "any",
            capacity: 3,
            availableFrom: new Date("2027-01-01"),
            amenities: ["WiFi", "Washing Machine", "Cook", "Maid", "Parking", "Balcony"],
            images: [
                "https://images.unsplash.com/photo-1560185007-cde436f6a4d0?w=1200&q=80",
                "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=1200&q=80"
            ],
            owner: kabir._id,
            status: "available"
        },
        {
            title: "Bandra West Sea-Breeze Private Bedroom",
            description:
                "Calm and cozy private room inside a renovated 2BHK near Pali Hill. Excellent natural cross-ventilation, vibrant neighborhood with cafes, gyms, and quick transit.",
            city: "Mumbai",
            locality: "Bandra West",
            address: "16th Road, Pali Hill, Bandra West, Mumbai",
            location: { lat: 19.0596, lng: 72.8295 },
            rent: 26000,
            deposit: 75000,
            roomType: "private",
            listingKind: "shared",
            furnishing: "furnished",
            genderPreference: "female",
            capacity: 2,
            availableFrom: new Date("2027-01-15"),
            amenities: ["WiFi", "AC", "Security", "Elevator", "Kitchen", "Washing Machine"],
            images: [
                "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=1200&q=80",
                "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?w=1200&q=80"
            ],
            owner: ananya._id,
            status: "available"
        },
        {
            title: "Modern Cyberhub Tech Park Co-Living Space",
            description:
                "Fully serviced co-living twin/private room with weekly housekeeping, high-speed internet, terrace lounge, and chill community events every weekend.",
            city: "Gurugram",
            locality: "DLF Phase 3",
            address: "U-Block, DLF Phase 3, Cyber City, Gurugram",
            location: { lat: 28.4949, lng: 77.0895 },
            rent: 16000,
            deposit: 32000,
            roomType: "private",
            listingKind: "owner",
            furnishing: "furnished",
            genderPreference: "any",
            capacity: 2,
            availableFrom: new Date("2027-01-03"),
            amenities: ["WiFi", "AC", "Gym", "Power Backup", "Security", "Housekeeping"],
            images: [
                "https://images.unsplash.com/photo-1598928506311-c55ded91a20c?w=1200&q=80",
                "https://images.unsplash.com/photo-1554995207-c18c203602cb?w=1200&q=80"
            ],
            owner: aarav._id,
            status: "available"
        },
        {
            title: "Peaceful Koregaon Park Garden Flat",
            description:
                "Airy ground-floor garden apartment surrounded by banyan trees. Quiet street, fast WiFi, bike parking, and walking distance to coworking spaces.",
            city: "Pune",
            locality: "Koregaon Park",
            address: "Lane 6, Koregaon Park, Pune",
            location: { lat: 18.5362, lng: 73.894 },
            rent: 12500,
            deposit: 30000,
            roomType: "single",
            listingKind: "owner",
            furnishing: "semi-furnished",
            genderPreference: "any",
            capacity: 2,
            availableFrom: new Date("2027-01-12"),
            amenities: ["WiFi", "Garden", "Parking", "Kitchen", "Power Backup", "Pet Friendly"],
            images: [
                "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?w=1200&q=80",
                "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=1200&q=80"
            ],
            owner: kabir._id,
            status: "available"
        }
    ]);

    await RoommateProfile.insertMany([
        {
            user: aarav._id,
            room: rooms[0]._id,
            city: "Bengaluru",
            locality: "Indiranagar",
            name: "Aarav Sharma",
            age: 24,
            gender: "male",
            profession: "Software Engineer",
            education: "B.Tech Computer Science",
            organization: "Razorpay",
            caste: "General",
            religion: "Hindu",
            languages: ["English", "Hindi"],
            foodHabits: "veg",
            lifestyle: "balanced",
            smoking: "no",
            drinking: "socially",
            sleepSchedule: "flexible",
            cleanliness: "tidy",
            rentBudgetMin: 12000,
            rentBudgetMax: 20000,
            depositBudget: 50000,
            preferredRoommateType: "Clean, respectful working professional or student who enjoys occasional weekend dinners.",
            bio: "Building full-stack apps by day, exploring filter coffee spots and bouldering gyms on weekends."
        },
        {
            user: meera._id,
            room: rooms[0]._id,
            city: "Bengaluru",
            locality: "Indiranagar",
            name: "Meera Nair",
            age: 23,
            gender: "female",
            profession: "Product Designer",
            education: "B.Des",
            organization: "Swiggy",
            caste: "Prefer not to say",
            religion: "Hindu",
            languages: ["English", "Malayalam", "Hindi"],
            foodHabits: "eggetarian",
            lifestyle: "work-from-home",
            smoking: "no",
            drinking: "no",
            sleepSchedule: "early-bird",
            cleanliness: "neat-freak",
            rentBudgetMin: 14000,
            rentBudgetMax: 22000,
            depositBudget: 55000,
            preferredRoommateType: "Organized, calm, non-smoker who values quiet weekday mornings.",
            bio: "Design systems enthusiast, plant parent, and amateur sourdough baker."
        },
        {
            user: kabir._id,
            room: rooms[2]._id,
            city: "Bengaluru",
            locality: "HSR Layout",
            name: "Kabir Verma",
            age: 25,
            gender: "male",
            profession: "Data Analyst",
            education: "M.Sc Data Science",
            organization: "CRED",
            caste: "General",
            religion: "Prefer not to say",
            languages: ["English", "Hindi", "Punjabi"],
            foodHabits: "non-veg",
            lifestyle: "social",
            smoking: "occasionally",
            drinking: "socially",
            sleepSchedule: "night-owl",
            cleanliness: "moderate",
            rentBudgetMin: 9000,
            rentBudgetMax: 15000,
            depositBudget: 35000,
            preferredRoommateType: "Chill flatmate open to FIFA nights, cooking together, and transparent expense splitting.",
            bio: "Big on running, cricket analytics, and late-night chai sessions."
        },
        {
            user: ananya._id,
            room: rooms[3]._id,
            city: "Mumbai",
            locality: "Bandra West",
            name: "Ananya Iyer",
            age: 24,
            gender: "female",
            profession: "UX Researcher",
            education: "M.Des",
            organization: "Dream11",
            caste: "Prefer not to say",
            religion: "Hindu",
            languages: ["English", "Tamil", "Hindi"],
            foodHabits: "veg",
            lifestyle: "quiet",
            smoking: "no",
            drinking: "socially",
            sleepSchedule: "early-bird",
            cleanliness: "tidy",
            rentBudgetMin: 18000,
            rentBudgetMax: 28000,
            depositBudget: 75000,
            preferredRoommateType: "Warm, independent flatmate who keeps shared spaces clean and communicates clearly.",
            bio: "Bookworm, sunrise jogger at Carter Road, and lover of Carnatic fusion."
        }
    ]);

    const household = await Household.create({
        name: "Indiranagar Crew",
        room: rooms[0]._id,
        members: [aarav._id, meera._id, kabir._id],
        createdBy: aarav._id,
        description: "Our shared flat on 100 Feet Road — groceries, reminders & expense splitting."
    });

    await ShoppingItem.insertMany([
        {
            household: household._id,
            name: "Cold-pressed Olive Oil (1L)",
            quantity: "1 bottle",
            category: "groceries",
            addedBy: meera._id,
            status: "pending",
            estimatedCost: 850
        },
        {
            household: household._id,
            name: "Dishwasher Pods & Sponge Pack",
            quantity: "1 pack",
            category: "cleaning",
            addedBy: aarav._id,
            status: "pending",
            estimatedCost: 420
        },
        {
            household: household._id,
            name: "Almond Milk & Oats",
            quantity: "2 cartons + 1kg",
            category: "groceries",
            addedBy: kabir._id,
            status: "bought",
            boughtBy: aarav._id,
            boughtAt: new Date(Date.now() - 1000 * 60 * 60 * 5),
            estimatedCost: 650,
            actualCost: 680,
            splitStatus: "split-later"
        },
        {
            household: household._id,
            name: "Water Can Refill (20L)",
            quantity: "2 cans",
            category: "essentials",
            addedBy: meera._id,
            status: "bought",
            boughtBy: meera._id,
            boughtAt: new Date(Date.now() - 1000 * 60 * 60 * 24),
            estimatedCost: 160,
            actualCost: 160,
            splitStatus: "split-now"
        }
    ]);

    await Expense.insertMany([
        {
            household: household._id,
            title: "ACT Fibernet WiFi (Monthly)",
            category: "utilities",
            totalAmount: 1500,
            paidBy: aarav._id,
            splitMode: "equal",
            status: "split",
            shares: [
                { user: aarav._id, amount: 500, settled: true },
                { user: meera._id, amount: 500, settled: false },
                { user: kabir._id, amount: 500, settled: false }
            ],
            dueDate: new Date(Date.now() + 1000 * 60 * 60 * 48),
            notes: "Bill due on the 1st of the month"
        },
        {
            household: household._id,
            title: "Almond Milk & Oats",
            category: "groceries",
            totalAmount: 680,
            paidBy: aarav._id,
            splitMode: "equal",
            status: "pending-split",
            notes: "Saved via Split Later from Shared Shopping List"
        }
    ]);

    await Reminder.insertMany([
        {
            household: household._id,
            title: "Pay monthly fiber WiFi bill",
            description: "ACT Fibernet ₹1,415 due on the 1st of the month",
            type: "payment",
            priority: "high",
            dueDate: new Date(Date.now() + 1000 * 60 * 60 * 36),
            assignedTo: [aarav._id, meera._id, kabir._id],
            createdBy: aarav._id,
            completed: false
        },
        {
            household: household._id,
            title: "Pick up Olive Oil & Dishwasher Pods",
            description: "Before weekend cooking — check shared shopping list",
            type: "shopping",
            priority: "medium",
            dueDate: new Date(Date.now() + 1000 * 60 * 60 * 24),
            assignedTo: [kabir._id, meera._id],
            createdBy: meera._id,
            completed: false
        },
        {
            household: household._id,
            title: "Settle pending Almond Milk split",
            description: "Aarav has ₹680 waiting in Split Later queue",
            type: "payment",
            priority: "medium",
            dueDate: new Date(Date.now() + 1000 * 60 * 60 * 72),
            assignedTo: [aarav._id],
            createdBy: aarav._id,
            completed: false
        }
    ]);

    await RoommateRequest.create({
        sender: ananya._id,
        receiver: aarav._id,
        room: rooms[0]._id,
        message: "Hey Aarav! Moving to Bengaluru next month and loved your Indiranagar 2BHK vibe.",
        status: "pending"
    });

    console.log("Seed complete! Demo login credentials:");
    console.log("  Email: aarav@roomsync.dev | Password: RoomSync@123");
    console.log("  Email: meera@roomsync.dev | Password: RoomSync@123");
    await mongoose.disconnect();
};

seed().catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
});
