import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AnimatePresence } from "framer-motion";
import { AuthProvider } from "./context/AuthContext";
import { ToastProvider } from "./context/ToastContext";
import MainLayout from "./layouts/MainLayout";

import HomePage from "./pages/HomePage";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import RoomsPage from "./pages/RoomsPage";
import RoomDetailsPage from "./pages/RoomDetailsPage";
import AddRoomPage from "./pages/AddRoomPage";
import CreateProfilePage from "./pages/CreateProfilePage";
import RoommatesPage from "./pages/RoommatesPage";
import RequestsPage from "./pages/RequestsPage";
import HouseholdPage from "./pages/HouseholdPage";
import ShoppingPage from "./pages/ShoppingPage";
import ExpensesPage from "./pages/ExpensesPage";
import SettlementsPage from "./pages/SettlementsPage";
import RemindersPage from "./pages/RemindersPage";

function AnimatedRoutes() {
    const location = useLocation();
    return (
        <AnimatePresence mode="wait">
            <Routes location={location} key={location.pathname}>
                <Route element={<MainLayout />}>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/login" element={<LoginPage />} />
                    <Route path="/register" element={<RegisterPage />} />
                    <Route path="/rooms" element={<RoomsPage />} />
                    <Route path="/rooms/:id" element={<RoomDetailsPage />} />
                    <Route path="/add-room" element={<AddRoomPage />} />
                    <Route path="/profile/create" element={<CreateProfilePage />} />
                    <Route path="/roommates" element={<RoommatesPage />} />
                    <Route path="/requests" element={<RequestsPage />} />
                    <Route path="/household" element={<HouseholdPage />} />
                    <Route path="/household/shopping" element={<ShoppingPage />} />
                    <Route path="/household/expenses" element={<ExpensesPage />} />
                    <Route path="/household/settlements" element={<SettlementsPage />} />
                    <Route path="/household/reminders" element={<RemindersPage />} />
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Route>
            </Routes>
        </AnimatePresence>
    );
}

export default function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <ToastProvider>
                    <AnimatedRoutes />
                </ToastProvider>
            </AuthProvider>
        </BrowserRouter>
    );
}
