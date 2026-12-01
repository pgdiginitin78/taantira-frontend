import { useCallback, useEffect, useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { ClipboardList, Home, IndianRupee, LogOut, Navigation, Truck, User } from "lucide-react";
import api from "../services/api";
import { useAuthStore } from "../store/useAuthStore";

const PARTNER_NAV = [
  { to: "/delivery/home", label: "Home", icon: Home },
  { to: "/delivery/assignments", label: "Jobs", icon: ClipboardList },
  { to: "/delivery/history", label: "History", icon: Truck },
  { to: "/delivery/earnings", label: "Earnings", icon: IndianRupee },
  { to: "/delivery/profile", label: "Profile", icon: User },
];

export default function DeliveryLayout() {
  const { user, logout } = useAuthStore();
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refreshDashboard = useCallback(async () => {
    try {
      const res = await api.get("/delivery/partner/dashboard");
      setDashboard(res.data?.data || null);
      setError("");
    } catch (e) {
      setError(e.response?.data?.message || "Unable to load partner dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    api
      .get("/delivery/partner/dashboard")
      .then((res) => {
        if (!active) return;
        setDashboard(res.data?.data || null);
        setError("");
      })
      .catch((e) => {
        if (active) {
          setError(e.response?.data?.message || "Unable to load partner dashboard.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const partner = dashboard?.partner;

  return (
    <div className="min-h-screen bg-[#FFF9F2] pb-20 text-[#3D1023] md:pb-8">
      <header className="sticky top-0 z-30 border-b border-[#C39A52]/30 bg-[#3D1023] text-[#FFF9F2]">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-3">
            <Navigation className="h-5 w-5 text-[#C39A52]" />
            <div>
              <Link to="/delivery/home" className="font-serif text-lg font-bold tracking-[0.2em]">
                TAANTIRA FLEET
              </Link>
              <p className="text-[10px] uppercase tracking-wider text-[#C39A52]">
                {partner?.partner_code || "Fleet Hub"} &bull;{" "}
                {partner?.approval_status ? partner.approval_status.toUpperCase() : "PARTNER"}
              </p>
            </div>
          </div>

          <nav className="hidden items-center gap-1 md:flex">
            {PARTNER_NAV.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    isActive
                      ? "bg-[#C39A52] text-[#3D1023]"
                      : "text-[#F5E7E8] hover:bg-[#641B32]"
                  }`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <Link
              to="/delivery"
              className="hidden rounded-full border border-[#F5E7E8]/35 px-3 py-1.5 text-[11px] font-semibold text-[#FFF9F2] hover:bg-[#641B32] sm:inline-block"
            >
              Classic Hub
            </Link>
            <button
              type="button"
              onClick={logout}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#F5E7E8]/35 px-3 py-1.5 text-[11px] font-semibold text-[#FFF9F2] hover:bg-[#641B32]"
            >
              <LogOut className="h-3.5 w-3.5" /> Out
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <Outlet context={{ dashboard, loading, error, refreshDashboard, user }} />
      </main>

      <nav className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-5 border-t border-[#D9A0A9]/50 bg-white md:hidden">
        {PARTNER_NAV.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center gap-0.5 py-2 text-[10px] font-semibold ${
                isActive ? "text-[#641B32]" : "text-[#641B32]/65"
              }`
            }
          >
            <Icon className="h-4 w-4" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
