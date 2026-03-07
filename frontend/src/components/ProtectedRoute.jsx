import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";

export const ProtectedRoute = ({ children, allowedRoles = null }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="content-shell flex min-h-[60vh] items-center justify-center" data-testid="auth-loading-state">
        <div className="rounded-full border border-slate-200 bg-white px-6 py-3 text-sm font-medium text-slate-600 shadow-sm">
          Checking your secure session…
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to={`/auth?role=${allowedRoles?.[0] || "homeowner"}`} state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={user.role === "contractor" ? "/contractor/profile" : "/homeowner/profile"} replace />;
  }

  return children;
};