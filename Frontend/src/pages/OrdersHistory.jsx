import React, { useEffect, useState } from "react";
import { Search, Download } from "lucide-react";
import api from "../api";
import { today, startOfMonth, startOfYear, money, exportOrdersCSV } from "../utils/format";
import OrdersTable from "../components/OrdersTable";

export default function OrdersHistory({ settings, refreshKey, onPrint, onMarkPaid }) {
  const sym = settings?.currencySymbol || "₹";
  const [period, setPeriod] = useState("today");
  const [from, setFrom] = useState(today());
  const [to, setTo] = useState(today());
  const [query, setQuery] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(false);

  async function load(f = from, t = to, q = query, ps = paymentStatus) {
    setLoading(true);
    try {
      const params = { from: f, to: t };
      if (q.trim()) params.q = q.trim();
      if (ps) params.paymentStatus = ps;
      const { data } = await api.get("/orders", { params });
      setOrders(data);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load(from, to, query, paymentStatus);
  }, [refreshKey]);

  function selectPeriod(p) {
    setPeriod(p);
    const t = today();
    let f = t;
    if (p === "month") f = startOfMonth();
    if (p === "year") f = startOfYear();
    if (p === "custom") return;
    setFrom(f);
    setTo(t);
    load(f, t, query, paymentStatus);
  }

  async function handlePay(id) {
    await onMarkPaid(id);
    load(from, to, query, paymentStatus);
  }

  const paidTotal = orders
    .filter((o) => o.paymentStatus === "Paid")
    .reduce((s, o) => s + o.total, 0);

  return (
    <section>
      <div className="filter-bar panel">
        <div className="period-pills">
          <button
            className={`pill-btn ${period === "today" ? "active" : ""}`}
            onClick={() => selectPeriod("today")}
          >
            Today
          </button>
          <button
            className={`pill-btn ${period === "month" ? "active" : ""}`}
            onClick={() => selectPeriod("month")}
          >
            This Month
          </button>
          <button
            className={`pill-btn ${period === "year" ? "active" : ""}`}
            onClick={() => selectPeriod("year")}
          >
            This Year
          </button>
          <button
            className={`pill-btn ${period === "custom" ? "active" : ""}`}
            onClick={() => setPeriod("custom")}
          >
            Custom
          </button>
        </div>

        <div className="filter-controls">
          <label>
            From
            <input
              type="date"
              value={from}
              onChange={(e) => {
                setPeriod("custom");
                setFrom(e.target.value);
              }}
            />
          </label>
          <label>
            To
            <input
              type="date"
              value={to}
              onChange={(e) => {
                setPeriod("custom");
                setTo(e.target.value);
              }}
            />
          </label>
          <label>
            Status
            <select
              value={paymentStatus}
              onChange={(e) => {
                setPaymentStatus(e.target.value);
                load(from, to, query, e.target.value);
              }}
            >
              <option value="">All</option>
              <option value="Paid">Paid</option>
              <option value="Unpaid">Unpaid</option>
            </select>
          </label>
          <label>
            Search customer / phone / bill
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Name, phone or #bill"
              onKeyDown={(e) => e.key === "Enter" && load(from, to, query, paymentStatus)}
            />
          </label>
          <button
            className="primary"
            disabled={loading}
            onClick={() => load(from, to, query, paymentStatus)}
          >
            <Search size={16} /> Search
          </button>
          <button
            className="outline"
            disabled={!orders.length}
            onClick={() => exportOrdersCSV(orders)}
            title="Export to CSV"
          >
            <Download size={16} /> CSV
          </button>
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <h3>Orders ({orders.length})</h3>
          <span className="muted">
            Paid Total: <b>{money(paidTotal, sym)}</b>
          </span>
        </div>
        <OrdersTable rows={orders} currencySymbol={sym} onPrint={onPrint} onMarkPaid={handlePay} />
      </div>
    </section>
  );
}
