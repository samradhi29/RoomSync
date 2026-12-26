import type { Request, Response } from "express";
import { registerUser, loginUser } from "../services/authservice.js";
import User from "../models/user.js";

export const registerController = async (req: Request, res: Response) => {
    const result = await registerUser(req.body);

    if (!result) {
        res.status(409).json({
            success: false,
            message: "An account with this email already exists"
        });
        return;
    }

    const { user, token } = result;
    res.status(201).json({
        success: true,
        message: "Registration successful",
        data: {
            user: { id: user._id, name: user.name, email: user.email, profileImage: user.profileImage },
            token
        }
    });
};

export const loginController = async (req: Request, res: Response) => {
    const result = await loginUser(req.body);

    if (!result) {
        res.status(401).json({
            success: false,
            message: "Invalid email or password"
        });
        return;
    }

    const { user, token } = result;
    res.status(200).json({
        success: true,
        message: "Login successful",
        data: {
            user: { id: user._id, name: user.name, email: user.email, profileImage: user.profileImage },
            token
        }
    });
};

export const getMeController = async (req: Request, res: Response) => {
    const user = await User.findById(req.userId).select("-password");
    if (!user) {
        res.status(404).json({ success: false, message: "User not found" });
        return;
    }
    res.status(200).json({
        success: true,
        data: { id: user._id, name: user.name, email: user.email, profileImage: user.profileImage }
    });
};
