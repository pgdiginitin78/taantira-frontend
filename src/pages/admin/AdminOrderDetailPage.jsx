import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Alert, Button, MenuItem, Select, TextField } from "@mui/material";
import { ArrowLeft, Download, MapPin, PackageCheck, Printer, Ruler, Truck } from "lucide-react";
import api from "../../services/api";
import { formatDateTime, formatINR } from "../../utils/formatters";
import { getMeasurementEntries, getSelectedAddonList } from "../../utils/addons";
import { downloadOrderInvoice, printOrderInvoice } from "../../utils/invoiceDownload";

const STATUS_OPTIONS = [
  "new",
  "processing",
  "packing",
  "ready_for_pickup",
  "shipped",
  "delivered",
  "cancelled",
  "failed",
  "returned",
];

export default function AdminOrderDetailPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [nextStatus, setNextStatus] = useState("");
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const loadOrder = useCallback(() => {
    api
      .get(`/orders/${id}`)
      .then((res) => {
        const o = res.data?.data || null;
        setOrder(o);
        if (o) setNextStatus(o.status);
        setErr("");
      })
      .catch((e) => setErr(e.response?.data?.message || "Unable to load order."));
  }, [id]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  const onUpdateStatus = async () => {
    setMsg("");
    setErr("");
    try {
      await api.put(`/orders/${id}/status`, { status: nextStatus, note: note || undefined });
      setMsg(`Order updated to ${nextStatus.replace(/_/g, " ")}.`);
      setNote("");
      loadOrder();
    } catch (e) {
      setErr(e.response?.data?.message || "Unable to update status.");
    }
  };

  if (err && !order) return <Alert severity="error">{err}</Alert>;
  if (!order) return <div className="rounded-2xl bg-white p-6 text-sm text-[#641B32]">Loading order details...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to="/admin/orders"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#641B32] hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Orders Queue
          </Link>
          <h1 className="mt-1 font-serif text-2xl font-bold text-[#3D1023]">
            Order {order.order_number} &bull; Fulfillment &amp; Packing
          </h1>
          <p className="text-xs text-[#641B32]/80">
            Placed {formatDateTime(order.placed_at)} &bull; Customer: <strong>{order.customer?.full_name}</strong> ({order.customer?.email})
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outlined"
            color="primary"
            size="small"
            onClick={() => downloadOrderInvoice(order)}
            startIcon={<Download className="h-4 w-4" />}
          >
            Download Bill
          </Button>
          <Button
            variant="contained"
            color="primary"
            size="small"
            onClick={() => printOrderInvoice(order)}
            startIcon={<Printer className="h-4 w-4" />}
          >
            Print / Save PDF
          </Button>
        </div>
      </div>

      {msg && <Alert severity="success">{msg}</Alert>}
      {err && <Alert severity="error">{err}</Alert>}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-6 shadow-sm">
            <h2 className="flex items-center gap-2 text-base font-bold text-[#3D1023]">
              <PackageCheck className="h-4 w-4 text-[#641B32]" /> Pick &amp; Pack Line Items ({(order.items || []).length})
            </h2>
            <div className="mt-4 divide-y divide-[#F5E7E8]">
              {(order.items || []).map((item) => {
                const custom = item.custom_options_json || {};
                const selectedAddons = getSelectedAddonList(custom);
                const measurements = getMeasurementEntries(custom);
                const qty = Math.max(1, Number(item.quantity || 1));
                const addonPerPiece = selectedAddons.reduce(
                  (acc, a) => acc + Number(a.price || 0),
                  0,
                );
                const baseUnit = Math.max(
                  0,
                  Number(item.unit_price || 0) - addonPerPiece,
                );

                return (
                  <div key={item.id} className="flex flex-wrap items-start justify-between gap-4 py-4 first:pt-0 last:pb-0 text-xs">
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      {item.image_url && (
                        <img
                          src={item.image_url}
                          alt={item.product_name}
                          className="h-20 w-15 shrink-0 rounded-lg border border-[#EFE2E5] object-cover object-top"
                        />
                      )}
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <p className="text-sm font-bold text-[#3D1023]">{item.product_name}</p>
                        <p className="text-[#641B32]/80">
                          SKU: <strong>{item.sku}</strong> &bull; Shade: <strong>{item.color_name || "Signature"}</strong> &bull; Size: <strong>{item.size || "Free Size"}</strong> &bull; Qty: <strong>{qty}</strong>
                        </p>

                        {selectedAddons.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-0.5 text-[10.5px] font-semibold text-[#641B32]">
                            {selectedAddons.map((addon) => (
                              <span
                                key={addon.key}
                                className="rounded-full border border-[#C39A52]/45 bg-[#FFF9F2] px-2.5 py-0.5"
                              >
                                + {addon.label} ({formatINR(addon.price)})
                              </span>
                            ))}
                          </div>
                        )}

                        {measurements.length > 0 && (
                          <div className="rounded-xl border border-[#C39A52]/45 bg-[#FCF7F1] p-2.5">
                            <p className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-wider text-[#641B32]">
                              <Ruler className="h-3.5 w-3.5 text-[#C39A52]" />
                              Captured Customer Measurements
                            </p>
                            <div className="mt-1.5 flex flex-wrap gap-2">
                              {measurements.map((m) => (
                                <span
                                  key={m.key}
                                  className="rounded-lg border border-[#E5D7CB] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#3D1023]"
                                >
                                  {m.label}: <span className="text-[#641B32]">{m.value}</span>
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {(custom.blouse_stitching_notes || custom.customisation_notes) && (
                          <div className="space-y-0.5 rounded-lg bg-[#FAF5F0] px-2.5 py-1.5 text-[11px] text-[#3D1023]">
                            {custom.blouse_stitching_notes && (
                              <p>
                                <strong>Blouse Stitching Notes:</strong> {custom.blouse_stitching_notes}
                              </p>
                            )}
                            {custom.customisation_notes && (
                              <p>
                                <strong>Customisation Notes:</strong> {custom.customisation_notes}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-bold text-[#641B32]">{formatINR(item.total_price)}</p>
                      <p className="mt-0.5 text-[10.5px] text-[#6F545E]">
                        Base {formatINR(baseUnit)}
                        {addonPerPiece > 0 ? ` + Add-ons ${formatINR(addonPerPiece)}` : ""}
                        {qty > 1 ? ` × ${qty}` : ""}
                      </p>
                      {Number(item.tax_amount) > 0 && (
                        <p className="text-[10px] text-[#6F545E]">
                          Incl. GST {formatINR(item.tax_amount)}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-6 shadow-sm">
            <h2 className="text-base font-bold text-[#3D1023]">Audit &amp; Fulfillment Timeline</h2>
            <div className="mt-3 space-y-2 text-xs">
              {(order.statusHistory || []).map((st) => (
                <div key={st.id} className="flex items-center justify-between rounded-xl bg-[#FFF9F2] p-3">
                  <div>
                    <span className="font-bold capitalize text-[#641B32]">
                      {st.to_status.replace(/_/g, " ")}
                    </span>
                    {st.note && <p className="text-[#3D1023]/80">{st.note}</p>}
                  </div>
                  <span className="text-[11px] text-[#641B32]/70">
                    {formatDateTime(st.created_at)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-5 shadow-sm space-y-3">
            <h2 className="text-sm font-bold text-[#3D1023]">Update Fulfillment Stage</h2>
            <Select
              fullWidth
              size="small"
              value={nextStatus}
              onChange={(e) => setNextStatus(e.target.value)}
            >
              {STATUS_OPTIONS.map((s) => (
                <MenuItem key={s} value={s} className="capitalize">
                  {s.replace(/_/g, " ")}
                </MenuItem>
              ))}
            </Select>
            <TextField
              size="small"
              fullWidth
              label="Packing / QC Note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            <Button variant="contained" color="primary" fullWidth onClick={onUpdateStatus}>
              Save Status Update
            </Button>
          </div>

          <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-5 text-xs shadow-sm space-y-2">
            <h2 className="flex items-center gap-1.5 text-sm font-bold text-[#3D1023]">
              <MapPin className="h-4 w-4 text-[#641B32]" /> Shipping Address
            </h2>
            <p className="font-semibold text-[#3D1023]">{order.shippingAddress?.recipient_name}</p>
            <p>{order.shippingAddress?.address_line1}</p>
            {order.shippingAddress?.address_line2 && <p>{order.shippingAddress.address_line2}</p>}
            {order.shippingAddress?.landmark && <p>Landmark: {order.shippingAddress.landmark}</p>}
            <p>
              {order.shippingAddress?.taluka ? `${order.shippingAddress.taluka}, ` : ""}
              {order.shippingAddress?.city}
              {order.shippingAddress?.district &&
              order.shippingAddress?.district !== order.shippingAddress?.city
                ? ` (${order.shippingAddress.district})`
                : ""}
              , {order.shippingAddress?.state} -{" "}
              <strong>{order.shippingAddress?.pincode}</strong>
            </p>
            <p>Phone: {order.shippingAddress?.phone}</p>
            {order.shippingAddress?.email && <p>Email: {order.shippingAddress.email}</p>}
          </div>

          <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-5 text-xs shadow-sm space-y-2">
            <h2 className="flex items-center gap-1.5 text-sm font-bold text-[#3D1023]">
              <Truck className="h-4 w-4 text-[#641B32]" /> Payment &amp; Bill Breakdown
            </h2>
            <p>
              Method: <strong className="uppercase">{order.payment_method.replace(/_/g, " ")}</strong> (
              <span className="capitalize">{order.payment_status.replace(/_/g, " ")}</span>)
            </p>
            {order.payments?.[0]?.customer_utr && (
              <p>Customer UTR: <strong>{order.payments[0].customer_utr}</strong></p>
            )}
            <div className="space-y-1.5 border-t border-[#F5E7E8] pt-2">
              <div className="flex justify-between">
                <span>Subtotal</span>
                <strong>{formatINR(order.subtotal)}</strong>
              </div>
              {Number(order.discount_amount) > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Coupon{order.coupon_code ? ` (${order.coupon_code})` : ""}</span>
                  <strong>-{formatINR(order.discount_amount)}</strong>
                </div>
              )}
              <div className="flex justify-between">
                <span>Taxes (GST)</span>
                <strong>{formatINR(order.tax_amount)}</strong>
              </div>
              <div className="flex justify-between">
                <span>Shipping</span>
                <strong>{Number(order.shipping_fee) === 0 ? "Complimentary" : formatINR(order.shipping_fee)}</strong>
              </div>
              <div className="flex justify-between border-t border-[#E5D7CB] pt-1.5 text-sm">
                <span className="font-bold text-[#3D1023]">Grand Total</span>
                <strong className="text-[#641B32]">{formatINR(order.total_amount)}</strong>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              <Link
                to="/admin/delivery/dispatch"
                className="rounded-full bg-[#641B32] px-3.5 py-1.5 font-semibold text-[#FFF9F2]"
              >
                Dispatch Board
              </Link>
              <Link
                to="/admin/payments/verification"
                className="rounded-full border border-[#D9A0A9] px-3.5 py-1.5 font-semibold text-[#641B32]"
              >
                Payment Queue
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
