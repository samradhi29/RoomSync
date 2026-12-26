import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api, getErrorMessage } from "../services/api";
import type { User } from "../types";

interface AuthContextValue {
    user: User | null;
    token: string | null;
    loading: boolean;
    login: (email: string, password: string) => Promise<void>;
    register: (name: string, email: string, password: string) => Promise<void>;
    logout: () => void;
    isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(() => {
        try {
            const raw = localStorage.getItem("roomsync_user");
            return raw ? JSON.parse(raw) : null;
        } catch {
            return null;
        }
    });
    const [token, setToken] = useState<string | null>(() => localStorage.getItem("roomsync_token"));
    const [loading, setLoading] = useState<boolean>(!!localStorage.getItem("roomsync_token"));

    useEffect(() => {
        const verify = async () => {
            if (!token) {
                setLoading(false);
                return;
            }
            try {
                const { data } = await api.get("/auth/me");
                if (data?.data) {
                    setUser(data.data);
                    localStorage.setItem("roomsync_user", JSON.stringify(data.data));
                }
            } catch {
                // Keep session offline if network error; clear only on 401
            } finally {
                setLoading(false);
            }
        };
        void verify();
    }, [token]);

    const login = async (email: string, password: string) => {
        try {
            const { data } = await api.post("/auth/login", { email, password });
            const newToken = data.data.token as string;
            const newUser = data.data.user as User;
            localStorage.setItem("roomsync_token", newToken);
            localStorage.setItem("roomsync_user", JSON.stringify(newUser));
            setToken(newToken);
            setUser(newUser);
        } catch (err) {
            throw new Error(getErrorMessage(err, "Login failed"));
        }
    };

    const register = async (name: string, email: string, password: string) => {
        try {
            const { data } = await api.post("/auth/register", { name, email, password });
            const newToken = data.data.token as string;
            const newUser = data.data.user as User;
            localStorage.setItem("roomsync_token", newToken);
            localStorage.setItem("roomsync_user", JSON.stringify(newUser));
            setToken(newToken);
            setUser(newUser);
        } catch (err) {
            throw new Error(getErrorMessage(err, "Registration failed"));
        }
    };

    const logout = () => {
        localStorage.removeItem("roomsync_token");
        localStorage.removeItem("roomsync_user");
        setToken(null);
        setUser(null);
    };

    return (
        <AuthContext.Provider
            value={{
                user,
                token,
                loading,
                login,
                register,
                logout,
                isAuthenticated: !!user && !!token
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}

export const useAuth = () => {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
    return ctx;
};
