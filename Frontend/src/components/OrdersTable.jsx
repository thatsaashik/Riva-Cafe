import React from "react";
import { Printer, CheckCircle } from "lucide-react";
import { money } from "../utils/format";

export default function OrdersTable({ rows, currencySymbol = "₹", onPrint, onMarkPaid }) {
  if (!rows?.length) return <div className="empty">No orders found.</div>;

  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Bill #</th>
            <th>Date & Time</th>
            <th>Customer</th>
            <th>Items</th>
            <th>Payment</th>
            <th>Total</th>
            {(onPrint || onMarkPaid) && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((o) => (
            <tr key={o._id}>
              <td>
                <b>#{o.billNo}</b>
              </td>
              <td>{new Date(o.createdAt).toLocaleString()}</td>
              <td>
                {o.customerName}
                {o.customerPhone && <small className="cell-sub">{o.customerPhone}</small>}
              </td>
              <td className="items-cell">
                {o.items.map((i) => `${i.name} × ${i.quantity}`).join(", ")}
              </td>
              <td>
                <span className={`pill ${o.paymentStatus === "Paid" ? "paid" : "unpaid"}`}>
                  {o.paymentMethod} · {o.paymentStatus}
                </span>
              </td>
              <td>
                <b>{money(o.total, currencySymbol)}</b>
              </td>
              {(onPrint || onMarkPaid) && (
                <td>
                  <div className="row-actions">
                    {onPrint && (
                      <button
                        className="icon-btn"
                        title="Print Bill"
                        onClick={() => onPrint(o)}
                      >
                        <Printer size={16} />
                      </button>
                    )}
                    {onMarkPaid && o.paymentStatus === "Unpaid" && (
                      <button
                        className="icon-btn pay-btn"
                        title="Mark as Paid"
                        onClick={() => onMarkPaid(o._id)}
                      >
                        <CheckCircle size={16} />
                      </button>
                    )}
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
