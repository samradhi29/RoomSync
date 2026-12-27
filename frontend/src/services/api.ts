import axios, { AxiosError } from "axios";

const API_BASE_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1").replace(/\/+$/, "");

export const api = axios.create({
    baseURL: API_BASE_URL,
    headers: { "Content-Type": "application/json" },
    timeout: 60000
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem("roomsync_token");
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

export const getErrorMessage = (error: unknown, fallback = "Something went wrong"): string => {
    if (error instanceof AxiosError) {
        const data = error.response?.data as
            | { message?: string; errors?: Array<{ field: string; message: string }> }
            | undefined;
        if (data?.errors && data.errors.length > 0) {
            return `${data.message ?? "Validation error"}: ${data.errors
                .map((e) => `${e.field ? e.field + " - " : ""}${e.message}`)
                .join(", ")}`;
        }
        if (data?.message) return data.message;
        if (error.code === "ERR_NETWORK") {
            return `Cannot reach backend server (${API_BASE_URL}). Check that the backend is running and CORS allows this site.`;
        }
        if (error.code === "ECONNABORTED") {
            return "Backend took too long to respond (Render may be waking up). Please try again in a few seconds.";
        }
    }
    if (error instanceof Error) return error.message;
    return fallback;
};
