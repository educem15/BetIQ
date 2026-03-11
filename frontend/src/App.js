import "@/App.css";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { SiteShell } from "@/components/SiteShell";
import { AuthProvider } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AuthCallback } from "@/components/AuthCallback";
import { AnalyticsTracker } from "@/components/AnalyticsTracker";
import HomePage from "@/pages/HomePage";
import PricingPage from "@/pages/PricingPage";
import AuthPage from "@/pages/AuthPage";
import MeasurementPage from "@/pages/MeasurementPage";
import DashboardPage from "@/pages/DashboardPage";
import HomeownerProfilePage from "@/pages/HomeownerProfilePage";
import ContractorProfilePage from "@/pages/ContractorProfilePage";
import MessagesPage from "@/pages/MessagesPage";
import AdminSetupPage from "@/pages/AdminSetupPage";
import AdminDashboardPage from "@/pages/AdminDashboardPage";
import InviteAcceptPage from "@/pages/InviteAcceptPage";
import ApiEmbedPage from "@/pages/ApiEmbedPage";
import EmbedWidgetPage from "@/pages/EmbedWidgetPage";

function AppRoutes() {
  const location = useLocation();

  if (location.hash?.includes("session_id=")) {
    return <AuthCallback />;
  }

  return (
    <Routes>
      <Route path="/widget/:apiKey" element={<EmbedWidgetPage />} />
      <Route element={<SiteShell />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/pricing" element={<PricingPage />} />
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/invite/:token" element={<InviteAcceptPage />} />
        <Route path="/admin/setup" element={<AdminSetupPage />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/measure"
          element={
            <ProtectedRoute allowedRoles={["homeowner"]}>
              <MeasurementPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/homeowner/profile"
          element={
            <ProtectedRoute allowedRoles={["homeowner"]}>
              <HomeownerProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/contractor/profile"
          element={
            <ProtectedRoute allowedRoles={["contractor"]}>
              <ContractorProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/messages"
          element={
            <ProtectedRoute>
              <MessagesPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/developer/api"
          element={
            <ProtectedRoute allowedRoles={["contractor"]}>
              <ApiEmbedPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <AdminDashboardPage />
            </ProtectedRoute>
          }
        />
      </Route>
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <div className="min-h-screen bg-background text-foreground">
          <AnalyticsTracker />
          <AppRoutes />
          <Toaster richColors position="top-right" />
        </div>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;