import React, { useCallback, useEffect, useState } from "react";
import { Search, Download } from "lucide-react";
import api from "../api";
import { today, startOfMonth, startOfYear, money, exportOrdersCSV } from "../utils/format";
import OrdersTable from "../components/OrdersTable";
import { TableSkeleton } from "../components/Skeleton";
import Pagination from "../components/Pagination";

export default function OrdersHistory({
  settings,
  refreshKey,
  onPrint,
  onMarkPaid,
  onToast,
}) {
  const sym = settings?.currencySymbol || "₹";
  const [period, setPeriod] = useState("today");
  const [from, setFrom] = useState(today());
  const [to, setTo] = useState(today());
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(15);

  const [data, setData] = useState({
    items: [],
    total: 0,
    totalPages: 1,
    summary: { paidTotal: 0 },
  });
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedQuery(query);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [query]);

  const load = useCallback(
    async (f = from, t = to, q = debouncedQuery, ps = paymentStatus, p = page, l = limit) => {
      if (f && t && f > t) {
        onToast?.("'From' date cannot be after 'To' date", "error");
        return;
      }
      setLoading(true);
      try {
        const params = { from: f, to: t, page: p, limit: l };
        if (q.trim()) params.q = q.trim();
        if (ps) params.paymentStatus = ps;
        const res = await api.get("/orders", { params });
        setData({
          items: Array.isArray(res.data?.items) ? res.data.items : [],
          total: res.data?.total || 0,
          totalPages: res.data?.totalPages || 1,
          summary: res.data?.summary || { paidTotal: 0 },
        });
      } catch (err) {
        onToast?.(
          err.response?.data?.message || "Failed to load orders",
          "error"
        );
      } finally {
        setLoading(false);
      }
    },
    [from, to, debouncedQuery, paymentStatus, page, limit, onToast]
  );

  useEffect(() => {
    load(from, to, debouncedQuery, paymentStatus, page, limit);
  }, [load, refreshKey]);

  function selectPeriod(p) {
    setPeriod(p);
    const t = today();
    let f = t;
    if (p === "month") f = startOfMonth();
    if (p === "year") f = startOfYear();
    if (p === "custom") return;
    setFrom(f);
    setTo(t);
    setPage(1);
  }

  async function handlePay(id) {
    await onMarkPaid(id);
    load(from, to, debouncedQuery, paymentStatus, page, limit);
  }

  async function handleExportCSV() {
    setExporting(true);
    try {
      const params = { from, to };
      if (debouncedQuery.trim()) params.q = debouncedQuery.trim();
      if (paymentStatus) params.paymentStatus = paymentStatus;
      const res = await api.get("/orders", { params });
      const rows = Array.isArray(res.data) ? res.data : data.items;
      exportOrdersCSV(rows);
    } catch (err) {
      onToast?.(err.response?.data?.message || "Failed to export CSV", "error");
    } finally {
      setExporting(false);
    }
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
                setPage(1);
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
                setPage(1);
              }}
            />
          </label>
          <label>
            Status
            <select
              value={paymentStatus}
              onChange={(e) => {
                setPaymentStatus(e.target.value);
                setPage(1);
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
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  setDebouncedQuery(query);
                  setPage(1);
                }
              }}
            />
          </label>
          <button
            className="primary"
            disabled={loading}
            onClick={() => load(from, to, query, paymentStatus, 1, limit)}
          >
            <Search size={16} /> Search
          </button>
          <button
            className="outline"
            disabled={!data.total || exporting}
            onClick={handleExportCSV}
            title="Export matching orders to CSV"
          >
            <Download size={16} /> {exporting ? "Exporting..." : "CSV"}
          </button>
        </div>
      </div>

      <div className="panel">
        <div className="panel-head">
          <h3>Orders ({data.total})</h3>
          <span className="muted">
            Paid Total: <b>{money(data.summary?.paidTotal || 0, sym)}</b>
          </span>
        </div>

        {loading ? (
          <TableSkeleton rows={limit > 8 ? 8 : limit} cols={7} />
        ) : (
          <>
            <OrdersTable
              rows={data.items}
              currencySymbol={sym}
              onPrint={onPrint}
              onMarkPaid={handlePay}
            />
            <Pagination
              page={page}
              totalPages={data.totalPages}
              total={data.total}
              limit={limit}
              limitOptions={[10, 15, 25, 50]}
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
