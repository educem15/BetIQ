import "@/App.css";
import { BrowserRouter, Route, Routes, useLocation } from "react-router-dom";
import { Toaster } from "@/components/ui/sonner";
import { SiteShell } from "@/components/SiteShell";
import { AuthProvider } from "@/contexts/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AuthCallback } from "@/components/AuthCallback";
import HomePage from "@/pages/HomePage";
import PricingPage from "@/pages/PricingPage";
import AuthPage from "@/pages/AuthPage";
import MeasurementPage from "@/pages/MeasurementPage";
import DashboardPage from "@/pages/DashboardPage";
import HomeownerProfilePage from "@/pages/HomeownerProfilePage";
import ContractorProfilePage from "@/pages/ContractorProfilePage";
import MessagesPage from "@/pages/MessagesPage";

function AppRoutes() {
  const location = useLocation();

  if (location.hash?.includes("session_id=")) {
    return <AuthCallback />;
  }

  return (
    <Routes>
      <Route element={<SiteShell />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/pricing" element={<PricingPage />} />
        <Route path="/auth" element={<AuthPage />} />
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
      </Route>
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <div className="min-h-screen bg-background text-foreground">
          <AppRoutes />
          <Toaster richColors position="top-right" />
        </div>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;