import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Alert, Button, Checkbox, MenuItem, TextField } from "@mui/material";
import {
  ArrowLeft,
  Check,
  Copy,
  KeyRound,
  MapPin,
  Phone,
  RefreshCw,
  RotateCcw,
  Truck,
  XCircle,
} from "lucide-react";
import api from "../../services/api";
import { connectSocket, getSocket } from "../../services/socket";
import TaantiraMap from "../../components/TaantiraMap";
import { formatDateTime, formatINR, isLocationStale } from "../../utils/formatters";

function useOrderWithTracking(orderId) {
  const [order, setOrder] = useState(null);
  const [tracking, setTracking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    try {
      const [orderRes, trackRes] = await Promise.all([
        api.get(`/orders/${orderId}`),
        api.get(`/tracking/orders/${orderId}`),
      ]);
      setOrder(orderRes.data?.data || null);
      setTracking(trackRes.data?.data || null);
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load order details.");
    } finally {
      setLoading(false);
    }
  }, [orderId]);

  useEffect(() => {
    let active = true;
    Promise.all([api.get(`/orders/${orderId}`), api.get(`/tracking/orders/${orderId}`)])
      .then(([orderRes, trackRes]) => {
        if (!active) return;
        setOrder(orderRes.data?.data || null);
        setTracking(trackRes.data?.data || null);
        setError("");
      })
      .catch((err) => {
        if (active) {
          setError(err.response?.data?.message || "Unable to load order details.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [orderId]);

  return { order, tracking, loading, error, refresh };
}

export function AccountOrderTrackingPage() {
  const { id } = useParams();
  const { order, tracking, loading, error, refresh } = useOrderWithTracking(id);
  const [liveOverride, setLiveOverride] = useState(null);
  const liveCoord = liveOverride || tracking?.live_location || null;

  useEffect(() => {
    const socket = connectSocket();
    if (socket) {
      socket.emit("order:join", { orderId: Number(id) });
      const onLoc = (payload) => {
        if (Number(payload.order_id) === Number(id)) {
          setLiveOverride({
            latitude: Number(payload.latitude),
            longitude: Number(payload.longitude),
            recorded_at: payload.recorded_at,
          });
        }
      };
      const onStatus = (payload) => {
        if (Number(payload.order_id) === Number(id)) refresh();
      };
      socket.on("tracking:location", onLoc);
      socket.on("order:status_updated", onStatus);
      return () => {
        socket.off("tracking:location", onLoc);
        socket.off("order:status_updated", onStatus);
      };
    }

    const interval = setInterval(() => {
      if (!getSocket()) refresh();
    }, 15000);
    return () => clearInterval(interval);
  }, [id, refresh]);

  if (loading) {
    return <div className="rounded-2xl bg-white p-6 text-sm text-[#641B32]">Loading live tracking...</div>;
  }

  if (error || !order) {
    return <Alert severity="error">{error || "Order not found."}</Alert>;
  }

  const markers = [];
  if (liveCoord) {
    markers.push({
      id: "partner",
      lat: Number(liveCoord.latitude),
      lng: Number(liveCoord.longitude),
      badge: "DP",
      color: "#641B32",
      title: tracking?.assignment?.partner?.user?.full_name || "Taantira Delivery Partner",
      subtitle: isLocationStale(liveCoord.recorded_at) ? "Location stale" : "Live GPS active",
      timestamp: formatDateTime(liveCoord.recorded_at),
    });
  }
  if (order.shippingAddress?.latitude && order.shippingAddress?.longitude) {
    markers.push({
      id: "dest",
      lat: Number(order.shippingAddress.latitude),
      lng: Number(order.shippingAddress.longitude),
      badge: "H",
      color: "#C39A52",
      title: "Delivery Destination",
      subtitle: `${order.shippingAddress.address_line1}, ${order.shippingAddress.city}`,
    });
  }

  const routeCoordinates =
    tracking?.osrm_route?.route?.geometry?.coordinates?.map(([lng, lat]) => [lat, lng]) || null;
  const center = liveCoord
    ? [Number(liveCoord.latitude), Number(liveCoord.longitude)]
    : [19.0607, 72.8275];

  const partnerUser = tracking?.assignment?.partner?.user;
  const vehicle = tracking?.assignment?.partner?.vehicles?.[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to={`/account/orders/${id}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#641B32] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Order {order.order_number}
          </Link>
          <h1 className="mt-1 font-serif text-2xl font-bold text-[#3D1023]">
            Own-Partner Live GPS Tracking
          </h1>
        </div>
        <Button
          size="small"
          variant="outlined"
          color="primary"
          onClick={refresh}
          startIcon={<RefreshCw className="h-3.5 w-3.5" />}
        >
          Refresh GPS
        </Button>
      </div>

      {order.delivery_otp_code && order.status !== "cancelled" && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#C39A52] bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <KeyRound className="h-6 w-6 text-[#641B32]" />
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#A83F5E]">
                Secure Delivery OTP
              </p>
              <p className="text-xs text-[#3D1023]/80">
                Share only when your parcel is inspected at doorstep handover.
              </p>
            </div>
          </div>
          <span className="rounded-xl bg-[#F5E7E8] px-5 py-2 font-mono text-2xl font-bold tracking-[0.25em] text-[#641B32]">
            {order.delivery_otp_code}
          </span>
        </div>
      )}

      <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-5 shadow-sm">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-bold text-[#3D1023]">
            <MapPin className="h-4 w-4 text-[#641B32]" /> Order Status:{" "}
            <span className="capitalize">{order.status.replace(/_/g, " ")}</span>
          </span>
          {liveCoord ? (
            <span
              className={`rounded-full px-3 py-1 font-medium ${
                isLocationStale(liveCoord.recorded_at)
                  ? "bg-amber-100 text-amber-800"
                  : "bg-emerald-100 text-emerald-800"
              }`}
            >
              {isLocationStale(liveCoord.recorded_at) ? "Last Location Stale" : "Live GPS"} &bull;{" "}
              {formatDateTime(liveCoord.recorded_at)}
            </span>
          ) : (
            <span className="text-[#641B32]/75">Awaiting active GPS signal</span>
          )}
        </div>
        <TaantiraMap center={center} markers={markers} routeCoordinates={routeCoordinates} heightClass="h-96" />
      </div>

      {partnerUser && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#D9A0A9]/40 bg-white p-5 text-xs shadow-sm">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#A83F5E]">
              Assigned Taantira Partner
            </p>
            <p className="mt-1 text-sm font-bold text-[#3D1023]">{partnerUser.full_name}</p>
            {vehicle && (
              <p className="text-[#641B32]/80">
                Vehicle: {vehicle.vehicle_type} ({vehicle.vehicle_number})
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {partnerUser.phone && (
              <a
                href={`tel:${partnerUser.phone}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#641B32] px-4 py-2 font-semibold text-[#FFF9F2]"
              >
                <Phone className="h-3.5 w-3.5" /> Call Partner
              </a>
            )}
            <Link
              to="/account/support"
              className="rounded-full border border-[#D9A0A9] px-4 py-2 font-semibold text-[#641B32]"
            >
              Need Help?
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

export function AccountOrderCourierPage() {
  const { id } = useParams();
  const { order, loading, error, refresh } = useOrderWithTracking(id);
  const [copied, setCopied] = useState(false);

  if (loading) {
    return <div className="rounded-2xl bg-white p-6 text-sm text-[#641B32]">Loading courier tracking...</div>;
  }
  if (error || !order) {
    return <Alert severity="error">{error || "Order not found."}</Alert>;
  }

  const shipment = order.courierShipment;

  const copyAwb = async () => {
    if (!shipment?.awb_number) return;
    await navigator.clipboard?.writeText(shipment.awb_number);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to={`/account/orders/${id}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#641B32] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Order {order.order_number}
          </Link>
          <h1 className="mt-1 font-serif text-2xl font-bold text-[#3D1023]">
            Courier Shipment Milestones
          </h1>
        </div>
        <Button size="small" variant="outlined" onClick={refresh} startIcon={<RefreshCw className="h-3.5 w-3.5" />}>
          Refresh
        </Button>
      </div>

      <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-6 shadow-sm">
        {!shipment ? (
          <div className="space-y-2 text-xs text-[#641B32]/85">
            <Truck className="h-6 w-6 text-[#A83F5E]" />
            <p className="font-semibold text-[#3D1023]">Courier dispatch pending</p>
            <p>Your parcel is being prepared by Taantira . Once booked, AWB tracking appears here.</p>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-[#FFF9F2] p-4 text-xs">
              <div className="space-y-1">
                <p>Courier Partner: <strong>{shipment.courier_company}</strong></p>
                <p className="flex items-center gap-2">
                  AWB Number: <strong className="font-mono text-sm text-[#641B32]">{shipment.awb_number}</strong>
                  <button
                    type="button"
                    onClick={copyAwb}
                    className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#D9A0A9] bg-white px-2 py-0.5 text-[11px] font-semibold"
                  >
                    {copied ? <Check className="h-3 w-3 text-emerald-700" /> : <Copy className="h-3 w-3" />}
                    {copied ? "Copied" : "Copy"}
                  </button>
                </p>
                <p>Status: <strong className="capitalize">{shipment.shipment_status}</strong></p>
              </div>
              {shipment.tracking_url && (
                <a
                  href={shipment.tracking_url}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-full bg-[#641B32] px-5 py-2 font-semibold text-[#FFF9F2]"
                >
                  Open Courier Site
                </a>
              )}
            </div>

            <div className="space-y-3">
              <h2 className="text-sm font-bold text-[#3D1023]">Transit Timeline</h2>
              {(shipment.events || []).length === 0 ? (
                <p className="text-xs text-[#641B32]/75">Awaiting carrier scan updates.</p>
              ) : (
                shipment.events.map((ev) => (
                  <div
                    key={ev.id}
                    className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-[#F5E7E8] p-3.5 text-xs"
                  >
                    <div>
                      <p className="font-bold text-[#3D1023]">
                        {ev.status} {ev.location ? `• ${ev.location}` : ""}
                      </p>
                      <p className="mt-0.5 text-[#641B32]/80">{ev.description}</p>
                    </div>
                    <span className="text-[11px] text-[#641B32]/70">
                      {formatDateTime(ev.event_time)}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const CANCEL_REASONS = [
  "Ordered by mistake / duplicate order",
  "Found a better drape or color choice",
  "Need to update delivery address",
  "Delivery timeline does not match event date",
];

export function AccountOrderCancelPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { order, loading, error } = useOrderWithTracking(id);
  const [reason, setReason] = useState(CANCEL_REASONS[0]);
  const [details, setDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitErr, setSubmitErr] = useState("");

  if (loading) return <div className="rounded-2xl bg-white p-6 text-sm text-[#641B32]">Loading order...</div>;
  if (error || !order) return <Alert severity="error">{error || "Order not found."}</Alert>;

  const blocked = ["shipped", "delivered", "cancelled", "returned"].includes(order.status);

  const onConfirmCancel = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitErr("");
    try {
      await api.post(`/orders/${id}/cancel`, { reason, details: details || null });
      navigate(`/account/orders/${id}`, { replace: true });
    } catch (err) {
      setSubmitErr(err.response?.data?.message || "Unable to cancel order.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <Link
        to={`/account/orders/${id}`}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#641B32] hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Order {order.order_number}
      </Link>

      <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-6 shadow-sm">
        <h1 className="flex items-center gap-2 font-serif text-2xl font-bold text-[#3D1023]">
          <XCircle className="h-6 w-6 text-rose-700" /> Cancel Order {order.order_number}
        </h1>
        <p className="mt-1 text-xs text-[#641B32]/80">
          Order Total: <strong>{formatINR(order.total_amount)}</strong> &bull; Current Status:{" "}
          <strong className="uppercase">{order.status.replace(/_/g, " ")}</strong>
        </p>

        {blocked ? (
          <Alert severity="warning" className="mt-4">
            Orders in <strong>{order.status.replace(/_/g, " ")}</strong> status cannot be cancelled directly. Once delivered, you can request a return or contact{" "}
            <Link to="/account/support" className="font-bold underline">
              Concierge Support
            </Link>.
          </Alert>
        ) : (
          <form onSubmit={onConfirmCancel} className="mt-5 space-y-4">
            {submitErr && <Alert severity="error">{submitErr}</Alert>}
            <TextField
              select
              fullWidth
              size="small"
              label="Cancellation Reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            >
              {CANCEL_REASONS.map((r) => (
                <MenuItem key={r} value={r}>
                  {r}
                </MenuItem>
              ))}
            </TextField>
            <TextField
              fullWidth
              size="small"
              multiline
              rows={3}
              label="Additional Note (Optional)"
              value={details}
              onChange={(e) => setDetails(e.target.value)}
            />
            <div className="rounded-xl bg-[#FFF9F2] p-3 text-xs text-[#641B32]/85">
              Stock will be released immediately upon cancellation. Prepaid Manual UPI orders paid into bank settlement are eligible for refund reconciliation.
            </div>
            <Button type="submit" variant="contained" color="error" disabled={submitting}>
              {submitting ? "Cancelling..." : "Confirm Order Cancellation"}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}

export function AccountOrderReturnPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { order, loading, error } = useOrderWithTracking(id);
  const [requestType, setRequestType] = useState("return");
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [selectedIds, setSelectedIds] = useState(null);
  const [submitErr, setSubmitErr] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const effectiveSelected =
    selectedIds ?? (order?.items?.length ? { [order.items[0].id]: 1 } : {});

  if (loading) return <div className="rounded-2xl bg-white p-6 text-sm text-[#641B32]">Loading order items...</div>;
  if (error || !order) return <Alert severity="error">{error || "Order not found."}</Alert>;

  const toggleItem = (item) => {
    setSelectedIds((prev) => {
      const base = prev ?? (order?.items?.length ? { [order.items[0].id]: 1 } : {});
      const copy = { ...base };
      if (copy[item.id]) delete copy[item.id];
      else copy[item.id] = 1;
      return copy;
    });
  };

  const onSubmitReturn = async (e) => {
    e.preventDefault();
    const chosen = Object.entries(effectiveSelected).map(([order_item_id, quantity]) => ({
      order_item_id: Number(order_item_id),
      quantity: Number(quantity),
    }));
    if (chosen.length === 0) {
      setSubmitErr("Select at least one ordered piece to return or exchange.");
      return;
    }
    if (reason.trim().length < 3) {
      setSubmitErr("Enter a clear reason (at least 3 characters).");
      return;
    }
    setSubmitting(true);
    setSubmitErr("");
    try {
      await api.post("/returns", {
        order_id: order.id,
        request_type: requestType,
        reason: reason.trim(),
        details: details.trim() || null,
        items: chosen,
      });
      navigate("/account/returns", { replace: true });
    } catch (err) {
      setSubmitErr(err.response?.data?.message || "Unable to submit return request.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <Link
        to={`/account/orders/${id}`}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#641B32] hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Order {order.order_number}
      </Link>

      <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-6 shadow-sm">
        <h1 className="flex items-center gap-2 font-serif text-2xl font-bold text-[#3D1023]">
          <RotateCcw className="h-6 w-6 text-[#641B32]" /> Return or Exchange Items
        </h1>

        {order.status !== "delivered" ? (
          <Alert severity="info" className="mt-4">
            Returns and exchanges are available once an order is marked <strong>Delivered</strong>. Current status:{" "}
            <span className="uppercase">{order.status}</span>.
          </Alert>
        ) : (
          <form onSubmit={onSubmitReturn} className="mt-5 space-y-5">
            {submitErr && <Alert severity="error">{submitErr}</Alert>}

            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-[#641B32]">
                Select Items From Order {order.order_number}
              </p>
              {(order.items || []).map((item) => {
                const checked = Boolean(effectiveSelected[item.id]);
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-[#F5E7E8] p-3 text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <Checkbox
                        size="small"
                        checked={checked}
                        onChange={() => toggleItem(item)}
                      />
                      <div>
                        <p className="font-bold text-[#3D1023]">{item.product_name}</p>
                        <p className="text-[#641B32]/75">
                          {item.size} &bull; Ordered Qty: {item.quantity} &bull; {formatINR(item.total_price)}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <TextField
                select
                size="small"
                label="Resolution Type"
                value={requestType}
                onChange={(e) => setRequestType(e.target.value)}
              >
                <MenuItem value="return">Return &amp; Refund</MenuItem>
                <MenuItem value="exchange">Exchange for Replacement</MenuItem>
              </TextField>
              <TextField
                size="small"
                label="Reason for Return / Exchange"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                required
              />
            </div>

            <TextField
              fullWidth
              size="small"
              multiline
              rows={3}
              label="Condition & Packaging Notes"
              value={details}
              onChange={(e) => setDetails(e.target.value)}
            />

            <Button type="submit" variant="contained" color="primary" disabled={submitting}>
              {submitting ? "Submitting..." : "Submit Return / Exchange Request"}
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
