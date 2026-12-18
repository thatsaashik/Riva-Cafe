import React from "react";
import { Printer } from "lucide-react";
import { money } from "../utils/format";

export default function ReceiptModal({ order, settings, onClose }) {
  const sym = settings?.currencySymbol || "₹";

  return (
    <div className="modal-backdrop">
      <div className="receipt-modal">
        <div className="modal-actions no-print">
          <button className="primary" onClick={() => window.print()}>
            <Printer size={16} /> Print Bill
          </button>
          <button className="ghost" onClick={onClose}>
            Close
          </button>
        </div>

        <div className="total-banner no-print">
          <span>Order #{order.billNo} Total</span>
          <strong>{money(order.total, sym)}</strong>
        </div>

        <div className="receipt" id="receipt">
          <h2>{settings?.cafeName || "Cafe POS"}</h2>
          {settings?.tagline && <p className="center-text">{settings.tagline}</p>}
          {settings?.address && <p className="center-text">{settings.address}</p>}
          {settings?.phone && <p className="center-text">Tel: {settings.phone}</p>}
          {settings?.gstNumber && <p className="center-text">GSTIN: {settings.gstNumber}</p>}
          <hr />
          <div className="receipt-meta">
            <span>Bill: #{order.billNo}</span>
            <span>{new Date(order.createdAt).toLocaleString()}</span>
          </div>
          <p>Customer: {order.customerName}</p>
          {order.customerPhone && <p>Mobile: {order.customerPhone}</p>}
          <hr />
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th>Qty</th>
                <th>Amount</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((i, n) => (
                <tr key={n}>
                  <td>
                    {i.name}
                    {i.variant && i.variant !== "Regular" ? ` (${i.variant})` : ""}
                  </td>
                  <td>{i.quantity}</td>
                  <td>{money(i.lineTotal, sym)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <hr />
          <div className="receipt-total">
            <span>Subtotal</span>
            <b>{money(order.subtotal, sym)}</b>
          </div>
          {order.discount > 0 && (
            <div className="receipt-total">
              <span>Discount</span>
              <b>-{money(order.discount, sym)}</b>
            </div>
          )}
          {order.taxRate > 0 && (
            <div className="receipt-total">
              <span>Tax ({order.taxRate}%)</span>
              <b>{money(order.taxAmount, sym)}</b>
            </div>
          )}
          <div className="receipt-total final">
            <span>GRAND TOTAL</span>
            <b>{money(order.total, sym)}</b>
          </div>
          <p>
            Payment: {order.paymentMethod} · {order.paymentStatus}
          </p>
          {order.notes && <p>Notes: {order.notes}</p>}
          <p className="center-text">
            {settings?.receiptFooter || "Thank you for visiting!"}
          </p>
        </div>
      </div>
    </div>
  );
}
