import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { api } from "@/lib/api";

export const AnalyticsTracker = () => {
  const location = useLocation();

  useEffect(() => {
    const sessionId = localStorage.getItem("roofpro_analytics_session") || crypto.randomUUID();
    localStorage.setItem("roofpro_analytics_session", sessionId);
    api.createAnalyticsEvent({
      session_id: sessionId,
      event_name: "page_view",
      path: `${location.pathname}${location.search}`,
      role: localStorage.getItem("roofpro_last_role") || null,
      metadata: {},
    }).catch(() => null);
  }, [location.pathname, location.search]);

  return null;
};