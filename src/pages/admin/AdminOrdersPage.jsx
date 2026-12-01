import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MenuItem, Select } from "@mui/material";
import { Download, Eye } from "lucide-react";
import api from "../../services/api";
import DataTable from "../../components/DataTable";
import { formatINR, formatDateTime } from "../../utils/formatters";
import { getMeasurementEntries, getSelectedAddonList } from "../../utils/addons";
import { downloadOrderInvoice } from "../../utils/invoiceDownload";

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

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);

  const load = () => {
    api
      .get("/orders/admin/all")
      .then((res) => setOrders(res.data?.data || []))
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const updateStatus = async (orderId, status) => {
    await api.put(`/orders/${orderId}/status`, { status });
    load();
  };

  const columns = [
    {
      header: "Order #",
      accessorKey: "order_number",
      cell: ({ row }) => (
        <Link
          to={`/admin/orders/${row.original.id}`}
          className="font-bold text-[#641B32] hover:underline"
        >
          {row.original.order_number}
        </Link>
      ),
    },
    { header: "Customer", accessorFn: (r) => r.customer?.full_name || "—" },
    { header: "Mode", accessorFn: (r) => r.delivery_mode.replace(/_/g, " ") },
    {
      header: "Payment",
      accessorFn: (r) =>
        `${r.payment_method.toUpperCase()} (${r.payment_status})`,
    },
    { header: "Total", accessorFn: (r) => formatINR(r.total_amount) },
    {
      header: "Customise & Measurements",
      cell: ({ row }) => {
        const items = row.original.items || [];
        const allAddons = items.flatMap((it) => getSelectedAddonList(it.custom_options_json));
        const allMeasures = items.flatMap((it) => getMeasurementEntries(it.custom_options_json));
        if (allAddons.length === 0 && allMeasures.length === 0) {
          return <span className="text-xs text-[#6F545E]">Standard ({items.length} pcs)</span>;
        }
        return (
          <div className="space-y-1 text-[11px]">
            {allAddons.length > 0 && (
              <p className="font-semibold text-[#641B32]">
                {allAddons.map((a) => a.shortLabel || a.label).join(", ")}
              </p>
            )}
            {allMeasures.length > 0 && (
              <p className="text-[#3D1023]">
                {allMeasures.map((m) => `${m.label}: ${m.value}`).join(" · ")}
              </p>
            )}
          </div>
        );
      },
    },
    { header: "Placed", accessorFn: (r) => formatDateTime(r.placed_at) },
    {
      header: "Update Status",
      cell: ({ row }) => (
        <Select
          size="small"
          value={row.original.status}
          onChange={(e) => updateStatus(row.original.id, e.target.value)}
          className="text-xs"
        >
          {STATUS_OPTIONS.map((st) => (
            <MenuItem key={st} value={st} className="text-xs capitalize">
              {st.replace(/_/g, " ")}
            </MenuItem>
          ))}
        </Select>
      ),
    },
    {
      header: "Bill / View",
      cell: ({ row }) => (
        <div className="flex items-center gap-1.5">
          <Link
            to={`/admin/orders/${row.original.id}`}
            className="inline-flex items-center gap-1 rounded-lg border border-[#D9A0A9]/60 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#641B32] hover:bg-[#F5E7E8]"
          >
            <Eye className="h-3.5 w-3.5" /> Details
          </Link>
          <button
            type="button"
            onClick={() => downloadOrderInvoice(row.original)}
            title="Download Itemized Receipt / Bill"
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#641B32] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#3D1023]"
          >
            <Download className="h-3.5 w-3.5" /> Bill
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-2xl font-bold text-[#3D1023]">
        Order Management
      </h1>
      <DataTable
        data={orders}
        columns={columns}
        searchPlaceholder="Search order #, customer, payment..."
      />
    </div>
  );
}
