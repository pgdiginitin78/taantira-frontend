import { useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { Alert, Button, FormControlLabel, Switch } from "@mui/material";
import { CheckCircle2, Clock, MapPin, Navigation, ShieldAlert } from "lucide-react";
import api from "../../services/api";
import { formatINR } from "../../utils/formatters";

export function DeliveryHomePage() {
  const { dashboard, loading, error, refreshDashboard, user } = useOutletContext();
  const [toggleErr, setToggleErr] = useState("");

  if (loading) return <div className="rounded-2xl bg-white p-6 text-sm text-[#641B32]">Loading partner dashboard...</div>;
  if (error) return <Alert severity="error">{error}</Alert>;

  const partner = dashboard?.partner;
  const stats = dashboard?.stats || {};
  const activeJob = dashboard?.active_assignments?.[0] || null;

  const toggleOnline = async (checked) => {
    setToggleErr("");
    try {
      await api.put("/delivery/partner/availability", { is_online: checked });
      refreshDashboard();
    } catch (e) {
      setToggleErr(e.response?.data?.message || "Unable to update availability.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-[#3D1023] p-6 text-[#FFF9F2] shadow-sm">
        <div>
          <p className="text-xs uppercase tracking-widest text-[#C39A52]">
            {partner?.partner_code} &bull; {partner?.approval_status}
          </p>
          <h1 className="mt-1 font-serif text-2xl font-bold">Welcome, {user?.full_name}</h1>
        </div>
        <FormControlLabel
          control={
            <Switch
              checked={Boolean(partner?.is_online)}
              disabled={partner?.approval_status !== "approved"}
              onChange={(e) => toggleOnline(e.target.checked)}
              color="secondary"
            />
          }
          label={<span className="text-xs font-semibold text-[#FFF9F2]">{partner?.is_online ? "Online" : "Offline"}</span>}
        />
      </div>

      {toggleErr && <Alert severity="error">{toggleErr}</Alert>}

      {partner?.approval_status !== "approved" && (
        <Alert severity="info" action={<Link to="/delivery/application" className="text-xs font-bold underline">View Status</Link>}>
          Your partner profile status is currently <strong>{partner?.approval_status}</strong>. Admin verification is required before receiving assignments.
        </Alert>
      )}

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <Link to="/delivery/assignments" className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-4 shadow-xs hover:border-[#641B32]">
          <p className="text-xs text-[#641B32]">New Offers</p>
          <p className="mt-1 text-2xl font-bold">{stats.pending_count || 0}</p>
        </Link>
        <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-4 shadow-xs">
          <p className="text-xs text-[#641B32]">Active Jobs</p>
          <p className="mt-1 text-2xl font-bold">{stats.active_count || 0}</p>
        </div>
        <Link to="/delivery/history" className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-4 shadow-xs hover:border-[#641B32]">
          <p className="text-xs text-[#641B32]">Completed</p>
          <p className="mt-1 text-2xl font-bold">{stats.completed_count || 0}</p>
        </Link>
        <Link to="/delivery/earnings" className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-4 shadow-xs hover:border-[#641B32]">
          <p className="text-xs text-[#641B32]">Total Earnings</p>
          <p className="mt-1 text-2xl font-bold">{formatINR(stats.total_earnings || 0)}</p>
        </Link>
      </div>

      {activeJob ? (
        <div className="rounded-2xl border border-[#C39A52] bg-white p-5 shadow-sm">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#A83F5E]">Current Active Delivery</p>
          <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-base font-bold text-[#3D1023]">{activeJob.order?.order_number}</p>
              <p className="text-xs text-[#641B32]/80">
                {activeJob.order?.shippingAddress?.recipient_name} &bull; {activeJob.order?.shippingAddress?.address_line1}, {activeJob.order?.shippingAddress?.pincode}
              </p>
            </div>
            <Link
              to={
                activeJob.status === "accepted"
                  ? `/delivery/orders/${activeJob.id}/pickup`
                  : `/delivery/orders/${activeJob.id}/active`
              }
              className="rounded-full bg-[#641B32] px-5 py-2 text-xs font-semibold text-[#FFF9F2]"
            >
              {activeJob.status === "accepted" ? "Go to Pickup" : "Open Live Trip"}
            </Link>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-6 text-center text-xs text-[#641B32]/80">
          No active delivery trip right now. Toggle Online in Availability to receive assignments.
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
        <Link to="/delivery/availability" className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-4 font-bold text-[#3D1023] hover:bg-[#FFF9F2]">
          Availability &amp; GPS Readiness &rarr;
        </Link>
        <Link to="/delivery/application" className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-4 font-bold text-[#3D1023] hover:bg-[#FFF9F2]">
          Verification Documents &amp; Status &rarr;
        </Link>
        <Link to="/delivery/profile" className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-4 font-bold text-[#3D1023] hover:bg-[#FFF9F2]">
          Profile, Zones &amp; Vehicle &rarr;
        </Link>
      </div>
    </div>
  );
}

export function DeliveryApplicationPage() {
  const { dashboard, loading } = useOutletContext();
  if (loading) return <div className="rounded-2xl bg-white p-6 text-sm">Loading application status...</div>;
  const partner = dashboard?.partner;

  return (
    <div className="space-y-5">
      <h1 className="font-serif text-2xl font-bold text-[#3D1023]">Application &amp; Document Status</h1>
      <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs text-[#A83F5E]">Partner Code: <strong>{partner?.partner_code}</strong></p>
            <p className="text-lg font-bold capitalize text-[#3D1023]">
              Status: {partner?.approval_status || "Pending"}
            </p>
          </div>
          {partner?.approval_status === "approved" ? (
            <CheckCircle2 className="h-8 w-8 text-emerald-700" />
          ) : partner?.approval_status === "rejected" ? (
            <ShieldAlert className="h-8 w-8 text-rose-700" />
          ) : (
            <Clock className="h-8 w-8 text-[#C39A52]" />
          )}
        </div>
        {partner?.rejection_reason && (
          <Alert severity="warning">Admin Review Note: {partner.rejection_reason}</Alert>
        )}
        <div className="space-y-2 text-xs">
          <h2 className="font-bold text-[#641B32]">Submitted Documents</h2>
          {(partner?.documents || []).map((doc) => (
            <div key={doc.id} className="flex items-center justify-between rounded-xl bg-[#FFF9F2] p-3">
              <span><strong>{doc.doc_type}</strong> ({doc.doc_number_masked})</span>
              <span className="rounded-full bg-white px-2.5 py-0.5 font-semibold capitalize text-[#641B32]">
                {doc.verification_status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function DeliveryAvailabilityPage() {
  const { dashboard, refreshDashboard } = useOutletContext();
  const [geoState, setGeoState] = useState("untested");
  const [err, setErr] = useState("");
  const partner = dashboard?.partner;
  const hasActiveTrip = (dashboard?.active_assignments || []).length > 0;

  const toggle = async (checked) => {
    setErr("");
    if (!checked && hasActiveTrip) {
      setErr("Complete active delivery trips before switching Offline.");
      return;
    }
    try {
      await api.put("/delivery/partner/availability", { is_online: checked });
      refreshDashboard();
    } catch (e) {
      setErr(e.response?.data?.message || "Unable to update status.");
    }
  };

  const checkGps = () => {
    if (!navigator.geolocation) {
      setGeoState("unsupported");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      () => setGeoState("ready"),
      () => setGeoState("denied"),
    );
  };

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-2xl font-bold text-[#3D1023]">Availability &amp; Service Zones</h1>
      {err && <Alert severity="error">{err}</Alert>}
      <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-6 shadow-sm space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-base font-bold text-[#3D1023]">Fleet Shift Status</p>
            <p className="text-xs text-[#641B32]/80">
              Current availability: <strong className="uppercase">{partner?.current_availability}</strong>
            </p>
          </div>
          <Switch
            checked={Boolean(partner?.is_online)}
            disabled={partner?.approval_status !== "approved"}
            onChange={(e) => toggle(e.target.checked)}
          />
        </div>

        <div className="border-t border-[#F5E7E8] pt-4 text-xs">
          <p className="font-bold text-[#641B32]">Configured Service PIN Codes</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {(partner?.service_pincodes_json || []).map((pin) => (
              <span key={pin} className="inline-flex items-center gap-1 rounded-full bg-[#F5E7E8] px-3 py-1 font-semibold text-[#641B32]">
                <MapPin className="h-3 w-3" /> {pin}
              </span>
            ))}
          </div>
        </div>

        <div className="border-t border-[#F5E7E8] pt-4 text-xs flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-bold text-[#3D1023]">Browser Geolocation Readiness</p>
            <p className="text-[#641B32]/75">
              Status: <strong className="capitalize">{geoState}</strong>
            </p>
          </div>
          <Button size="small" variant="outlined" onClick={checkGps} startIcon={<Navigation className="h-3.5 w-3.5" />}>
            Test GPS Signal
          </Button>
        </div>
      </div>
    </div>
  );
}
