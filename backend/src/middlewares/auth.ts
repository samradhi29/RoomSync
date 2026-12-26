
import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";

interface JwtPayload {
    userId: string;
}

const protect: RequestHandler = (req, res, next) => {
    const authorization = req.headers.authorization;

    if (!authorization?.startsWith("Bearer ")) {
        res.status(401).json({
            success: false,
            message: "Authentication required"
        });
        return;
    }

    const token = authorization.split(" ")[1];
    const secret = process.env.JWT_SECRET;

    if (!secret) {
        res.status(500).json({
            success: false,
            message: "Authentication configuration error"
        });
        return;
    }

    try {
        const decoded = jwt.verify(token, secret) as JwtPayload;

        if (!decoded.userId) {
            res.status(401).json({
                success: false,
                message: "Invalid authentication token"
            });
            return;
        }

        req.userId = decoded.userId;
        next();
    } catch {
        res.status(401).json({
            success: false,
            message: "Invalid or expired token"
        });
    }
};

export default protect;
