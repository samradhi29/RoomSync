
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

import User from "../models/user.js";

interface RegisterData {
    name: string;
    email: string;
    password: string;
}

interface LoginData {
    email: string;
    password: string;
}

const generateToken = (userId: string): string => {
    const secret = process.env.JWT_SECRET;

    if (!secret) {
        throw new Error("JWT_SECRET is not configured");
    }

    return jwt.sign({ userId }, secret, {
        expiresIn: "7d"
    });
};

export const registerUser = async (data: RegisterData) => {
    const existingUser = await User.findOne({
        email: data.email
    });

    if (existingUser) {
        return null;
    }

    const hashedPassword = await bcrypt.hash(data.password, 12);

    const user = await User.create({
        name: data.name,
        email: data.email,
        password: hashedPassword
    });

    const token = generateToken(user._id.toString());

    return {
        user,
        token
    };
};

export const loginUser = async (data: LoginData) => {
    const user = await User.findOne({
        email: data.email
    }).select("+password");

    if (!user) {
        return null;
    }

    const isPasswordValid = await bcrypt.compare(
        data.password,
        user.password
    );

    if (!isPasswordValid) {
        return null;
    }

    const token = generateToken(user._id.toString());

    return {
        user,
        token
    };
};
