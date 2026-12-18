import React, { useCallback, useEffect, useState } from "react";
import {
  Search,
  RotateCcw,
  Users,
  ArrowLeft,
  ArrowRight,
  Phone,
  Calendar,
} from "lucide-react";
import api from "../api";
import { money } from "../utils/format";
import OrdersTable from "../components/OrdersTable";
import { StatsSkeleton, TableSkeleton } from "../components/Skeleton";
import Pagination from "../components/Pagination";

export default function Customers({
  settings,
  refreshKey,
  resetViewKey,
  onPrint,
  onMarkPaid,
  onToast,
}) {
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
  const [limit, setLimit] = useState(12);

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
  const [loading, setLoading] = useState(true);

  // Selected customer detail page state
  const [selected, setSelected] = useState(null);
  const [custOrdersData, setCustOrdersData] = useState({
    items: [],
    total: 0,
    totalPages: 1,
    summary: null,
  });
  const [custOrderPage, setCustOrderPage] = useState(1);
  const [custOrderLimit, setCustOrderLimit] = useState(10);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [orderFrom, setOrderFrom] = useState("");
  const [orderTo, setOrderTo] = useState("");
  const [orderStatus, setOrderStatus] = useState("");

  useEffect(() => {
    if (resetViewKey) {
      setSelected(null);
    }
  }, [resetViewKey]);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const loadDirectory = useCallback(async () => {
    if (from && to && from > to) {
      onToast?.("'Visit From' date cannot be after 'Visit To' date", "error");
      return;
    }
    if (minSpent !== "" && Number(minSpent) < 0) {
      onToast?.("Min Spent cannot be negative", "error");
      return;
    }
    setLoading(true);
    try {
      const params = {
        page,
        limit,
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
  }, [page, limit, sortBy, status, debouncedSearch, from, to, minSpent, onToast]);

  useEffect(() => {
    loadDirectory();
  }, [loadDirectory, refreshKey]);

  const loadCustomerOrders = useCallback(
    async (
      cust,
      f = orderFrom,
      t = orderTo,
      ps = orderStatus,
      p = custOrderPage,
      l = custOrderLimit
    ) => {
      if (!cust) return;
      if (f && t && f > t) {
        onToast?.("'From' date cannot be after 'To' date", "error");
        return;
      }
      setLoadingOrders(true);
      try {
        const params = { page: p, limit: l };
        if (f) params.from = f;
        if (t) params.to = t;
        if (ps) params.paymentStatus = ps;
        const res = await api.get(`/customers/${cust._id}/orders`, { params });
        setCustOrdersData({
          items: Array.isArray(res.data?.items) ? res.data.items : [],
          total: res.data?.total || 0,
          totalPages: res.data?.totalPages || 1,
          summary: res.data?.summary || null,
        });
      } catch (err) {
        onToast?.(
          err.response?.data?.message || "Failed to load customer orders",
          "error"
        );
      } finally {
        setLoadingOrders(false);
      }
    },
    [orderFrom, orderTo, orderStatus, custOrderPage, custOrderLimit, onToast]
  );

  function openCustomerPage(c) {
    setSelected(c);
    setOrderFrom("");
    setOrderTo("");
    setOrderStatus("");
    setCustOrderPage(1);
    window.scrollTo({ top: 0, behavior: "smooth" });
    loadCustomerOrders(c, "", "", "", 1, custOrderLimit);
  }

  async function handlePay(id) {
    await onMarkPaid(id);
    await loadDirectory();
    if (selected) {
      await loadCustomerOrders(
        selected,
        orderFrom,
        orderTo,
        orderStatus,
        custOrderPage,
        custOrderLimit
      );
    }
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

  function resetOrderFilters() {
    setOrderFrom("");
    setOrderTo("");
    setOrderStatus("");
    setCustOrderPage(1);
    loadCustomerOrders(selected, "", "", "", 1, custOrderLimit);
  }

  // --- Dedicated Customer Detail Page ---
  if (selected) {
    const summary = custOrdersData.summary || {
      orders: selected.orders,
      spent: selected.spent,
      paidSpent: selected.paidSpent ?? selected.spent - (selected.unpaidAmount || 0),
      unpaidAmount: selected.unpaidAmount || 0,
    };

    return (
      <section className="animate-fade-up">
        <div className="panel customer-detail-head">
          <div className="customer-profile-meta">
            <div className="customer-avatar-lg">
              {selected.name?.[0]?.toUpperCase() || "C"}
            </div>
            <div>
              <h3>{selected.name}</h3>
              <div
                className="muted"
                style={{ display: "flex", gap: 14, flexWrap: "wrap", alignItems: "center" }}
              >
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                  <Phone size={13} /> {selected.phone}
                </span>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                  <Calendar size={13} /> Last visit:{" "}
                  {new Date(selected.lastVisit || selected.updatedAt).toLocaleDateString()}
                </span>
              </div>
            </div>
          </div>

          <button
            className="outline"
            onClick={() => setSelected(null)}
          >
            <ArrowLeft size={15} /> Back to Customer Directory
          </button>
        </div>

        <div className="stats" style={{ marginTop: 0 }}>
          <div className="stat-card highlight">
            <span>Total Orders</span>
            <strong>{summary.orders}</strong>
          </div>
          <div className="stat-card">
            <span>Total Spent</span>
            <strong>{money(summary.spent, sym)}</strong>
          </div>
          <div className="stat-card">
            <span>Paid Amount</span>
            <strong>{money(summary.paidSpent, sym)}</strong>
          </div>
          <div className="stat-card">
            <span>Pending Due (Unpaid)</span>
            <strong className={summary.unpaidAmount > 0 ? "text-warn" : ""}>
              {money(summary.unpaidAmount, sym)}
            </strong>
          </div>
        </div>

        <div className="panel">
          <div className="panel-head">
            <div>
              <h3>Customer Order History ({custOrdersData.total})</h3>
              <small className="muted">
                All bills linked to mobile number {selected.phone}
              </small>
            </div>
          </div>

          <div className="compact-filters" style={{ marginBottom: 14 }}>
            <label>
              From
              <input
                type="date"
                value={orderFrom}
                onChange={(e) => {
                  setOrderFrom(e.target.value);
                  setCustOrderPage(1);
                  loadCustomerOrders(
                    selected,
                    e.target.value,
                    orderTo,
                    orderStatus,
                    1,
                    custOrderLimit
                  );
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
                  setCustOrderPage(1);
                  loadCustomerOrders(
                    selected,
                    orderFrom,
                    e.target.value,
                    orderStatus,
                    1,
                    custOrderLimit
                  );
                }}
              />
            </label>
            <label>
              Payment Status
              <select
                value={orderStatus}
                onChange={(e) => {
                  setOrderStatus(e.target.value);
                  setCustOrderPage(1);
                  loadCustomerOrders(
                    selected,
                    orderFrom,
                    orderTo,
                    e.target.value,
                    1,
                    custOrderLimit
                  );
                }}
              >
                <option value="">All Statuses</option>
                <option value="Paid">Paid Only</option>
                <option value="Unpaid">Pending Due (Unpaid)</option>
              </select>
            </label>
            {(orderFrom || orderTo || orderStatus) && (
              <button className="outline" onClick={resetOrderFilters}>
                <RotateCcw size={15} /> Reset
              </button>
            )}
          </div>

          {loadingOrders ? (
            <TableSkeleton rows={5} cols={7} />
          ) : (
            <>
              <OrdersTable
                rows={custOrdersData.items}
                currencySymbol={sym}
                onPrint={onPrint}
                onMarkPaid={handlePay}
              />
              <Pagination
                page={custOrderPage}
                totalPages={custOrdersData.totalPages}
                total={custOrdersData.total}
                limit={custOrderLimit}
                limitOptions={[8, 10, 20, 50]}
                loading={loadingOrders}
                onPageChange={(nextPage) => {
                  setCustOrderPage(nextPage);
                  loadCustomerOrders(
                    selected,
                    orderFrom,
                    orderTo,
                    orderStatus,
                    nextPage,
                    custOrderLimit
                  );
                }}
                onLimitChange={(nextLimit) => {
                  setCustOrderLimit(nextLimit);
                  setCustOrderPage(1);
                  loadCustomerOrders(
                    selected,
                    orderFrom,
                    orderTo,
                    orderStatus,
                    1,
                    nextLimit
                  );
                }}
              />
            </>
          )}
        </div>
      </section>
    );
  }

  // --- Customer Directory List View ---
  return (
    <section className="animate-fade-up">
      {loading && !data.items.length ? (
        <StatsSkeleton count={4} />
      ) : (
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
            <span>Pending Due (Unpaid)</span>
            <strong className={data.summary.totalUnpaid > 0 ? "text-warn" : ""}>
              {money(data.summary.totalUnpaid, sym)}
            </strong>
          </div>
        </div>
      )}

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
            Has Pending Due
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
              <option value="unpaid_desc">Highest Pending Due</option>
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
              {loading
                ? "Loading directory..."
                : `Saved customers grouped by mobile number · Showing ${data.items.length} of ${data.total}`}
            </small>
          </div>
        </div>

        {loading ? (
          <TableSkeleton rows={limit > 8 ? 8 : limit} cols={8} />
        ) : (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Mobile</th>
                    <th>Orders</th>
                    <th>Total Spent</th>
                    <th>Paid</th>
                    <th>Pending Due</th>
                    <th>Last Visit</th>
                    <th>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((c) => {
                    const paidVal =
                      c.paidSpent ?? Math.max(0, (c.spent || 0) - (c.unpaidAmount || 0));
                    return (
                      <tr key={c._id}>
                        <td>
                          <b>{c.name}</b>
                        </td>
                        <td>{c.phone}</td>
                        <td>{c.orders}</td>
                        <td>
                          <b>{money(c.spent, sym)}</b>
                        </td>
                        <td>{money(paidVal, sym)}</td>
                        <td>
                          {c.unpaidAmount > 0 ? (
                            <span className="pill unpaid">
                              {money(c.unpaidAmount, sym)} Due
                            </span>
                          ) : (
                            <span className="pill settled">Settled</span>
                          )}
                        </td>
                        <td>
                          {new Date(c.lastVisit || c.updatedAt).toLocaleDateString()}
                        </td>
                        <td>
                          <button
                            className="outline view-orders-btn"
                            onClick={() => openCustomerPage(c)}
                          >
                            View Orders <ArrowRight size={13} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {!data.items.length && (
              <div className="empty">
                No matching customers found. Try adjusting your filters.
              </div>
            )}

            <Pagination
              page={page}
              totalPages={data.totalPages}
              total={data.total}
              limit={limit}
              limitOptions={[10, 12, 25, 50]}
              loading={loading}
              onPageChange={setPage}
              onLimitChange={(nextLimit) => {
                setLimit(nextLimit);
                setPage(1);
              }}
            />
          </>
        )}
      </div>
    </section>
  );
}
