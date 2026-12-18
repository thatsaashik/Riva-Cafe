import React, { useEffect, useState } from "react";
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
  const [matchedCustomers, setMatchedCustomers] = useState([]);
  const [searchingCust, setSearchingCust] = useState(false);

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

  useEffect(() => {
    const q = customerPhone.trim() || customerName.trim();
    if (q.length < 2) {
      setMatchedCustomers([]);
      return;
    }
    let active = true;
    const timer = setTimeout(async () => {
      setSearchingCust(true);
      try {
        const { data } = await api.get("/customers", {
          params: { q, limit: 5 },
        });
        if (active) setMatchedCustomers(Array.isArray(data) ? data : []);
      } catch {
        if (active) setMatchedCustomers([]);
      } finally {
        if (active) setSearchingCust(false);
      }
    }, 280);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [customerPhone, customerName]);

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
    setMatchedCustomers([]);
    setErrors((e) => ({ ...e, customerPhone: "", customerName: "" }));
  }

  function validateOrder() {
    const nextErrors = {};
    if (!cart.length) {
      onToast("Your cart is empty. Add items from the menu first.", "error");
      return false;
    }
    const name = customerName.trim();
    const phone = customerPhone.trim();
    if (name.length > 80) {
      nextErrors.customerName = "Customer name must be 80 characters or fewer";
    }
    if (phone && !/^\d{10}$/.test(phone)) {
      nextErrors.customerPhone = "Mobile number must be exactly 10 digits";
    }
    const numDiscount = Number(discount);
    if (!Number.isFinite(numDiscount) || numDiscount < 0 || numDiscount > subtotal) {
      nextErrors.discount = `Discount must be between 0 and ${money(subtotal, sym)}`;
    }
    const numTax = Number(taxRate);
    if (!Number.isFinite(numTax) || numTax < 0 || numTax > 100) {
      nextErrors.taxRate = "Tax must be 0–100%";
    }
    if (notes.trim().length > 500) {
      nextErrors.notes = "Notes must be 500 characters or fewer";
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
      setMatchedCustomers([]);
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
          Pick items from the Cafe Menu to build a customer bill.
        </p>
        <button className="primary" style={{ marginTop: 14 }} onClick={onBackToMenu}>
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
            <h3>Selected Items ({totalItems})</h3>
            <small className="muted">Adjust quantities or remove items</small>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="outline" onClick={onBackToMenu}>
              <Plus size={15} /> Add More
            </button>
            <button className="text-btn" onClick={() => setCart([])}>
              Clear All
            </button>
          </div>
        </div>

        <div className="cart-items" style={{ maxHeight: "none" }}>
          {cart.map((item) => (
            <div className="cart-row" key={item.cartKey}>
              <div>
                <b>{item.name}</b>
                <small>
                  {item.variant} · {money(item.price, sym)} each
                </small>
              </div>
              <div className="qty">
                <button
                  type="button"
                  onClick={() => changeQty(item.cartKey, -1)}
                  aria-label="Decrease"
                >
                  <Minus size={13} />
                </button>
                <span>{item.quantity}</span>
                <button
                  type="button"
                  onClick={() => changeQty(item.cartKey, 1)}
                  aria-label="Increase"
                >
                  <Plus size={13} />
                </button>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <strong>{money(item.price * item.quantity, sym)}</strong>
                <button
                  type="button"
                  className="icon-btn danger"
                  onClick={() => removeItem(item.cartKey)}
                  title="Remove item"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <h3>Customer & Billing Details</h3>
        </div>

        <div className="cart-form">
          <div className="two-col">
            <label>
              Customer Mobile
              <input
                type="tel"
                maxLength={10}
                className={errors.customerPhone ? "input-invalid" : ""}
                value={customerPhone}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, "").slice(0, 10);
                  setCustomerPhone(val);
                  if (errors.customerPhone)
                    setErrors((p) => ({ ...p, customerPhone: "" }));
                }}
                placeholder="10-digit mobile"
              />
              {errors.customerPhone && (
                <span className="field-error">{errors.customerPhone}</span>
              )}
            </label>
            <label>
              Customer Name
              <input
                maxLength={80}
                className={errors.customerName ? "input-invalid" : ""}
                value={customerName}
                onChange={(e) => {
                  setCustomerName(e.target.value);
                  if (errors.customerName)
                    setErrors((p) => ({ ...p, customerName: "" }));
                }}
                placeholder="Walk-in customer"
              />
              {errors.customerName && (
                <span className="field-error">{errors.customerName}</span>
              )}
            </label>
          </div>

          {(searchingCust || matchedCustomers.length > 0) && (
            <div className="customer-suggestions">
              <small className="muted">
                {searchingCust ? "Searching saved customers..." : "Existing customers:"}
              </small>
              <div className="chip-row">
                {matchedCustomers.map((c) => (
                  <button
                    key={c._id}
                    type="button"
                    className="chip"
                    onClick={() => selectCustomer(c)}
                  >
                    {c.name} · {c.phone}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="two-col">
            <label>
              Discount ({sym})
              <input
                type="number"
                min="0"
                step="1"
                className={errors.discount ? "input-invalid" : ""}
                value={discount}
                onChange={(e) => {
                  setDiscount(e.target.value);
                  setErrors((er) => ({ ...er, discount: "" }));
                }}
              />
              {errors.discount && (
                <span className="field-error">{errors.discount}</span>
              )}
            </label>
            <label>
              Tax / GST (%)
              <input
                type="number"
                min="0"
                max="100"
                step="0.5"
                className={errors.taxRate ? "input-invalid" : ""}
                value={taxRate}
                onChange={(e) => {
                  setTaxRate(e.target.value);
                  setErrors((er) => ({ ...er, taxRate: "" }));
                }}
              />
              {errors.taxRate && (
                <span className="field-error">{errors.taxRate}</span>
              )}
            </label>
          </div>

          <div className="two-col">
            <label>
              Payment Method
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
              >
                {paymentMethods.map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </label>
            <label>
              Payment Status
              <select
                value={paymentStatus}
                onChange={(e) => setPaymentStatus(e.target.value)}
              >
                <option value="Paid">Paid</option>
                <option value="Unpaid">Unpaid / Pay Later</option>
              </select>
            </label>
          </div>

          <label>
            Order Notes
            <input
              maxLength={500}
              className={errors.notes ? "input-invalid" : ""}
              value={notes}
              onChange={(e) => {
                setNotes(e.target.value);
                if (errors.notes) setErrors((p) => ({ ...p, notes: "" }));
              }}
              placeholder="Less sugar, parcel, table #..."
            />
            {errors.notes && <span className="field-error">{errors.notes}</span>}
          </label>
        </div>

        <div className="totals">
          <div>
            <span>Subtotal</span>
            <b>{money(subtotal, sym)}</b>
          </div>
          {safeDiscount > 0 && (
            <div>
              <span>Discount</span>
              <b>- {money(safeDiscount, sym)}</b>
            </div>
          )}
          {Number(taxRate) > 0 && (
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
          disabled={!cart.length || submitting}
          onClick={placeOrder}
        >
          <Printer size={16} />
          {submitting
            ? "Placing Order..."
            : `Place Order & Print Bill (${money(total, sym)})`}
        </button>
      </div>
    </section>
  );
}
