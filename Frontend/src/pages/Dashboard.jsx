import React, { useCallback, useEffect, useState } from "react";
import api from "../api";
import { money, today, startOfMonth, startOfYear } from "../utils/format";
import OrdersTable from "../components/OrdersTable";
import {
  BreakdownSkeleton,
  StatsSkeleton,
  TableSkeleton,
} from "../components/Skeleton";

export default function Dashboard({
  settings,
  refreshKey,
  onViewAllOrders,
  onPrint,
  onMarkPaid,
  onToast,
}) {
  const sym = settings?.currencySymbol || "₹";
  const [period, setPeriod] = useState("today");
  const [from, setFrom] = useState(today());
  const [to, setTo] = useState(today());
  const [customerId, setCustomerId] = useState("");
  const [customers, setCustomers] = useState([]);
  const [dash, setDash] = useState({});
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api
      .get("/customers", { params: { limit: 100 } })
      .then((r) => {
        if (active) setCustomers(Array.isArray(r.data) ? r.data : []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [refreshKey]);

  const load = useCallback(
    async (f = from, t = to, cId = customerId) => {
      if (f && t && f > t) {
        onToast?.("'From' date cannot be after 'To' date", "error");
        return;
      }
      setLoading(true);
      try {
        const params = { from: f, to: t };
        if (cId) params.customerId = cId;
        const [d, o] = await Promise.all([
          api.get("/dashboard", { params }),
          api.get("/orders", { params: { ...params, page: 1, limit: 8 } }),
        ]);
        setDash(d.data || {});
        setRecentOrders(Array.isArray(o.data?.items) ? o.data.items : []);
      } catch (err) {
        onToast?.(
          err.response?.data?.message || "Failed to load dashboard data",
          "error"
        );
      } finally {
        setLoading(false);
      }
    },
    [from, to, customerId, onToast]
  );

  useEffect(() => {
    load(from, to, customerId);
  }, [refreshKey]);

  async function handlePay(id) {
    await onMarkPaid(id);
    await load(from, to, customerId);
  }

  function selectPeriod(p) {
    setPeriod(p);
    const t = today();
    let f = t;
    if (p === "month") f = startOfMonth();
    if (p === "year") f = startOfYear();
    if (p === "custom") return;
    setFrom(f);
    setTo(t);
    load(f, t, customerId);
  }

  function handleCustomerChange(e) {
    const val = e.target.value;
    setCustomerId(val);
    load(from, to, val);
  }

  return (
    <section className="animate-fade-up">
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
            Custom Range
          </button>
        </div>

        <div className="filter-controls">
          <label>
            Filter by Customer
            <select value={customerId} onChange={handleCustomerChange}>
              <option value="">All Customers</option>
              {customers.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name} ({c.phone})
                </option>
              ))}
            </select>
          </label>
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
          <button
            className="primary"
            disabled={loading}
            onClick={() => load(from, to, customerId)}
          >
            {loading ? "Loading..." : "Apply"}
          </button>
        </div>
      </div>

      {loading ? (
        <StatsSkeleton count={4} />
      ) : (
        <div className="stats">
          <div className="stat-card highlight">
            <span>Paid Revenue</span>
            <strong>{money(dash.revenue, sym)}</strong>
          </div>
          <div className="stat-card">
            <span>Paid Orders</span>
            <strong>{dash.orders || 0}</strong>
          </div>
          <div className="stat-card">
            <span>Average Order</span>
            <strong>{money(dash.average, sym)}</strong>
          </div>
          <div className="stat-card">
            <span>Unpaid / Tab ({dash.unpaidCount || 0})</span>
            <strong className={dash.unpaidTotal > 0 ? "text-warn" : ""}>
              {money(dash.unpaidTotal, sym)}
            </strong>
          </div>
        </div>
      )}

      <div className="dash-grid">
        <div className="panel">
          <div className="panel-head">
            <h3>Payment Breakdown</h3>
            <span className="muted">Paid orders</span>
          </div>
          {loading ? (
            <BreakdownSkeleton rows={3} />
          ) : dash.paymentBreakdown?.length ? (
            <div className="breakdown-list">
              {dash.paymentBreakdown.map((p) => (
                <div className="breakdown-row" key={p._id}>
                  <div>
                    <b>{p._id}</b>
                    <small className="muted">{p.count} orders</small>
                  </div>
                  <strong>{money(p.total, sym)}</strong>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty">No paid orders in this period.</div>
          )}
        </div>

        <div className="panel">
          <div className="panel-head">
            <h3>Top Selling Items</h3>
            <span className="muted">{dash.productsCount ?? 0} menu items total</span>
          </div>
          {loading ? (
            <TableSkeleton rows={5} cols={3} />
          ) : dash.topItems?.length ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Qty Sold</th>
                    <th>Sales</th>
                  </tr>
                </thead>
                <tbody>
                  {dash.topItems.map((x) => (
                    <tr key={x._id}>
                      <td>
                        <b>{x._id}</b>
                      </td>
                      <td>{x.quantity}</td>
                      <td>{money(x.revenue, sym)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty">No sales in this period yet.</div>
          )}
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <h3>Orders in Selected Period</h3>
          <button className="text-btn" onClick={onViewAllOrders}>
            View all orders →
          </button>
        </div>
        {loading ? (
          <TableSkeleton rows={5} cols={6} />
        ) : (
          <OrdersTable
            rows={recentOrders}
            currencySymbol={sym}
            onPrint={onPrint}
            onMarkPaid={handlePay}
          />
        )}
      </div>
    </section>
  );
}
