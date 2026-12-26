import type { RequestHandler, ErrorRequestHandler } from "express";
import mongoose from "mongoose";

export const notFoundHandler: RequestHandler = (req, res) => {
    res.status(404).json({
        success: false,
        message: `Route not found: ${req.method} ${req.originalUrl}`
    });
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
    if (err instanceof mongoose.Error.CastError) {
        res.status(400).json({
            success: false,
            message: `Invalid ${err.path}: ${String(err.value)}`
        });
        return;
    }

    if (err instanceof mongoose.Error.ValidationError) {
        const errors = Object.values(err.errors).map((issue) => ({
            field: issue.path,
            message: issue.message
        }));
        res.status(400).json({
            success: false,
            message: "Database validation failed",
            errors
        });
        return;
    }

    if (typeof err === "object" && err !== null && "code" in err && err.code === 11000) {
        res.status(409).json({
            success: false,
            message: "A record with this unique value already exists"
        });
        return;
    }

    if (err instanceof SyntaxError && "status" in err && err.status === 400) {
        res.status(400).json({
            success: false,
            message: "Invalid JSON payload"
        });
        return;
    }

    const statusCode =
        typeof err === "object" && err !== null && "statusCode" in err && typeof err.statusCode === "number"
            ? err.statusCode
            : 500;

    const message =
        err instanceof Error && statusCode < 500
            ? err.message
            : "Internal server error";

    console.error("[RoomSync Error]", err);

    res.status(statusCode).json({
        success: false,
        message
    });
};
