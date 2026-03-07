import { useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";

export const AuthCallback = () => {
  const navigate = useNavigate();
  const processedRef = useRef(false);
  const { exchangeGoogleSession } = useAuth();

  useEffect(() => {
    if (processedRef.current) {
      return;
    }
    processedRef.current = true;

    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const sessionId = hashParams.get("session_id");
    if (!sessionId) {
      navigate("/auth", { replace: true });
      return;
    }

    const handleCallback = async () => {
      try {
        const user = await exchangeGoogleSession(sessionId);
        toast.success("Google sign-in complete.");
        navigate(user.role === "contractor" ? "/contractor/profile" : "/homeowner/profile", { replace: true });
      } catch (error) {
        console.error(error);
        toast.error("Google sign-in could not be completed.");
        navigate("/auth", { replace: true });
      }
    };

    handleCallback();
  }, [exchangeGoogleSession, navigate]);

  return (
    <div className="content-shell flex min-h-[70vh] items-center justify-center" data-testid="auth-callback-state">
      <div className="max-w-md rounded-[2rem] border border-slate-200 bg-white p-8 text-center shadow-xl shadow-slate-900/5">
        <p className="eyebrow">Secure authentication</p>
        <h1 className="mt-3 text-4xl font-semibold text-slate-900">Finalizing your session</h1>
        <p className="mt-4 text-base text-slate-600">We’re verifying your Google sign-in and routing you into the correct workspace.</p>
      </div>
    </div>
  );
};