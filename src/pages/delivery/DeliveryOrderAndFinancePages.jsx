import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useOutletContext, useParams } from "react-router-dom";
import { useForm, Controller } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { Alert, Button, FormControlLabel, MenuItem, Switch, TextField } from "@mui/material";
import { AlertTriangle, ArrowLeft, CheckCircle2, MapPin, Navigation, PackageCheck, Phone, UserCheck } from "lucide-react";
import api from "../../services/api";
import { connectSocket } from "../../services/socket";
import TaantiraMap from "../../components/TaantiraMap";
import { otpCompleteValidationSchema } from "../../validations/schemas";
import { formatDateTime, formatINR, isLocationStale } from "../../utils/formatters";

function findAssignmentById(dashboard, id) {
  const all = [
    ...(dashboard?.pending_assignments || []),
    ...(dashboard?.active_assignments || []),
    ...(dashboard?.delivery_history || []),
  ];
  return all.find((a) => String(a.id) === String(id)) || null;
}

export function DeliveryAssignmentsPage() {
  const { dashboard, loading, refreshDashboard } = useOutletContext();
  const [rejectReason, setRejectReason] = useState({});
  const [err, setErr] = useState("");

  if (loading) return <div className="rounded-2xl bg-white p-6 text-sm">Loading job offers...</div>;

  const pending = dashboard?.pending_assignments || [];
  const active = dashboard?.active_assignments || [];

  const respond = async (id, action) => {
    setErr("");
    try {
      await api.post(`/delivery/assignments/${id}/respond`, {
        action,
        rejection_reason: action === "reject" ? rejectReason[id] || "Partner declined" : null,
      });
      refreshDashboard();
    } catch (e) {
      setErr(e.response?.data?.message || "Unable to respond to assignment.");
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-2xl font-bold text-[#3D1023]">Delivery Assignments &amp; Offers</h1>
      {err && <Alert severity="error">{err}</Alert>}

      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-[#A83F5E]">New Offers ({pending.length})</h2>
        {pending.length === 0 ? (
          <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-6 text-xs text-[#641B32]/80">
            No pending delivery offers right now.
          </div>
        ) : (
          pending.map((a) => (
            <div key={a.id} className="space-y-3 rounded-2xl border border-[#C39A52] bg-white p-5 text-xs shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <Link to={`/delivery/assignments/${a.id}`} className="text-base font-bold text-[#641B32] hover:underline">
                    {a.order?.order_number}
                  </Link>
                  <p className="mt-1">
                    {a.order?.shippingAddress?.address_line1}, {a.order?.shippingAddress?.city} - <strong>{a.order?.shippingAddress?.pincode}</strong>
                  </p>
                  <p className="text-[#641B32]/80">
                    Items: {a.order?.items?.length || 1} &bull; Payment: <strong className="uppercase">{a.order?.payment_method}</strong> ({formatINR(a.order?.total_amount)})
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button size="small" variant="contained" color="primary" onClick={() => respond(a.id, "accept")}>
                    Accept Job
                  </Button>
                  <Button size="small" variant="outlined" color="error" onClick={() => respond(a.id, "reject")}>
                    Reject
                  </Button>
                </div>
              </div>
              <TextField
                size="small"
                fullWidth
                placeholder="Optional decline reason..."
                value={rejectReason[a.id] || ""}
                onChange={(e) => setRejectReason((prev) => ({ ...prev, [a.id]: e.target.value }))}
              />
            </div>
          ))
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-[#641B32]">Active Assignments ({active.length})</h2>
        {active.map((a) => (
          <div key={a.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D9A0A9]/40 bg-white p-5 text-xs">
            <div>
              <Link to={`/delivery/assignments/${a.id}`} className="text-sm font-bold text-[#3D1023] hover:underline">
                {a.order?.order_number} &bull; <span className="capitalize">{a.status.replace(/_/g, " ")}</span>
              </Link>
              <p className="text-[#641B32]/80">
                {a.order?.shippingAddress?.recipient_name} &bull; {a.order?.shippingAddress?.city} {a.order?.shippingAddress?.pincode}
              </p>
            </div>
            <Link
              to={a.status === "accepted" ? `/delivery/orders/${a.id}/pickup` : `/delivery/orders/${a.id}/active`}
              className="rounded-full bg-[#641B32] px-4 py-2 font-semibold text-[#FFF9F2]"
            >
              {a.status === "accepted" ? "Confirm Pickup" : "Open Active Trip"}
            </Link>
          </div>
        ))}
      </section>
    </div>
  );
}

export function DeliveryAssignmentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { dashboard, refreshDashboard } = useOutletContext();
  const [err, setErr] = useState("");
  const assignment = findAssignmentById(dashboard, id);

  if (!assignment) {
    return (
      <div className="space-y-4">
        <Link to="/delivery/assignments" className="text-xs font-semibold text-[#641B32] hover:underline">&larr; Back to Jobs</Link>
        <Alert severity="warning">Assignment #{id} not found.</Alert>
      </div>
    );
  }

  const respond = async (action) => {
    try {
      await api.post(`/delivery/assignments/${id}/respond`, { action });
      await refreshDashboard();
      if (action === "accept") navigate(`/delivery/orders/${id}/pickup`);
      else navigate("/delivery/assignments");
    } catch (e) {
      setErr(e.response?.data?.message || "Unable to update assignment.");
    }
  };

  const addr = assignment.order?.shippingAddress;
  const mapsQuery = encodeURIComponent(`${addr?.address_line1 || ""}, ${addr?.city || ""} ${addr?.pincode || ""}`);

  return (
    <div className="space-y-5">
      <Link to="/delivery/assignments" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#641B32] hover:underline">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Jobs
      </Link>
      {err && <Alert severity="error">{err}</Alert>}

      <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-6 shadow-sm space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="font-serif text-2xl font-bold text-[#3D1023]">{assignment.order?.order_number}</h1>
          <span className="rounded-full bg-[#F5E7E8] px-3 py-1 font-bold uppercase text-[#641B32]">
            {assignment.status.replace(/_/g, " ")}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl bg-[#FFF9F2] p-4 space-y-1">
            <p className="font-bold text-[#641B32]">Delivery Address</p>
            <p className="font-semibold text-[#3D1023]">{addr?.recipient_name}</p>
            <p>{addr?.address_line1}</p>
            <p>{addr?.city}, {addr?.state} - {addr?.pincode}</p>
            <p>Phone: <strong>{addr?.phone}</strong></p>
            <a
              href={`https://www.openstreetmap.org/search?query=${mapsQuery}`}
              target="_blank"
              rel="noreferrer"
              className="mt-2 inline-flex items-center gap-1 font-bold text-[#A83F5E] underline"
            >
              <MapPin className="h-3.5 w-3.5" /> Open Map Directions
            </a>
          </div>
          <div className="rounded-xl bg-[#FFF9F2] p-4 space-y-1">
            <p className="font-bold text-[#641B32]">Payment &amp; Parcel Summary</p>
            <p>Method: <strong className="uppercase">{assignment.order?.payment_method}</strong></p>
            <p>Order Amount: <strong>{formatINR(assignment.order?.total_amount)}</strong></p>
            <p>Collect Cash (COD): <strong>{assignment.order?.payment_method === "cod" ? formatINR(assignment.order?.total_amount) : "Prepaid ₹0"}</strong></p>
          </div>
        </div>

        <div>
          <p className="font-bold text-[#3D1023]">Parcel Items ({assignment.order?.items?.length || 0})</p>
          <div className="mt-2 space-y-1.5">
            {(assignment.order?.items || []).map((item) => (
              <div key={item.id} className="flex justify-between rounded-lg border border-[#F5E7E8] p-2.5">
                <span>{item.product_name} ({item.size}) &times; {item.quantity}</span>
                <span className="font-semibold">{item.sku}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          {assignment.status === "assigned" && (
            <>
              <Button variant="contained" color="primary" onClick={() => respond("accept")}>Accept Assignment</Button>
              <Button variant="outlined" color="error" onClick={() => respond("reject")}>Decline Assignment</Button>
            </>
          )}
          {assignment.status === "accepted" && (
            <Link to={`/delivery/orders/${id}/pickup`} className="rounded-full bg-[#641B32] px-5 py-2.5 font-semibold text-[#FFF9F2]">
              Proceed to Warehouse Pickup
            </Link>
          )}
          {["picked_up", "out_for_delivery"].includes(assignment.status) && (
            <Link to={`/delivery/orders/${id}/active`} className="rounded-full bg-[#641B32] px-5 py-2.5 font-semibold text-[#FFF9F2]">
              Open Active Delivery Map
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

export function DeliveryPickupPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { dashboard, refreshDashboard } = useOutletContext();
  const [checkedCount, setCheckedCount] = useState(false);
  const [checkedSeal, setCheckedSeal] = useState(false);
  const [err, setErr] = useState("");
  const assignment = findAssignmentById(dashboard, id);

  if (!assignment) return <Alert severity="warning">Assignment #{id} not found.</Alert>;

  const onConfirmPickup = async () => {
    setErr("");
    try {
      await api.post(`/delivery/assignments/${id}/pickup`);
      await api.post(`/delivery/assignments/${id}/start`);
      await refreshDashboard();
      navigate(`/delivery/orders/${id}/active`, { replace: true });
    } catch (e) {
      setErr(e.response?.data?.message || "Unable to confirm parcel pickup.");
    }
  };

  return (
    <div className="space-y-5">
      <Link to={`/delivery/assignments/${id}`} className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#641B32] hover:underline">
        <ArrowLeft className="h-3.5 w-3.5" /> Assignment Details
      </Link>
      <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-6 shadow-sm space-y-4">
        <h1 className="flex items-center gap-2 font-serif text-2xl font-bold text-[#3D1023]">
          <PackageCheck className="h-6 w-6 text-[#641B32]" /> Confirm Warehouse Pickup
        </h1>
        <p className="text-xs text-[#641B32]/85">Order: <strong>{assignment.order?.order_number}</strong> &bull; {assignment.order?.items?.length || 1} packaged piece(s)</p>
        {err && <Alert severity="error">{err}</Alert>}
        <div className="space-y-2 rounded-xl bg-[#FFF9F2] p-4 text-xs">
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={checkedCount} onChange={(e) => setCheckedCount(e.target.checked)} />
            Verified saree/jewellery parcel SKU &amp; quantity match label.
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={checkedSeal} onChange={(e) => setCheckedSeal(e.target.checked)} />
            Tamper-evident Taantira seal intact.
          </label>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button variant="contained" color="primary" disabled={!checkedCount || !checkedSeal} onClick={onConfirmPickup}>
            Confirm Pickup &amp; Start Live Delivery
          </Button>
          <Link to={`/delivery/orders/${id}/issue`} className="rounded-lg border border-amber-500 px-4 py-2 text-xs font-semibold text-amber-800">
            Report Pickup Issue
          </Link>
        </div>
      </div>
    </div>
  );
}

export function DeliveryActivePage() {
  const { id } = useParams();
  const { dashboard, refreshDashboard } = useOutletContext();
  const assignment = findAssignmentById(dashboard, id);
  const [coord, setCoord] = useState(null);
  const [tracking, setTracking] = useState(false);
  const [wakeActive, setWakeActive] = useState(false);
  const [err, setErr] = useState("");
  const watchRef = useRef(null);

  const stopGps = useCallback(() => {
    if (watchRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchRef.current);
      watchRef.current = null;
    }
    setTracking(false);
  }, []);

  useEffect(() => () => stopGps(), [stopGps]);

  const startGps = () => {
    if (!navigator.geolocation) {
      setErr("Browser Geolocation API unavailable.");
      return;
    }
    setErr("");
    setTracking(true);
    const socket = connectSocket();
    if ("wakeLock" in navigator) {
      navigator.wakeLock.request("screen").then(() => setWakeActive(true)).catch(() => {});
    }
    watchRef.current = navigator.geolocation.watchPosition(
      async (pos) => {
        const payload = {
          delivery_assignment_id: Number(id),
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy_meters: pos.coords.accuracy,
        };
        setCoord({ ...payload, recorded_at: new Date().toISOString() });
        if (socket?.connected) {
          socket.emit("partner:location_update", payload);
        } else {
          await api.post("/tracking/location", payload).catch(() => {});
        }
      },
      (geoErr) => setErr(`GPS signal issue: ${geoErr.message}`),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 },
    );
  };

  if (!assignment) return <Alert severity="warning">Active assignment #{id} not found.</Alert>;

  const addr = assignment.order?.shippingAddress;
  const startDeliveryStep = async () => {
    await api.post(`/delivery/assignments/${id}/start`);
    startGps();
    refreshDashboard();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link to="/delivery/home" className="text-xs font-semibold text-[#641B32] hover:underline">&larr; Fleet Home</Link>
          <h1 className="font-serif text-2xl font-bold text-[#3D1023]">
            Active Trip: {assignment.order?.order_number}
          </h1>
        </div>
        <div className="flex gap-2">
          {assignment.status === "picked_up" && (
            <Button size="small" variant="contained" color="secondary" onClick={startDeliveryStep}>
              Start Trip &amp; GPS
            </Button>
          )}
          {tracking ? (
            <Button size="small" variant="outlined" color="error" onClick={stopGps}>Stop GPS</Button>
          ) : (
            <Button size="small" variant="contained" color="primary" onClick={startGps} startIcon={<Navigation className="h-3.5 w-3.5" />}>
              Broadcast GPS
            </Button>
          )}
        </div>
      </div>

      {err && <Alert severity="error">{err}</Alert>}
      {wakeActive && (
        <Alert severity="info">Screen Wake Lock active while live delivery GPS broadcasts.</Alert>
      )}

      <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-5 shadow-sm">
        <div className="mb-2 flex items-center justify-between text-xs">
          <span className="font-bold text-[#3D1023]">{addr?.recipient_name} &bull; {addr?.address_line1}</span>
          {coord && (
            <span className={`rounded-full px-2.5 py-0.5 font-semibold ${isLocationStale(coord.recorded_at) ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800"}`}>
              GPS {formatDateTime(coord.recorded_at)}
            </span>
          )}
        </div>
        <TaantiraMap
          center={coord ? [coord.latitude, coord.longitude] : [19.0607, 72.8275]}
          markers={coord ? [{ id: "me", lat: coord.latitude, lng: coord.longitude, badge: "DP", title: "Your Live GPS" }] : []}
          heightClass="h-80"
        />
      </div>

      <div className="flex flex-wrap gap-3">
        <Link to={`/delivery/orders/${id}/complete`} className="rounded-full bg-[#641B32] px-6 py-2.5 text-xs font-semibold text-[#FFF9F2]">
          Arrive &amp; Verify Customer OTP
        </Link>
        {addr?.phone && (
          <a href={`tel:${addr.phone}`} className="inline-flex items-center gap-1.5 rounded-full border border-[#D9A0A9] bg-white px-5 py-2.5 text-xs font-semibold text-[#641B32]">
            <Phone className="h-3.5 w-3.5" /> Call Customer
          </a>
        )}
        <Link to={`/delivery/orders/${id}/issue`} className="rounded-full border border-amber-500 bg-white px-5 py-2.5 text-xs font-semibold text-amber-800">
          Report Delivery Issue
        </Link>
      </div>
    </div>
  );
}

export function DeliveryCompleteOtpPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { dashboard, refreshDashboard } = useOutletContext();
  const assignment = findAssignmentById(dashboard, id);
  const [err, setErr] = useState("");
  const [doneMsg, setDoneMsg] = useState("");

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: yupResolver(otpCompleteValidationSchema),
    defaultValues: { otp: "", recipient_name: "", note: "", cod_collected: false },
  });

  if (!assignment) return <Alert severity="warning">Assignment #{id} not found.</Alert>;

  const onComplete = async (values) => {
    setErr("");
    try {
      await api.post(`/delivery/assignments/${id}/complete`, values);
      setDoneMsg("OTP verified and delivery completed!");
      await refreshDashboard();
      setTimeout(() => navigate("/delivery/history"), 1200);
    } catch (e) {
      setErr(e.response?.data?.message || "Invalid customer OTP.");
    }
  };

  return (
    <div className="space-y-5">
      <Link to={`/delivery/orders/${id}/active`} className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#641B32] hover:underline">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Active Delivery
      </Link>
      <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-6 shadow-sm">
        <h1 className="flex items-center gap-2 font-serif text-2xl font-bold text-[#3D1023]">
          <CheckCircle2 className="h-6 w-6 text-emerald-700" /> Customer OTP &amp; Handover Proof
        </h1>
        <p className="mt-1 text-xs text-[#641B32]/80">
          Order: <strong>{assignment.order?.order_number}</strong> &bull; Method:{" "}
          <strong className="uppercase">{assignment.order?.payment_method}</strong> ({formatINR(assignment.order?.total_amount)})
        </p>

        {doneMsg && <Alert severity="success" className="mt-4">{doneMsg}</Alert>}
        {err && <Alert severity="error" className="mt-4">{err}</Alert>}

        <form onSubmit={handleSubmit(onComplete)} className="mt-5 flex flex-col gap-4">
          <Controller
            name="otp"
            control={control}
            render={({ field }) => (
              <TextField
                {...field}
                label="6-Digit Customer Delivery OTP"
                inputMode="numeric"
                error={Boolean(errors.otp)}
                helperText={errors.otp?.message}
              />
            )}
          />
          <Controller
            name="recipient_name"
            control={control}
            render={({ field }) => <TextField {...field} size="small" label="Received By (Name)" />}
          />
          <Controller
            name="note"
            control={control}
            render={({ field }) => <TextField {...field} size="small" label="Handover Note (Optional)" />}
          />
          {assignment.order?.payment_method === "cod" && (
            <Controller
              name="cod_collected"
              control={control}
              render={({ field }) => (
                <FormControlLabel
                  control={<Switch checked={Boolean(field.value)} onChange={(e) => field.onChange(e.target.checked)} />}
                  label={<span className="text-xs font-bold">Collected Cash on Delivery ({formatINR(assignment.order?.total_amount)})</span>}
                />
              )}
            />
          )}
          <Button type="submit" variant="contained" color="primary" disabled={isSubmitting}>
            {isSubmitting ? "Verifying OTP..." : "Complete Delivery"}
          </Button>
        </form>
      </div>
    </div>
  );
}

export function DeliveryIssuePage() {
  const { id } = useParams();
  const [reason, setReason] = useState("Customer unavailable / phone unreachable");
  const [notes, setNotes] = useState("");
  const [logged, setLogged] = useState(false);

  const onSubmit = (e) => {
    e.preventDefault();
    setLogged(true);
  };

  return (
    <div className="space-y-5">
      <Link to={`/delivery/orders/${id}/active`} className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#641B32] hover:underline">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Active Trip
      </Link>
      <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-6 shadow-sm space-y-4">
        <h1 className="flex items-center gap-2 font-serif text-2xl font-bold text-[#3D1023]">
          <AlertTriangle className="h-6 w-6 text-amber-600" /> Report Delivery Exception
        </h1>
        {logged ? (
          <Alert severity="info">
            Exception note prepared for assignment #{id}: <strong>{reason}</strong>. Notify your Delivery Manager directly so the parcel can be rescheduled or returned to warehouse.
          </Alert>
        ) : (
          <form onSubmit={onSubmit} className="space-y-4">
            <TextField select fullWidth size="small" label="Issue Reason" value={reason} onChange={(e) => setReason(e.target.value)}>
              <MenuItem value="Customer unavailable / phone unreachable">Customer unavailable / phone unreachable</MenuItem>
              <MenuItem value="Customer refused delivery">Customer refused delivery</MenuItem>
              <MenuItem value="Incorrect / incomplete address">Incorrect / incomplete address</MenuItem>
              <MenuItem value="Unsafe / inaccessible location">Unsafe / inaccessible location</MenuItem>
            </TextField>
            <TextField fullWidth size="small" multiline rows={3} label="Attempt Notes & Instructions" value={notes} onChange={(e) => setNotes(e.target.value)} required />
            <Button type="submit" variant="contained" color="warning">
              Log Attempt &amp; View Dispatch Guidance
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}

export function DeliveryHistoryPage() {
  const { dashboard, loading } = useOutletContext();
  if (loading) return <div className="rounded-2xl bg-white p-6 text-sm">Loading history...</div>;
  const history = dashboard?.delivery_history || [];

  return (
    <div className="space-y-5">
      <h1 className="font-serif text-2xl font-bold text-[#3D1023]">Completed Delivery History</h1>
      {history.length === 0 ? (
        <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-8 text-center text-xs text-[#641B32]/80">
          No completed deliveries recorded yet.
        </div>
      ) : (
        <div className="space-y-3 text-xs">
          {history.map((a) => (
            <div key={a.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D9A0A9]/40 bg-white p-4">
              <div>
                <p className="text-sm font-bold text-[#641B32]">{a.order?.order_number}</p>
                <p>{a.order?.shippingAddress?.recipient_name} &bull; {a.order?.shippingAddress?.city} {a.order?.shippingAddress?.pincode}</p>
                <p className="text-[#641B32]/75">Delivered: {formatDateTime(a.delivered_at)}</p>
              </div>
              <span className="rounded-full bg-emerald-50 px-3 py-1 font-semibold text-emerald-800">
                OTP Verified
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function DeliveryEarningsPage() {
  const { dashboard, loading } = useOutletContext();
  if (loading) return <div className="rounded-2xl bg-white p-6 text-sm">Loading earnings...</div>;
  const stats = dashboard?.stats || {};
  const earnings = dashboard?.earnings || [];
  const settlements = dashboard?.settlements || [];

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-2xl font-bold text-[#3D1023]">Earnings &amp; Settlement Ledger</h1>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-5">
          <p className="text-xs text-[#641B32]/80">Lifetime Earnings</p>
          <p className="mt-1 text-2xl font-bold text-[#3D1023]">{formatINR(stats.total_earnings || 0)}</p>
        </div>
        <div className="rounded-2xl border border-[#C39A52] bg-white p-5">
          <p className="text-xs text-[#A83F5E]">Pending Settlement Balance</p>
          <p className="mt-1 text-2xl font-bold text-[#641B32]">{formatINR(stats.pending_payout || 0)}</p>
        </div>
      </div>

      <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-6 text-xs">
        <h2 className="mb-3 text-base font-bold text-[#3D1023]">Per-Delivery Earnings</h2>
        {earnings.length === 0 ? (
          <p className="text-[#641B32]/75">Complete deliveries to accrue per-order payouts.</p>
        ) : (
          <div className="divide-y divide-[#F5E7E8]">
            {earnings.map((e) => (
              <div key={e.id} className="flex items-center justify-between py-2.5">
                <div>
                  <p className="font-bold text-[#3D1023]">Order #{e.order_id}</p>
                  <p className="text-[#641B32]/75">{formatDateTime(e.earned_at)}</p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-[#641B32]">{formatINR(Number(e.amount) + Number(e.bonus_amount || 0))}</p>
                  <p className="capitalize text-[11px]">{e.status}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {settlements.length > 0 && (
        <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-6 text-xs">
          <h2 className="mb-3 text-base font-bold text-[#3D1023]">Settlement Transfers</h2>
          <div className="divide-y divide-[#F5E7E8]">
            {settlements.map((s) => (
              <div key={s.id} className="flex items-center justify-between py-2.5">
                <div>
                  <p className="font-bold text-[#3D1023]">Ref: {s.reference_number}</p>
                  <p>{s.period_start} to {s.period_end}</p>
                </div>
                <span className="font-bold text-emerald-700">{formatINR(s.total_amount)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function DeliveryProfilePage() {
  const { dashboard, user } = useOutletContext();
  const partner = dashboard?.partner;

  return (
    <div className="space-y-6">
      <h1 className="flex items-center gap-2 font-serif text-2xl font-bold text-[#3D1023]">
        <UserCheck className="h-6 w-6 text-[#641B32]" /> Partner Profile &amp; Vehicle
      </h1>
      <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-6 text-xs shadow-sm space-y-4">
        <div>
          <p className="text-base font-bold text-[#3D1023]">{user?.full_name}</p>
          <p className="text-[#641B32]/80">{user?.email} &bull; {user?.phone}</p>
          <p className="mt-1">Partner Code: <strong>{partner?.partner_code}</strong></p>
        </div>
        <div className="border-t border-[#F5E7E8] pt-3">
          <p className="font-bold text-[#641B32]">Registered Vehicles</p>
          {(partner?.vehicles || []).map((v) => (
            <p key={v.id} className="mt-1">{v.vehicle_type} &bull; <strong>{v.vehicle_number}</strong></p>
          ))}
        </div>
        <div className="border-t border-[#F5E7E8] pt-3">
          <p className="font-bold text-[#641B32]">Verification Documents</p>
          {(partner?.documents || []).map((d) => (
            <p key={d.id} className="mt-1">{d.doc_type} ({d.doc_number_masked}) &bull; <span className="capitalize">{d.verification_status}</span></p>
          ))}
        </div>
      </div>
    </div>
  );
}
