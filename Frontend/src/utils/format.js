export const money = (n, sym = "₹") => `${sym}${Number(n || 0).toFixed(2)}`;

export const today = () => new Date().toLocaleDateString("en-CA");

export const startOfMonth = () => {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), 1).toLocaleDateString("en-CA");
};

export const startOfYear = () => {
  const d = new Date();
  return new Date(d.getFullYear(), 0, 1).toLocaleDateString("en-CA");
};

export function exportOrdersCSV(orders) {
  const headers = [
    "Bill No",
    "Date",
    "Customer Name",
    "Phone",
    "Items",
    "Subtotal",
    "Discount",
    "Tax",
    "Total",
    "Payment Method",
    "Payment Status",
  ];
  const rows = orders.map((o) => [
    o.billNo,
    new Date(o.createdAt).toLocaleString(),
    `"${(o.customerName || "").replace(/"/g, '""')}"`,
    o.customerPhone || "",
    `"${o.items.map((i) => `${i.name}${i.variant && i.variant !== "Regular" ? ` (${i.variant})` : ""} x${i.quantity}`).join("; ").replace(/"/g, '""')}"`,
    o.subtotal,
    o.discount,
    o.taxAmount,
    o.total,
    o.paymentMethod,
    o.paymentStatus,
  ]);
  const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `cafe-orders-${today()}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
