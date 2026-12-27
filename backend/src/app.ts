import express from "express";
import cors from "cors";
import helmet from "helmet";

import roomRouter from "./routes/roomrouter.js";
import authRouter from "./routes/authrouter.js";
import {
    profileRouter,
    requestRouter,
    householdRouter,
    shoppingRouter,
    reminderRouter
} from "./routes/communityRouter.js";
import expenseRouter from "./routes/expenseRouter.js";
import { notFoundHandler, errorHandler } from "./middlewares/errorHandler.js";

const app = express();

app.use(helmet());

const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
    .split(",")
    .map((origin) => origin.trim().replace(/\/+$/, ""))
    .filter(Boolean);

app.use(
    cors({
        origin: (origin, callback) => {
            if (!origin) return callback(null, true);
            const normalized = origin.replace(/\/+$/, "");
            if (allowedOrigins.includes(normalized)) {
                return callback(null, true);
            }
            return callback(new Error(`CORS blocked for origin: ${origin}`));
        },
        credentials: true
    })
);

app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));

app.get("/", (_req, res) => {
    res.status(200).json({
        success: true,
        message: "RoomSync API is running",
        modules: {
            auth: "/api/v1/auth",
            rooms: "/api/v1/rooms",
            profiles: "/api/v1/profiles",
            requests: "/api/v1/requests",
            households: "/api/v1/households",
            shopping: "/api/v1/shopping",
            reminders: "/api/v1/reminders",
            expenses: "/api/v1/households/:householdId/expenses"
        }
    });
});

app.use("/api/v1/auth", authRouter);
app.use("/api/v1/rooms", roomRouter);
app.use("/api/v1/profiles", profileRouter);
app.use("/api/v1/requests", requestRouter);
app.use("/api/v1/households", householdRouter);
app.use("/api/v1/shopping", shoppingRouter);
app.use("/api/v1/reminders", reminderRouter);

app.use("/api/v1", expenseRouter);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
