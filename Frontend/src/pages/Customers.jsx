import React, { useCallback, useEffect, useState } from "react";
import {
  Search,
  X,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Users,
} from "lucide-react";
import api from "../api";
import { money } from "../utils/format";
import OrdersTable from "../components/OrdersTable";

export default function Customers({ settings, onPrint, onMarkPaid, onToast }) {
  const sym = settings?.currencySymbol || "₹";

  // Directory filters & pagination state
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [minSpent, setMinSpent] = useState("");
  const [sortBy, setSortBy] = useState("recent");
  const [page, setPage] = useState(1);

  const [data, setData] = useState({
    items: [],
    total: 0,
    totalPages: 1,
    summary: {
      totalCustomers: 0,
      totalRevenue: 0,
      totalUnpaid: 0,
      repeatCount: 0,
    },
  });
  const [loading, setLoading] = useState(false);

  // Selected customer order history state
  const [selected, setSelected] = useState(null);
  const [custOrders, setCustOrders] = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [orderFrom, setOrderFrom] = useState("");
  const [orderTo, setOrderTo] = useState("");
  const [orderStatus, setOrderStatus] = useState("");

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const loadDirectory = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        page,
        limit: 12,
        sortBy,
        status,
      };
      if (debouncedSearch.trim()) params.q = debouncedSearch.trim();
      if (from) params.from = from;
      if (to) params.to = to;
      if (minSpent !== "" && Number(minSpent) >= 0) params.minSpent = minSpent;

      const res = await api.get("/customers/directory", { params });
      setData(res.data);
    } catch (err) {
      onToast?.(
        err.response?.data?.message || "Failed to load customer directory",
        "error"
      );
    } finally {
      setLoading(false);
    }
  }, [page, sortBy, status, debouncedSearch, from, to, minSpent, onToast]);

  useEffect(() => {
    loadDirectory();
  }, [loadDirectory]);

  const loadCustomerOrders = useCallback(
    async (cust, f = orderFrom, t = orderTo, ps = orderStatus) => {
      if (!cust) return;
      setLoadingOrders(true);
      try {
        const params = {};
        if (f) params.from = f;
        if (t) params.to = t;
        if (ps) params.paymentStatus = ps;
        const res = await api.get(`/customers/${cust._id}/orders`, { params });
        setCustOrders(res.data);
      } finally {
        setLoadingOrders(false);
      }
    },
    [orderFrom, orderTo, orderStatus]
  );

  function viewCustomerOrders(c) {
    setSelected(c);
    setOrderFrom("");
    setOrderTo("");
    setOrderStatus("");
    loadCustomerOrders(c, "", "", "");
  }

  async function handlePay(id) {
    await onMarkPaid(id);
    await loadDirectory();
    if (selected) loadCustomerOrders(selected);
  }

  function resetFilters() {
    setSearch("");
    setDebouncedSearch("");
    setStatus("all");
    setFrom("");
    setTo("");
    setMinSpent("");
    setSortBy("recent");
    setPage(1);
  }

  return (
    <section className="animate-fade-up">
      <div className="stats" style={{ marginTop: 0 }}>
        <div className="stat-card highlight">
          <span>Matching Customers</span>
          <strong>{data.summary.totalCustomers}</strong>
        </div>
        <div className="stat-card">
          <span>Repeat Customers (2+)</span>
          <strong>{data.summary.repeatCount}</strong>
        </div>
        <div className="stat-card">
          <span>Customer Revenue</span>
          <strong>{money(data.summary.totalRevenue, sym)}</strong>
        </div>
        <div className="stat-card">
          <span>Pending Unpaid Tab</span>
          <strong className={data.summary.totalUnpaid > 0 ? "text-warn" : ""}>
            {money(data.summary.totalUnpaid, sym)}
          </strong>
        </div>
      </div>

      <div className="filter-bar panel">
        <div className="period-pills">
          <button
            className={`pill-btn ${status === "all" ? "active" : ""}`}
            onClick={() => {
              setStatus("all");
              setPage(1);
            }}
          >
            All Customers
          </button>
          <button
            className={`pill-btn ${status === "repeat" ? "active" : ""}`}
            onClick={() => {
              setStatus("repeat");
              setPage(1);
            }}
          >
            Repeat (2+ Orders)
          </button>
          <button
            className={`pill-btn ${status === "unpaid" ? "active" : ""}`}
            onClick={() => {
              setStatus("unpaid");
              setPage(1);
            }}
          >
            Has Unpaid Tab
          </button>
          <button
            className={`pill-btn ${status === "paid" ? "active" : ""}`}
            onClick={() => {
              setStatus("paid");
              setPage(1);
            }}
          >
            Fully Paid
          </button>
        </div>

        <div className="filter-controls">
          <label style={{ minWidth: 210 }}>
            Search Name / Mobile
            <div className="search-input-wrap" style={{ marginTop: 6 }}>
              <Search size={15} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Name or mobile..."
              />
            </div>
          </label>
          <label>
            Visit From
            <input
              type="date"
              value={from}
              onChange={(e) => {
                setFrom(e.target.value);
                setPage(1);
              }}
            />
          </label>
          <label>
            Visit To
            <input
              type="date"
              value={to}
              onChange={(e) => {
                setTo(e.target.value);
                setPage(1);
              }}
            />
          </label>
          <label style={{ maxWidth: 130 }}>
            Min Spent ({sym})
            <input
              type="number"
              min="0"
              value={minSpent}
              onChange={(e) => {
                setMinSpent(e.target.value);
                setPage(1);
              }}
              placeholder="0"
            />
          </label>
          <label>
            Sort By
            <select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value);
                setPage(1);
              }}
            >
              <option value="recent">Most Recent Visit</option>
              <option value="spent_desc">Highest Spent</option>
              <option value="orders_desc">Most Orders</option>
              <option value="unpaid_desc">Highest Unpaid</option>
              <option value="name_asc">Name (A–Z)</option>
            </select>
          </label>
          <button className="outline" onClick={resetFilters} title="Reset filters">
            <RotateCcw size={15} /> Reset
          </button>
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <div>
            <h3>
              <Users size={17} style={{ verticalAlign: "-3px", marginRight: 6 }} />
              Customer Directory
            </h3>
            <small className="muted">
              Showing {data.items.length} of {data.total} customers
            </small>
          </div>
          {loading && <span className="muted">Loading...</span>}
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Mobile</th>
                <th>Total Orders</th>
                <th>Total Spent</th>
                <th>Unpaid</th>
                <th>Last Visit</th>
                <th>History</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((c) => (
                <tr key={c._id}>
                  <td>
                    <b>{c.name}</b>
                  </td>
                  <td>{c.phone}</td>
                  <td>{c.orders}</td>
                  <td>
                    <b>{money(c.spent, sym)}</b>
                  </td>
                  <td>
                    {c.unpaidAmount > 0 ? (
                      <span className="pill unpaid">
                        {money(c.unpaidAmount, sym)}
                      </span>
                    ) : (
                      <span className="muted">{money(0, sym)}</span>
                    )}
                  </td>
                  <td>{new Date(c.lastVisit || c.updatedAt).toLocaleDateString()}</td>
                  <td>
                    <button
                      className="text-btn"
                      onClick={() => viewCustomerOrders(c)}
                    >
                      View Orders
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {!loading && !data.items.length && (
          <div className="empty">
            No matching customers found. Try adjusting your filters.
          </div>
        )}

        {data.totalPages > 1 && (
          <div className="pagination-bar">
            <button
              className="outline"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft size={16} /> Previous
            </button>
            <span className="muted">
              Page <b>{page}</b> of <b>{data.totalPages}</b>
            </span>
            <button
              className="outline"
              disabled={page >= data.totalPages}
              onClick={() => setPage((p) => Math.min(data.totalPages, p + 1))}
            >
              Next <ChevronRight size={16} />
            </button>
          </div>
        )}
      </div>

      {selected && (
        <div className="panel animate-fade-up">
          <div className="panel-head">
            <div>
              <h3>
                Orders for {selected.name} ({selected.phone})
              </h3>
              <small className="muted">
                {selected.orders} orders · Total Spent:{" "}
                {money(selected.spent, sym)}
              </small>
            </div>
            <button className="icon-btn" onClick={() => setSelected(null)}>
              <X size={16} />
            </button>
          </div>

          <div className="filter-controls" style={{ marginTop: 12 }}>
            <label>
              From
              <input
                type="date"
                value={orderFrom}
                onChange={(e) => {
                  setOrderFrom(e.target.value);
                  loadCustomerOrders(selected, e.target.value, orderTo, orderStatus);
                }}
              />
            </label>
            <label>
              To
              <input
                type="date"
                value={orderTo}
                onChange={(e) => {
                  setOrderTo(e.target.value);
                  loadCustomerOrders(selected, orderFrom, e.target.value, orderStatus);
                }}
              />
            </label>
            <label>
              Payment Status
              <select
                value={orderStatus}
                onChange={(e) => {
                  setOrderStatus(e.target.value);
                  loadCustomerOrders(selected, orderFrom, orderTo, e.target.value);
                }}
              >
                <option value="">All</option>
                <option value="Paid">Paid</option>
                <option value="Unpaid">Unpaid</option>
              </select>
            </label>
          </div>

          {loadingOrders ? (
            <div className="empty">Loading customer orders...</div>
          ) : (
            <OrdersTable
              rows={custOrders}
              currencySymbol={sym}
              onPrint={onPrint}
              onMarkPaid={handlePay}
            />
          )}
        </div>
      )}
    </section>
  );
}
