import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

function getPageNumbers(page, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages = [1];
  const start = Math.max(2, page - 1);
  const end = Math.min(totalPages - 1, page + 1);

  if (start > 2) pages.push("...");
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < totalPages - 1) pages.push("...");
  pages.push(totalPages);
  return pages;
}

export default function Pagination({
  page,
  totalPages,
  total,
  limit,
  onPageChange,
  onLimitChange,
  limitOptions = [10, 12, 20, 50],
  loading = false,
}) {
  if (!total || total <= 0) return null;

  const startItem = (page - 1) * limit + 1;
  const endItem = Math.min(total, page * limit);
  const pageNumbers = getPageNumbers(page, totalPages);

  return (
    <div className="pagination-bar">
      <div className="pagination-meta">
        <span className="muted">
          Showing <b>{startItem}</b>–<b>{endItem}</b> of <b>{total}</b>
        </span>
        {onLimitChange && (
          <label className="pagination-size">
            <span className="muted">Per page</span>
            <select
              value={limit}
              disabled={loading}
              onChange={(e) => onLimitChange(Number(e.target.value))}
            >
              {limitOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      {totalPages > 1 && (
        <div className="pagination-controls">
          <button
            type="button"
            className="outline page-btn"
            disabled={loading || page <= 1}
            onClick={() => onPageChange(Math.max(1, page - 1))}
            aria-label="Previous page"
          >
            <ChevronLeft size={15} /> Prev
          </button>

          <div className="page-numbers">
            {pageNumbers.map((num, idx) =>
              num === "..." ? (
                <span key={`dots-${idx}`} className="page-dots">
                  …
                </span>
              ) : (
                <button
                  key={num}
                  type="button"
                  disabled={loading}
                  className={`page-num-btn ${num === page ? "active" : ""}`}
                  onClick={() => onPageChange(num)}
                >
                  {num}
                </button>
              )
            )}
          </div>

          <button
            type="button"
            className="outline page-btn"
            disabled={loading || page >= totalPages}
            onClick={() => onPageChange(Math.min(totalPages, page + 1))}
            aria-label="Next page"
          >
            Next <ChevronRight size={15} />
          </button>
        </div>
      )}
    </div>
  );
}
