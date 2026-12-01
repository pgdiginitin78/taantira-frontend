import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download } from 'lucide-react';
import api from '../../services/api';
import { formatINR, formatDateTime } from '../../utils/formatters';
import { getMeasurementEntries, getSelectedAddonList } from '../../utils/addons';
import { downloadOrderInvoice } from '../../utils/invoiceDownload';

export default function AccountOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/orders')
      .then((res) => setOrders(res.data?.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="rounded-2xl bg-white p-6 text-sm text-[#641B32]">Loading orders...</div>;

  return (
    <div className="space-y-4">
      <h1 className="font-serif text-2xl font-bold text-[#3D1023]">Purchase History</h1>
      {orders.length === 0 ? (
        <div className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-8 text-center text-sm">
          You have not placed any orders yet.
        </div>
      ) : (
        orders.map((order) => (
          <div key={order.id} className="rounded-2xl border border-[#D9A0A9]/40 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F5E7E8] pb-3">
              <div>
                <Link to={`/account/orders/${order.id}`} className="text-base font-bold text-[#641B32] hover:underline">
                  {order.order_number}
                </Link>
                <p className="text-xs text-[#641B32]/75">Placed {formatDateTime(order.placed_at)}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-full bg-[#F5E7E8] px-3 py-1 font-semibold capitalize text-[#641B32]">
                  {order.status.replace(/_/g, ' ')}
                </span>
                <span className="rounded-full border border-[#C39A52] px-3 py-1 font-medium capitalize text-[#3D1023]">
                  {order.payment_method.replace(/_/g, ' ')}: {order.payment_status.replace(/_/g, ' ')}
                </span>
                <span className="text-base font-bold text-[#3D1023]">{formatINR(order.total_amount)}</span>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap gap-4">
                {(order.items || []).map((item) => {
                  const addons = getSelectedAddonList(item.custom_options_json);
                  const measures = getMeasurementEntries(item.custom_options_json);
                  return (
                    <div key={item.id} className="flex items-start gap-2.5 text-xs">
                      <img
                        src={item.image_url || '/assets/products/saree-burgundy.jpg'}
                        alt={item.product_name}
                        className="h-16 w-12 rounded object-cover object-top"
                      />
                      <div>
                        <p className="font-semibold text-[#3D1023]">{item.product_name}</p>
                        <p className="text-[#641B32]/70">
                          {item.color_name ? `${item.color_name} · ` : ''}
                          {item.size} &times; {item.quantity}
                        </p>
                        {addons.length > 0 && (
                          <div className="mt-1 flex flex-wrap gap-1">
                            {addons.map((a) => (
                              <span
                                key={a.key}
                                className="rounded-full bg-[#FDF7F2] px-2 py-0.5 text-[10px] font-semibold text-[#641B32]"
                              >
                                + {a.shortLabel || a.label} ({formatINR(a.price)})
                              </span>
                            ))}
                          </div>
                        )}
                        {measures.length > 0 && (
                          <p className="mt-1 text-[10px] font-medium text-[#5B2A3C]">
                            Measurements: {measures.map((m) => `${m.label}: ${m.value}`).join(' · ')}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => downloadOrderInvoice(order)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[#C39A52] bg-[#FFF9F2] px-4 py-2 text-xs font-semibold text-[#641B32] hover:bg-[#F5E7E8]"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download Bill
                </button>
                <Link
                  to={`/account/orders/${order.id}`}
                  className="rounded-full bg-[#641B32] px-4 py-2 text-xs font-semibold text-[#FFF9F2] hover:bg-[#3D1023]"
                >
                  Track &amp; Manage Order
                </Link>
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
