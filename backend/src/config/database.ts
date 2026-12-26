import mongoose from "mongoose";

const connectDatabase = async (): Promise<void> => {
    const mongoUri = process.env.MONGO_URI;

    if (!mongoUri || !mongoUri.trim()) {
        throw new Error(
            "MONGO_URI is missing in backend/.env. Add your MongoDB local or Atlas connection string and restart."
        );
    }

    try {
        await mongoose.connect(mongoUri);
        console.log("MongoDB connected successfully");
    } catch (error) {
        console.error("MongoDB connection failed:", error);
        throw error;
    }
};

export default connectDatabase;
