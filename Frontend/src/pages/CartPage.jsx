import React, { useEffect, useMemo, useState } from "react";
import {
  Plus,
  Minus,
  Trash2,
  ArrowLeft,
  ShoppingBag,
  Printer,
} from "lucide-react";
import api from "../api";
import { money } from "../utils/format";

export default function CartPage({
  cart,
  setCart,
  customers,
  settings,
  onOrderPlaced,
  onToast,
  onBackToMenu,
}) {
  const sym = settings?.currencySymbol || "₹";
  const paymentMethods = settings?.paymentMethods?.length
    ? settings.paymentMethods
    : ["Cash", "UPI", "Card", "Other"];

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [discount, setDiscount] = useState(0);
  const [taxRate, setTaxRate] = useState(settings?.defaultTaxRate || 0);
  const [paymentMethod, setPaymentMethod] = useState(paymentMethods[0]);
  const [paymentStatus, setPaymentStatus] = useState("Paid");
  const [notes, setNotes] = useState("");
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setTaxRate(settings?.defaultTaxRate ?? 0);
    if (
      settings?.paymentMethods?.length &&
      !settings.paymentMethods.includes(paymentMethod)
    ) {
      setPaymentMethod(settings.paymentMethods[0]);
    }
  }, [settings]);

  const matchedCustomers = useMemo(() => {
    const q = customerPhone.trim() || customerName.trim().toLowerCase();
    if (!q || q.length < 2) return [];
    return customers
      .filter(
        (c) =>
          c.phone.includes(q) ||
          c.name.toLowerCase().includes(q.toLowerCase())
      )
      .slice(0, 5);
  }, [customers, customerPhone, customerName]);

  const totalItems = cart.reduce((s, x) => s + x.quantity, 0);
  const subtotal = cart.reduce((s, x) => s + x.price * x.quantity, 0);
  const safeDiscount = Math.min(Math.max(0, Number(discount) || 0), subtotal);
  const taxAmount =
    ((subtotal - safeDiscount) * Math.max(0, Number(taxRate) || 0)) / 100;
  const total = Math.round((subtotal - safeDiscount + taxAmount) * 100) / 100;

  function changeQty(cartKey, delta) {
    setCart((old) =>
      old
        .map((x) =>
          x.cartKey === cartKey ? { ...x, quantity: x.quantity + delta } : x
        )
        .filter((x) => x.quantity > 0)
    );
  }

  function removeItem(cartKey) {
    setCart((old) => old.filter((x) => x.cartKey !== cartKey));
  }

  function selectCustomer(c) {
    setCustomerName(c.name);
    setCustomerPhone(c.phone);
    setErrors((e) => ({ ...e, customerPhone: "" }));
  }

  function validateOrder() {
    const nextErrors = {};
    if (!cart.length) {
      onToast("Your cart is empty. Add items from the menu first.", "error");
      return false;
    }
    const phone = customerPhone.trim();
    if (phone && !/^\d{10}$/.test(phone)) {
      nextErrors.customerPhone = "Mobile number must be exactly 10 digits";
    }
    if (Number(discount) < 0 || Number(discount) > subtotal) {
      nextErrors.discount = `Discount must be between 0 and ${money(subtotal, sym)}`;
    }
    if (Number(taxRate) < 0 || Number(taxRate) > 100) {
      nextErrors.taxRate = "Tax must be 0–100%";
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      onToast("Please fix the highlighted fields.", "error");
      return false;
    }
    return true;
  }

  async function placeOrder() {
    if (!validateOrder()) return;
    setSubmitting(true);
    try {
      const { data } = await api.post("/orders", {
        items: cart.map((x) => ({
          productId: x.productId,
          priceId: x.priceId,
          quantity: x.quantity,
        })),
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        discount: Number(discount) || 0,
        taxRate: Number(taxRate) || 0,
        paymentMethod,
        paymentStatus,
        notes: notes.trim(),
      });
      setCart([]);
      setCustomerName("");
      setCustomerPhone("");
      setDiscount(0);
      setTaxRate(settings?.defaultTaxRate ?? 0);
      setNotes("");
      setErrors({});
      onOrderPlaced(data);
    } catch (e) {
      onToast(e.response?.data?.message || "Could not place order", "error");
    } finally {
      setSubmitting(false);
    }
  }

  if (!cart.length) {
    return (
      <section className="panel empty-cart-page animate-fade-up">
        <div className="empty-cart-icon">
          <ShoppingBag size={34} />
        </div>
        <h3>Your Order Cart is Empty</h3>
        <p className="muted">
          Go to the Private Menu and tap items as the customer tells you their order.
        </p>
        <button className="primary" onClick={onBackToMenu} style={{ marginTop: 14 }}>
          <ArrowLeft size={16} /> Back to Cafe Menu
        </button>
      </section>
    );
  }

  return (
    <section className="cart-page-grid animate-fade-up">
      <div className="panel">
        <div className="panel-head">
          <div>
            <h3>Selected Order Items ({totalItems})</h3>
            <small className="muted">Review quantities or add more items</small>
          </div>
          <div style={{ display: "flex", gap: 10 }}>
            <button className="outline" onClick={onBackToMenu}>
              <ArrowLeft size={15} /> Add More Items
            </button>
            <button className="text-btn" onClick={() => setCart([])}>
              <Trash2 size={14} /> Clear Cart
            </button>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th>Unit Price</th>
                <th>Quantity</th>
                <th>Line Total</th>
                <th>Remove</th>
              </tr>
            </thead>
            <tbody>
              {cart.map((x) => (
                <tr key={x.cartKey} className="animate-slide-in">
                  <td>
                    <b>{x.name}</b>
                    {x.variant && x.variant !== "Regular" && (
                      <small className="cell-sub">{x.variant}</small>
                    )}
                  </td>
                  <td>{money(x.price, sym)}</td>
                  <td>
                    <div className="qty">
                      <button onClick={() => changeQty(x.cartKey, -1)}>
                        <Minus size={14} />
                      </button>
                      <b>{x.quantity}</b>
                      <button onClick={() => changeQty(x.cartKey, 1)}>
                        <Plus size={14} />
                      </button>
                    </div>
                  </td>
                  <td>
                    <b>{money(x.price * x.quantity, sym)}</b>
                  </td>
                  <td>
                    <button
                      className="icon-btn danger"
                      onClick={() => removeItem(x.cartKey)}
                      title="Remove item"
                    >
                      <Trash2 size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="panel cart-panel">
        <h3>Customer & Billing Details</h3>

        <div className="form-grid" style={{ marginTop: 10 }}>
          <label>
            Customer Name
            <input
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Customer name"
            />
          </label>
          <label className={errors.customerPhone ? "has-error" : ""}>
            Mobile Number
            <input
              value={customerPhone}
              onChange={(e) => {
                const digitsOnly = e.target.value.replace(/\D/g, "").slice(0, 10);
                setCustomerPhone(digitsOnly);
                if (errors.customerPhone)
                  setErrors({ ...errors, customerPhone: "" });
              }}
              placeholder="10-digit mobile"
              inputMode="numeric"
              maxLength={10}
            />
            {errors.customerPhone && (
              <small className="field-error">{errors.customerPhone}</small>
            )}
          </label>
        </div>

        {matchedCustomers.length > 0 && (
          <div className="customer-suggestions">
            <small className="muted">Returning customers:</small>
            <div className="suggestion-chips">
              {matchedCustomers.map((c) => (
                <button
                  type="button"
                  key={c._id}
                  className="chip"
                  onClick={() => selectCustomer(c)}
                >
                  {c.name} · {c.phone}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="form-grid">
          <label className={errors.discount ? "has-error" : ""}>
            Discount ({sym})
            <input
              type="number"
              min="0"
              value={discount}
              onChange={(e) => {
                setDiscount(e.target.value);
                if (errors.discount) setErrors({ ...errors, discount: "" });
              }}
            />
            {errors.discount && (
              <small className="field-error">{errors.discount}</small>
            )}
          </label>
          <label className={errors.taxRate ? "has-error" : ""}>
            Tax / GST (%)
            <input
              type="number"
              min="0"
              value={taxRate}
              onChange={(e) => {
                setTaxRate(e.target.value);
                if (errors.taxRate) setErrors({ ...errors, taxRate: "" });
              }}
            />
            {errors.taxRate && (
              <small className="field-error">{errors.taxRate}</small>
            )}
          </label>
        </div>

        <div style={{ marginBottom: 12 }}>
          <label style={{ marginBottom: 6 }}>Payment Method</label>
          <div className="cat-pills" style={{ margin: 0 }}>
            {paymentMethods.map((m) => (
              <button
                type="button"
                key={m}
                className={`pill-btn ${paymentMethod === m ? "active" : ""}`}
                onClick={() => setPaymentMethod(m)}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="form-grid" style={{ marginTop: 8 }}>
          <label>
            Payment Status
            <select
              value={paymentStatus}
              onChange={(e) => setPaymentStatus(e.target.value)}
            >
              <option>Paid</option>
              <option>Unpaid</option>
            </select>
          </label>
          <label>
            Notes
            <input
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Less sugar, parcel..."
            />
          </label>
        </div>

        <div className="totals">
          <div>
            <span>Subtotal ({totalItems} items)</span>
            <b>{money(subtotal, sym)}</b>
          </div>
          {safeDiscount > 0 && (
            <div>
              <span>Discount</span>
              <b>- {money(safeDiscount, sym)}</b>
            </div>
          )}
          {taxAmount > 0 && (
            <div>
              <span>Tax ({taxRate}%)</span>
              <b>{money(taxAmount, sym)}</b>
            </div>
          )}
          <div className="grand">
            <span>Total Payable</span>
            <b>{money(total, sym)}</b>
          </div>
        </div>

        <button
          className="primary full"
          disabled={submitting}
          onClick={placeOrder}
        >
          <Printer size={16} />
          {submitting
            ? "Placing Order..."
            : `Place Order & Print Bill · ${money(total, sym)}`}
        </button>
      </div>
    </section>
  );
}
