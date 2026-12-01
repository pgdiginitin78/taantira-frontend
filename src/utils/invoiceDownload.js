import { getMeasurementEntries, getSelectedAddonList } from "./addons";

const formatLongDate = (value) => {
  if (!value) return "—";
  return new Date(value).toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatInr = (amount) =>
  Number(amount || 0).toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const escapeHtml = (val) =>
  String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

export const buildOrderReceiptDocumentHtml = (order) => {
  if (!order) return "";
  const addr = order.shippingAddress || {};
  const customer = order.customer || {};
  const payments = Array.isArray(order.payments) ? order.payments : [];
  const utr = payments[0]?.customer_utr || "";

  let itemsBaseTotal = 0;
  let addonsGrandTotal = 0;

  const rows = (order.items || [])
    .map((item) => {
      const qty = Math.max(1, Number(item.quantity || 1));
      const unitPrice = Number(item.unit_price || 0);
      const custom = item.custom_options_json || {};
      const addons = getSelectedAddonList(custom);
      const measurements = getMeasurementEntries(custom);
      const addonPerPiece = addons.reduce((acc, a) => acc + Number(a.price || 0), 0);
      const baseUnit = Math.max(0, unitPrice - addonPerPiece);
      itemsBaseTotal += baseUnit * qty;
      addonsGrandTotal += addonPerPiece * qty;

      const addonLine =
        addons.length > 0
          ? `<br/><font size="2" color="#641B32"><b>Add-ons:</b> ${addons
              .map((a) => `${escapeHtml(a.label)} (+Rs ${formatInr(a.price)})`)
              .join(" &middot; ")}</font>`
          : "";
      const measureLine =
        measurements.length > 0
          ? `<br/><font size="2" color="#3D1023"><b>Measurements:</b> ${measurements
              .map((m) => `${escapeHtml(m.label)}: <b>${escapeHtml(m.value)}</b>`)
              .join(" &bull; ")}</font>`
          : "";
      const notesLine =
        custom.blouse_stitching_notes || custom.customisation_notes
          ? `<br/><font size="2" color="#5B2A3C"><b>Notes:</b> ${escapeHtml(
              [custom.blouse_stitching_notes, custom.customisation_notes].filter(Boolean).join(" | "),
            )}</font>`
          : "";

      return (
        `<tr valign="top">` +
        `<td><b>${escapeHtml(item.product_name)}</b><br/><font size="2" color="#6F545E">SKU: ${escapeHtml(item.sku || "—")} &middot; Shade: ${escapeHtml(item.color_name || "Signature Hue")} &middot; Size: ${escapeHtml(item.size || "Free Size")}</font>${addonLine}${measureLine}${notesLine}</td>` +
        `<td align="center">${qty}</td>` +
        `<td align="right">Rs ${formatInr(baseUnit)}${addonPerPiece > 0 ? `<br/><font size="2" color="#641B32">+ Rs ${formatInr(addonPerPiece)} add-ons</font>` : ""}</td>` +
        `<td align="right">Rs ${formatInr(item.tax_amount || 0)}</td>` +
        `<td align="right"><b>Rs ${formatInr(item.total_price || unitPrice * qty)}</b></td>` +
        `</tr>`
      );
    })
    .join("");

  const addressLines = [
    addr.address_line1,
    addr.address_line2,
    addr.landmark ? `Near ${addr.landmark}` : "",
    addr.taluka ? `Taluka ${addr.taluka}` : "",
    [addr.city, addr.district && addr.district !== addr.city ? addr.district : ""]
      .filter(Boolean)
      .join(", "),
    [addr.state, addr.pincode].filter(Boolean).join(" - "),
  ]
    .filter(Boolean)
    .map(escapeHtml)
    .join("<br/>");

  const subtotal = Number(order.subtotal ?? itemsBaseTotal + addonsGrandTotal);
  const discount = Number(order.discount_amount || 0);
  const tax = Number(order.tax_amount || 0);
  const shipping = Number(order.shipping_fee || 0);
  const grandTotal = Number(order.total_amount || 0);

  return [
    "<!doctype html>",
    "<html>",
    `<head><meta charset="utf-8"><title>Order Receipt ${escapeHtml(order.order_number)} - Taantira</title></head>`,
    '<body bgcolor="#FAF5F0" text="#3D1023">',
    '<table width="780" align="center" cellpadding="20" cellspacing="0" bgcolor="#FFFFFF" border="1" bordercolor="#E5D7CB">',
    '<tr bgcolor="#641B32"><td>',
    '<table width="100%" cellpadding="0" cellspacing="0"><tr>',
    '<td><font color="#FFF9F2" size="5" face="Georgia, serif"><b>TAANTIRA</b></font><br/><font color="#F3DCE1" size="2">Handloom Sarees &amp; Heritage Jewellery Atelier</font></td>',
    `<td align="right"><font color="#F7E8D0" size="2"><b>OFFICIAL ORDER RECEIPT &amp; TAX BILL</b></font><br/><font color="#FFFFFF" size="4"><b>${escapeHtml(order.order_number)}</b></font><br/><font color="#F3DCE1" size="2">Placed: ${escapeHtml(formatLongDate(order.placed_at))}</font></td>`,
    "</tr></table>",
    "</td></tr>",
    "<tr><td>",
    '<table width="100%" cellpadding="8" cellspacing="0"><tr>',
    `<td width="55%" valign="top"><font size="2" color="#8E6528"><b>BILLED &amp; SHIPPED TO</b></font><br/><b>${escapeHtml(addr.recipient_name || customer.full_name || "Patron")}</b><br/>${addressLines}<br/>Phone: ${escapeHtml(addr.phone || customer.phone || "—")}${addr.email || customer.email ? `<br/>Email: ${escapeHtml(addr.email || customer.email)}` : ""}</td>`,
    `<td width="45%" valign="top" bgcolor="#FCF7F1"><font size="2" color="#8E6528"><b>BILLING &amp; DISPATCH DETAILS</b></font><br/>Status: <b>${escapeHtml(String(order.status || "").replace(/_/g, " "))}</b><br/>Payment: <b>${escapeHtml(String(order.payment_method || "").toUpperCase())}</b> (${escapeHtml(String(order.payment_status || "").replace(/_/g, " "))})${utr ? `<br/>UTR Reference: <b>${escapeHtml(utr)}</b>` : ""}${order.coupon_code ? `<br/>Privilege Coupon: <b>${escapeHtml(order.coupon_code)}</b>` : ""}</td>`,
    "</tr></table><br/>",
    '<table width="100%" border="1" bordercolor="#EFE2E5" cellpadding="10" cellspacing="0">',
    '<thead><tr bgcolor="#F5E7E8"><th align="left">Item, Tailoring &amp; Measurements</th><th align="center">Qty</th><th align="right">Unit Rate</th><th align="right">GST</th><th align="right">Total</th></tr></thead>',
    `<tbody>${rows}</tbody>`,
    "</table><br/>",
    '<table width="100%" cellpadding="8" cellspacing="0"><tr>',
    `<td width="52%" valign="top"><font size="2" color="#6F545E"><b>Atelier Guarantee:</b> Complimentary Fall &amp; Edging included on eligible sarees. Tailored garments &amp; keepsake packaging are crafted to your captured measurements.${order.notes ? `<br/><br/><b>Order Note:</b> ${escapeHtml(order.notes)}` : ""}</font></td>`,
    '<td width="48%" valign="top" bgcolor="#FCF7F1">',
    '<table width="100%" cellpadding="4" cellspacing="0">',
    `<tr><td>Items Base Total</td><td align="right"><b>Rs ${formatInr(itemsBaseTotal)}</b></td></tr>`,
    addonsGrandTotal > 0
      ? `<tr><td><font color="#641B32">Tailoring &amp; Gifting Add-ons</font></td><td align="right"><font color="#641B32"><b>+ Rs ${formatInr(addonsGrandTotal)}</b></font></td></tr>`
      : "",
    `<tr><td>Subtotal</td><td align="right"><b>Rs ${formatInr(subtotal)}</b></td></tr>`,
    discount > 0
      ? `<tr><td><font color="#047857">Privilege Coupon${order.coupon_code ? ` (${escapeHtml(order.coupon_code)})` : ""}</font></td><td align="right"><font color="#047857"><b>- Rs ${formatInr(discount)}</b></font></td></tr>`
      : "",
    `<tr><td>Taxes (GST)</td><td align="right">Rs ${formatInr(tax)}</td></tr>`,
    `<tr><td>Shipping</td><td align="right">${shipping === 0 ? "Complimentary" : `Rs ${formatInr(shipping)}`}</td></tr>`,
    `<tr><td colspan="2"><hr/></td></tr>`,
    `<tr><td><font size="3" color="#641B32"><b>Grand Total</b></font></td><td align="right"><font size="4" color="#641B32"><b>Rs ${formatInr(grandTotal)}</b></font></td></tr>`,
    "</table></td></tr></table>",
    "</td></tr></table></body></html>",
  ]
    .filter(Boolean)
    .join("\n");
};

export const downloadOrderInvoice = (order) => {
  if (!order) return;
  const html = buildOrderReceiptDocumentHtml(order);
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `Taantira-Receipt-${order.order_number}.html`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

export const printOrderInvoice = (order) => {
  if (!order) return;
  const html = buildOrderReceiptDocumentHtml(order);
  const win = window.open("", "_blank", "width=900,height=780");
  if (!win) {
    downloadOrderInvoice(order);
    return;
  }
  win.document.open();
  win.document.write(html);
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 250);
};
