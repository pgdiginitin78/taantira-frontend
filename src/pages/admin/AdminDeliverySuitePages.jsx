import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Alert, Button, Checkbox, FormControlLabel, MenuItem, TextField } from "@mui/material";
import { AlertTriangle, ArrowLeft, CheckCircle2, MapPin, Navigation, Package, Truck, Wallet } from "lucide-react";
import api from "../../services/api";
import { connectSocket, getSocket } from "../../services/socket";
import DataTable from "../../components/DataTable";
import TaantiraMap from "../../components/TaantiraMap";
import SuperAdminPartnerForm from "../../components/admin/SuperAdminPartnerForm";
import { formatDateTime, formatINR } from "../../utils/formatters";

export function AdminDeliveryApplicationsPage() {
  const [partners, setPartners] = useState([]);
  const [filter, setFilter] = useState("all");

  const load = useCallback(() => {
    api.get("/delivery/partners").then((res) => setPartners(res.data?.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const rows = useMemo(
    () => (filter === "all" ? partners : partners.filter((p) => p.approval_status === filter)),
    [partners, filter],
  );

  const columns = [
    { header: "Code", accessorKey: "partner_code" },
    { header: "Applicant", accessorFn: (r) => r.user?.full_name || "—" },
    { header: "City / PIN", accessorFn: (r) => `${r.city} (${r.pincode})` },
    { header: "Vehicle", accessorFn: (r) => r.vehicles?.[0]?.vehicle_number || "—" },
    { header: "Doc", accessorFn: (r) => r.documents?.[0]?.doc_type || "—" },
    { header: "Status", accessorKey: "approval_status" },
    {
      header: "Review",
      cell: ({ row }) => (
        <Link
          to={`/admin/delivery/applications/${row.original.id}`}
          className="rounded-lg bg-[#641B32] px-3 py-1 text-[11px] font-semibold text-[#FFF9F2]"
        >
          Inspect
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-2xl font-bold text-[#3D1023]">Partner Applications Queue</h1>
        <div className="flex gap-1.5">
          {["all", "pending", "approved", "rejected", "suspended"].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setFilter(st)}
              className={`cursor-pointer rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                filter === st ? "bg-[#641B32] text-[#FFF9F2]" : "border border-[#D9A0A9] bg-white text-[#641B32]"
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>
      <DataTable data={rows} columns={columns} searchPlaceholder="Search applicant name, code, city..." />
    </div>
  );
}

export function AdminDeliveryApplicationDetailPage() {
  const { id } = useParams();
  const [partner, setPartner] = useState(null);
  const [reason, setReason] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const loadPartner = useCallback(() => {
    api
      .get("/delivery/partners")
      .then((res) => {
        const found = (res.data?.data || []).find((p) => String(p.id) === String(id));
        setPartner(found || null);
        if (!found) setErr("Partner application not found.");
      })
      .catch((e) => setErr(e.response?.data?.message || "Unable to load application."));
  }, [id]);

  useEffect(() => {
    loadPartner();
  }, [loadPartner]);

  const decide = async (approval_status) => {
    setMsg("");
    setErr("");
    try {
      await api.put(`/delivery/partners/${id}/verify`, {
        approval_status,
        rejection_reason: reason || null,
      });
      setMsg(`Partner marked ${approval_status}.`);
      loadPartner();
    } catch (e) {
      setErr(e.response?.data?.message || "Unable to update verification.");
    }
  };

  if (err && !partner) return <Alert severity="error">{err}</Alert>;
  if (!partner) return <div className="rounded-2xl bg-white p-6 text-sm text-[#641B32]">Loading partner record...</div>;

  return (
    <div className="space-y-6">
      <Link to="/admin/delivery/applications" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#641B32] hover:underline">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Applications
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-[#D9A0A9]/40 bg-white p-6 shadow-sm">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[#A83F5E]">{partner.partner_code}</p>
          <h1 className="font-serif text-2xl font-bold text-[#3D1023]">{partner.user?.full_name}</h1>
          <p className="text-xs text-[#641B32]/80">{partner.user?.email} &bull; {partner.user?.phone}</p>
        </div>
        <span className="rounded-full bg-[#F5E7E8] px-4 py-1 text-xs font-bold uppercase text-[#641B32]">
          {partner.approval_status}
        </span>
      </div>

      {msg && <Alert severity="success">{msg}</Alert>}
      {err && <Alert severity="error">{err}</Alert>}

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 text-xs">
        <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-5 space-y-2">
          <h2 className="text-sm font-bold text-[#3D1023]">Address &amp; Service PINs</h2>
          <p>{partner.address}, {partner.city}, {partner.state} - {partner.pincode}</p>
          <p><strong>Service PINs:</strong> {(partner.service_pincodes_json || []).join(", ")}</p>
        </div>
        <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-5 space-y-2">
          <h2 className="text-sm font-bold text-[#3D1023]">Vehicle &amp; Documents</h2>
          {(partner.vehicles || []).map((v) => (
            <p key={v.id}>Vehicle: <strong>{v.vehicle_type}</strong> &bull; {v.vehicle_number}</p>
          ))}
          {(partner.documents || []).map((d) => (
            <p key={d.id}>
              Document: <strong>{d.doc_type}</strong> ({d.doc_number_masked}) &bull;{" "}
              <span className="capitalize">{d.verification_status}</span>
            </p>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-6 space-y-4">
        <h2 className="text-base font-bold text-[#3D1023]">Verification Decision</h2>
        <TextField size="small" fullWidth label="Verification Note / Rejection Reason (Optional)" value={reason} onChange={(e) => setReason(e.target.value)} />
        <div className="flex flex-wrap gap-3">
          <Button variant="contained" color="primary" onClick={() => decide("approved")} startIcon={<CheckCircle2 className="h-4 w-4" />}>
            Approve Partner
          </Button>
          <Button variant="outlined" color="error" onClick={() => decide("rejected")}>
            Reject Application
          </Button>
          <Button variant="outlined" color="warning" onClick={() => decide("suspended")}>
            Suspend Account
          </Button>
        </div>
      </div>
    </div>
  );
}

export function AdminDeliveryPartnersRosterPage() {
  const [partners, setPartners] = useState([]);
  const [msg, setMsg] = useState("");

  const load = useCallback(() => {
    api.get("/delivery/partners").then((res) => setPartners(res.data?.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const setStatus = async (id, approval_status) => {
    await api.put(`/delivery/partners/${id}/verify`, { approval_status });
    setMsg(`Partner #${id} set to ${approval_status}.`);
    load();
  };

  const columns = [
    { header: "Code", accessorKey: "partner_code" },
    { header: "Name", accessorFn: (r) => r.user?.full_name || "—" },
    { header: "City", accessorKey: "city" },
    { header: "PINs", accessorFn: (r) => (r.service_pincodes_json || []).join(", ") },
    { header: "Online", accessorFn: (r) => (r.is_online ? "Online" : "Offline") },
    { header: "Status", accessorKey: "approval_status" },
    {
      header: "Actions",
      cell: ({ row }) => (
        <div className="flex gap-1.5">
          {row.original.approval_status === "approved" ? (
            <Button size="small" variant="outlined" color="warning" onClick={() => setStatus(row.original.id, "suspended")}>
              Suspend
            </Button>
          ) : (
            <Button size="small" variant="contained" color="primary" onClick={() => setStatus(row.original.id, "approved")}>
              Activate
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <h1 className="font-serif text-2xl font-bold text-[#3D1023]">Fleet Partner Roster</h1>
      {msg && <Alert severity="success">{msg}</Alert>}
      <SuperAdminPartnerForm onCreated={load} />
      <DataTable data={partners} columns={columns} searchPlaceholder="Search partner code, name, PINs..." />
    </div>
  );
}

export function AdminDeliveryCoveragePage({ defaultSection = "coverage" }) {
  const [zones, setZones] = useState([]);
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("");
  const [baseFee, setBaseFee] = useState(99);
  const [payout, setPayout] = useState(65);
  const [hours, setHours] = useState(24);
  const [pinsCsv, setPinsCsv] = useState("");
  const [codAvailable, setCodAvailable] = useState(true);
  const [testPin, setTestPin] = useState("");
  const [testResult, setTestResult] = useState(null);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const loadZones = useCallback(() => {
    api.get("/delivery/zones").then((res) => setZones(res.data?.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    loadZones();
  }, [loadZones]);

  const onCreateZone = async (e) => {
    e.preventDefault();
    setMsg("");
    setErr("");
    const pincodes = pinsCsv
      .split(",")
      .map((s) => s.trim())
      .filter((s) => /^\d{6}$/.test(s));
    if (pincodes.length === 0) {
      setErr("Enter at least one valid 6-digit PIN code separated by commas.");
      return;
    }
    try {
      await api.post("/delivery/zones", {
        name,
        city,
        state: stateName,
        base_fee: Number(baseFee),
        per_order_payout: Number(payout),
        estimated_hours: Number(hours),
        pincodes,
        cod_available: codAvailable,
      });
      setMsg(`Zone "${name}" saved with ${pincodes.length} PIN code(s).`);
      setName("");
      setCity("");
      setStateName("");
      setPinsCsv("");
      loadZones();
    } catch (e2) {
      setErr(e2.response?.data?.message || "Unable to create zone.");
    }
  };

  const onTestPin = async () => {
    setErr("");
    try {
      const res = await api.get(`/checkout/pincode/${testPin.trim()}`);
      setTestResult(res.data?.data || null);
    } catch (e2) {
      setErr(e2.response?.data?.message || "Invalid PIN code.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-serif text-2xl font-bold text-[#3D1023]">
          {defaultSection === "rates" ? "Delivery Charges, Payouts & Rate Rules" : "Service Zones & PIN Code Coverage"}
        </h1>
        <Link to="/admin/settings" className="rounded-lg border border-[#641B32] px-3 py-1.5 text-xs font-semibold text-[#641B32]">
          Global Shipping Thresholds
        </Link>
      </div>

      {msg && <Alert severity="success">{msg}</Alert>}
      {err && <Alert severity="error">{err}</Alert>}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-6 shadow-sm lg:col-span-7">
          <h2 className="mb-4 text-base font-bold text-[#3D1023]">Create Delivery Zone &amp; PIN List</h2>
          <form onSubmit={onCreateZone} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <TextField size="small" label="Zone Name" value={name} onChange={(e) => setName(e.target.value)} required />
            <TextField size="small" label="City" value={city} onChange={(e) => setCity(e.target.value)} required />
            <TextField size="small" label="State" value={stateName} onChange={(e) => setStateName(e.target.value)} required />
            <TextField size="small" type="number" label="Customer Delivery Fee (INR)" value={baseFee} onChange={(e) => setBaseFee(e.target.value)} />
            <TextField size="small" type="number" label="Partner Payout (INR)" value={payout} onChange={(e) => setPayout(e.target.value)} />
            <TextField size="small" type="number" label="SLA (Hours)" value={hours} onChange={(e) => setHours(e.target.value)} />
            <TextField size="small" className="sm:col-span-3" label="6-Digit PINs (comma-separated, e.g. 400001, 400050)" value={pinsCsv} onChange={(e) => setPinsCsv(e.target.value)} required />
            <div className="sm:col-span-3">
              <FormControlLabel control={<Checkbox size="small" checked={codAvailable} onChange={(e) => setCodAvailable(e.target.checked)} />} label={<span className="text-xs">COD Eligible</span>} />
            </div>
            <div className="sm:col-span-3">
              <Button type="submit" variant="contained" color="primary">
                Save Coverage Zone
              </Button>
            </div>
          </form>
        </div>

        <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-6 shadow-sm lg:col-span-5 space-y-3">
          <h2 className="text-base font-bold text-[#3D1023]">Test Customer PIN Code</h2>
          <div className="flex gap-2">
            <TextField size="small" fullWidth label="Enter 6-Digit PIN" value={testPin} onChange={(e) => setTestPin(e.target.value)} />
            <Button variant="outlined" onClick={onTestPin}>Check</Button>
          </div>
          {testResult && (
            <div className="rounded-xl bg-[#FFF9F2] p-4 text-xs space-y-1">
              <p className="font-bold text-[#641B32]">{testResult.zone_name} ({testResult.pincode})</p>
              <p>Own Fleet: {testResult.own_partner_available ? "Available" : "Courier Dispatch"}</p>
              <p>COD: {testResult.cod_available ? "Available" : "Prepaid Only"} &bull; Fee: {formatINR(testResult.shipping_fee)}</p>
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3 text-xs">
        {zones.map((z) => (
          <div key={z.id} className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-5 shadow-xs">
            <p className="font-bold text-[#641B32]">{z.name}</p>
            <p className="text-[#A83F5E]">{z.city}, {z.state}</p>
            <p className="mt-2">Fee: {formatINR(z.base_fee)} &bull; Partner Payout: {formatINR(z.per_order_payout)}</p>
            <p className="mt-1 text-[#3D1023]/80">PINs: {(z.pincodes || []).map((p) => p.pincode).join(", ")}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminDeliveryDispatchPage() {
  const [orders, setOrders] = useState([]);
  const [partners, setPartners] = useState([]);
  const [selectedPartner, setSelectedPartner] = useState({});
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const load = useCallback(() => {
    api.get("/orders/admin/all").then((r) => setOrders(r.data?.data || [])).catch(() => {});
    api.get("/delivery/partners").then((r) => setPartners(r.data?.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const approvedPartners = partners.filter((p) => p.approval_status === "approved");
  const queueOrders = orders.filter((o) => !["delivered", "cancelled", "returned"].includes(o.status));

  const assignOrder = async (orderId) => {
    const partnerId = selectedPartner[orderId];
    if (!partnerId) return;
    setMsg("");
    setErr("");
    try {
      await api.post("/delivery/assign", { order_id: orderId, delivery_partner_id: Number(partnerId) });
      setMsg(`Order #${orderId} assigned to partner.`);
      load();
    } catch (e) {
      setErr(e.response?.data?.message || "Assignment failed.");
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="flex items-center gap-2 font-serif text-2xl font-bold text-[#3D1023]">
        <Package className="h-6 w-6 text-[#641B32]" /> Dispatch Assignment Board
      </h1>
      {msg && <Alert severity="success">{msg}</Alert>}
      {err && <Alert severity="error">{err}</Alert>}

      <div className="space-y-3">
        {queueOrders.length === 0 ? (
          <div className="rounded-2xl bg-white p-8 text-center text-xs text-[#641B32]/80">All orders dispatched or completed.</div>
        ) : (
          queueOrders.map((o) => (
            <div key={o.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#D9A0A9]/40 bg-white p-5 text-xs shadow-xs">
              <div>
                <Link to={`/admin/orders/${o.id}`} className="text-sm font-bold text-[#641B32] hover:underline">
                  {o.order_number}
                </Link>
                <p>{o.shippingAddress?.recipient_name} &bull; PIN {o.shippingAddress?.pincode} ({o.shippingAddress?.city})</p>
                <p className="capitalize text-[#A83F5E]">Mode: {o.delivery_mode.replace(/_/g, " ")} &bull; Stage: {o.status.replace(/_/g, " ")}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <TextField
                  select
                  size="small"
                  label="Select Approved Partner"
                  value={selectedPartner[o.id] || ""}
                  onChange={(e) => setSelectedPartner((p) => ({ ...p, [o.id]: e.target.value }))}
                  className="min-w-52"
                >
                  {approvedPartners.map((p) => (
                    <MenuItem key={p.id} value={p.id}>
                      {p.user?.full_name} ({p.partner_code}) {p.is_online ? "• Online" : ""}
                    </MenuItem>
                  ))}
                </TextField>
                <Button size="small" variant="contained" color="primary" onClick={() => assignOrder(o.id)}>
                  Dispatch Partner
                </Button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function AdminDeliveryLiveMapPage() {
  const [fleet, setFleet] = useState([]);

  const loadFleet = useCallback(() => {
    api.get("/tracking/fleet/active").then((res) => setFleet(res.data?.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    loadFleet();
    const socket = connectSocket();
    if (socket) {
      const onLoc = () => loadFleet();
      socket.on("tracking:location", onLoc);
      return () => socket.off("tracking:location", onLoc);
    }
    const timer = setInterval(() => {
      if (!getSocket()) loadFleet();
    }, 15000);
    return () => clearInterval(timer);
  }, [loadFleet]);

  const markers = fleet
    .filter((p) => p.currentLocation)
    .map((p) => ({
      id: `p-${p.id}`,
      lat: Number(p.currentLocation.latitude),
      lng: Number(p.currentLocation.longitude),
      badge: p.partner_code?.slice(-2) || "DP",
      color: p.is_stale ? "#C39A52" : "#641B32",
      title: `${p.user?.full_name} (${p.partner_code})`,
      subtitle: p.is_stale ? "Stale update" : "Live GPS active",
      timestamp: formatDateTime(p.currentLocation.recorded_at),
    }));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="flex items-center gap-2 font-serif text-2xl font-bold text-[#3D1023]">
          <Navigation className="h-6 w-6 text-[#641B32]" /> Live Fleet GPS Map
        </h1>
        <Button size="small" variant="outlined" onClick={loadFleet}>
          Refresh Fleet
        </Button>
      </div>
      <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-5 shadow-sm">
        <TaantiraMap
          center={markers[0] ? [markers[0].lat, markers[0].lng] : [19.0607, 72.8275]}
          markers={markers}
          heightClass="h-[460px]"
        />
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3 text-xs">
        {fleet.map((p) => (
          <div key={p.id} className="rounded-xl border border-[#D9A0A9]/40 bg-white p-4">
            <p className="font-bold text-[#3D1023]">{p.user?.full_name} ({p.partner_code})</p>
            <p className="text-[#641B32]/80">Active Trips: {p.assignments?.length || 0} &bull; {p.is_online ? "Online" : "Offline"}</p>
            {p.currentLocation && (
              <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-[#A83F5E]">
                <MapPin className="h-3 w-3" /> {formatDateTime(p.currentLocation.recorded_at)}
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminDeliveryCourierPage() {
  const [orders, setOrders] = useState([]);
  const [selectedShipmentId, setSelectedShipmentId] = useState("");
  const [evStatus, setEvStatus] = useState("In Transit");
  const [evLocation, setEvLocation] = useState("");
  const [evDesc, setEvDesc] = useState("");
  const [orderStatus, setOrderStatus] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const load = useCallback(() => {
    api.get("/orders/admin/all").then((r) => setOrders(r.data?.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const shipments = orders.filter((o) => Boolean(o.courierShipment));

  const onAddMilestone = async (e) => {
    e.preventDefault();
    if (!selectedShipmentId) return;
    setMsg("");
    setErr("");
    try {
      await api.post(`/shipping/couriers/${selectedShipmentId}/events`, {
        status: evStatus,
        location: evLocation || null,
        description: evDesc,
        ...(orderStatus ? { customer_order_status: orderStatus } : {}),
      });
      setMsg("Courier milestone saved.");
      setEvLocation("");
      setEvDesc("");
      setOrderStatus("");
      load();
    } catch (e2) {
      setErr(e2.response?.data?.message || "Unable to add milestone.");
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="flex items-center gap-2 font-serif text-2xl font-bold text-[#3D1023]">
        <Truck className="h-6 w-6 text-[#641B32]" /> Courier Shipments &amp; Milestones
      </h1>
      {msg && <Alert severity="success">{msg}</Alert>}
      {err && <Alert severity="error">{err}</Alert>}

      <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-6 shadow-sm">
        <h2 className="mb-3 text-base font-bold text-[#3D1023]">Add Courier Tracking Event</h2>
        <form onSubmit={onAddMilestone} className="grid grid-cols-1 gap-3 sm:grid-cols-5">
          <TextField select size="small" label="Shipment" value={selectedShipmentId} onChange={(e) => setSelectedShipmentId(e.target.value)} required>
            {shipments.map((o) => (
              <MenuItem key={o.courierShipment.id} value={o.courierShipment.id}>
                {o.order_number} ({o.courierShipment.awb_number})
              </MenuItem>
            ))}
          </TextField>
          <TextField size="small" label="Milestone" value={evStatus} onChange={(e) => setEvStatus(e.target.value)} required />
          <TextField size="small" label="Hub / City" value={evLocation} onChange={(e) => setEvLocation(e.target.value)} />
          <TextField size="small" label="Description" value={evDesc} onChange={(e) => setEvDesc(e.target.value)} required />
          <TextField select size="small" label="Update Order Status?" value={orderStatus} onChange={(e) => setOrderStatus(e.target.value)}>
            <MenuItem value="">Keep Current</MenuItem>
            <MenuItem value="shipped">Shipped</MenuItem>
            <MenuItem value="delivered">Delivered</MenuItem>
            <MenuItem value="returned">Returned</MenuItem>
          </TextField>
          <div className="sm:col-span-5">
            <Button type="submit" variant="contained" color="primary">
              Record Milestone Event
            </Button>
          </div>
        </form>
      </div>

      <div className="space-y-3 text-xs">
        {shipments.length === 0 ? (
          <div className="rounded-2xl bg-white p-8 text-center text-[#641B32]/80">No third-party courier shipments booked yet.</div>
        ) : (
          shipments.map((o) => (
            <div key={o.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#D9A0A9]/40 bg-white p-4">
              <div>
                <p className="font-bold text-[#641B32]">{o.order_number} &bull; {o.courierShipment.courier_company}</p>
                <p>AWB: <strong>{o.courierShipment.awb_number}</strong> &bull; Status: <span className="capitalize">{o.courierShipment.shipment_status}</span></p>
              </div>
              <Link to={`/admin/orders/${o.id}`} className="rounded-full border border-[#D9A0A9] px-3 py-1 font-semibold text-[#641B32]">
                View Order
              </Link>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function AdminDeliveryExceptionsPage() {
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    api.get("/orders/admin/all").then((r) => setOrders(r.data?.data || [])).catch(() => {});
  }, []);

  const exceptions = orders.filter(
    (o) =>
      ["failed", "returned", "cancelled"].includes(o.status) ||
      (o.deliveryAssignments || []).some((a) => ["rejected", "failed", "rto"].includes(a.status)),
  );

  return (
    <div className="space-y-6">
      <h1 className="flex items-center gap-2 font-serif text-2xl font-bold text-[#3D1023]">
        <AlertTriangle className="h-6 w-6 text-amber-600" /> Delivery Exceptions, Rejections &amp; RTO
      </h1>
      {exceptions.length === 0 ? (
        <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-8 text-center text-xs text-[#641B32]/80">
          Zero failed deliveries, rejections, or RTO incidents reported.
        </div>
      ) : (
        <div className="space-y-3 text-xs">
          {exceptions.map((o) => (
            <div key={o.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-white p-4">
              <div>
                <p className="font-bold text-[#3D1023]">{o.order_number} &bull; Order Status: {o.status}</p>
                <p className="text-[#641B32]/80">
                  {o.shippingAddress?.city} {o.shippingAddress?.pincode} &bull; Total: {formatINR(o.total_amount)}
                </p>
              </div>
              <Link to={`/admin/orders/${o.id}`} className="rounded-full bg-[#641B32] px-4 py-1.5 font-semibold text-[#FFF9F2]">
                Resolve / Reassign
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const DEFAULT_SETTLE_START = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
const DEFAULT_SETTLE_END = new Date().toISOString().slice(0, 10);

export function AdminDeliverySettlementsPage() {
  const [partners, setPartners] = useState([]);
  const [partnerId, setPartnerId] = useState("");
  const [refNumber, setRefNumber] = useState("");
  const [start, setStart] = useState(DEFAULT_SETTLE_START);
  const [end, setEnd] = useState(DEFAULT_SETTLE_END);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    api.get("/delivery/partners").then((r) => setPartners(r.data?.data || [])).catch(() => {});
  }, []);

  const onSettle = async (e) => {
    e.preventDefault();
    setMsg("");
    setErr("");
    try {
      const res = await api.post("/delivery/settlements", {
        delivery_partner_id: Number(partnerId),
        reference_number: refNumber,
        period_start: start,
        period_end: end,
      });
      const total = res.data?.data?.total_amount;
      setMsg(`Settled ${formatINR(total || 0)} (Ref: ${refNumber}).`);
      setRefNumber("");
    } catch (e2) {
      setErr(e2.response?.data?.message || "Unable to settle partner earnings.");
    }
  };

  return (
    <div className="space-y-6">
      <h1 className="flex items-center gap-2 font-serif text-2xl font-bold text-[#3D1023]">
        <Wallet className="h-6 w-6 text-[#641B32]" /> Partner Earnings &amp; Settlements
      </h1>
      {msg && <Alert severity="success">{msg}</Alert>}
      {err && <Alert severity="error">{err}</Alert>}

      <form onSubmit={onSettle} className="grid grid-cols-1 gap-4 rounded-2xl border border-[#D9A0A9]/40 bg-white p-6 shadow-sm sm:grid-cols-2 lg:grid-cols-5">
        <TextField select size="small" label="Approved Partner" value={partnerId} onChange={(e) => setPartnerId(e.target.value)} required>
          {partners.filter((p) => p.approval_status === "approved").map((p) => (
            <MenuItem key={p.id} value={p.id}>{p.user?.full_name} ({p.partner_code})</MenuItem>
          ))}
        </TextField>
        <TextField size="small" label="Bank / UPI Reference #" value={refNumber} onChange={(e) => setRefNumber(e.target.value)} required />
        <TextField size="small" type="date" label="Period Start" value={start} onChange={(e) => setStart(e.target.value)} slotProps={{ inputLabel: { shrink: true } }} required />
        <TextField size="small" type="date" label="Period End" value={end} onChange={(e) => setEnd(e.target.value)} slotProps={{ inputLabel: { shrink: true } }} required />
        <Button type="submit" variant="contained" color="primary">
          Settle Payouts
        </Button>
      </form>
    </div>
  );
}
