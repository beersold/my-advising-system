import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";

// Pages
import Landing from "./pages/Landing";
import Login from "./pages/auth/Login";
import Register from "./pages/auth/Register";
import ForgotPassword from "./pages/auth/ForgotPassword";
import SetupProfile from "./pages/auth/SetupProfile";
import Profile from "./pages/Profile";

// Student pages
import StudentDashboard from "./pages/student/Dashboard";
import AdvisorDirectory from "./pages/student/AdvisorDirectory";
import StudentBookings from "./pages/student/Bookings";
import StudentProjects from "./pages/student/Projects";
import NewBooking from "./pages/bookings/NewBooking";

// Advisor pages
import AdvisorDashboard from "./pages/advisor/Dashboard";
import AdvisorAvailability from "./pages/advisor/Availability";
import AdvisorBookings from "./pages/advisor/Bookings";
import AdvisorProjects from "./pages/advisor/Projects";

// Shared pages
import BookingDetail from "./pages/bookings/BookingDetail";

// Admin pages
import AdminDashboard from "./pages/admin/Dashboard";
import AdminUsers from "./pages/admin/Users";
import AdminBookings from "./pages/admin/Bookings";
import AdminProjects from "./pages/admin/Projects";

import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            {/* Public routes */}
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/setup-profile" element={<SetupProfile />} />

            {/* Student routes */}
            <Route path="/student/dashboard" element={<StudentDashboard />} />
            <Route path="/advisors" element={<AdvisorDirectory />} />
            <Route path="/student/bookings" element={<StudentBookings />} />
            <Route path="/student/projects" element={<StudentProjects />} />
            <Route path="/bookings/new" element={<NewBooking />} />

            {/* Advisor routes */}
            <Route path="/advisor/dashboard" element={<AdvisorDashboard />} />
            <Route path="/advisor/availability" element={<AdvisorAvailability />} />
            <Route path="/advisor/bookings" element={<AdvisorBookings />} />
            <Route path="/advisor/projects" element={<AdvisorProjects />} />

            {/* Shared routes */}
            <Route path="/bookings/:id" element={<BookingDetail />} />
            <Route path="/profile" element={<Profile />} />

            {/* Admin routes */}
            <Route path="/admin/dashboard" element={<AdminDashboard />} />
            <Route path="/admin/users" element={<AdminUsers />} />
            <Route path="/admin/bookings" element={<AdminBookings />} />
            <Route path="/admin/projects" element={<AdminProjects />} />

            {/* 404 */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
