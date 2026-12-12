import { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/useAuth";
import { getLandingPath, LANDING_CHECKED_KEY } from "../api/userApi";

const onEventsHome = () => window.location.pathname === "/" && !window.location.search;

export default function LandingRedirect() {
  const { user } = useAuth();
  const { pathname, search } = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (!user || sessionStorage.getItem(LANDING_CHECKED_KEY)) return;
    if (pathname !== "/" || search) { sessionStorage.setItem(LANDING_CHECKED_KEY, "1"); return; }
    void getLandingPath().then(path => { if (path === "/dashboard" && onEventsHome()) navigate(path, { replace: true }); });
  }, [user, pathname, search, navigate]);

  return null;
}
