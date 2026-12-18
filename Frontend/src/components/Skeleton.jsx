import React from "react";

export function Skeleton({
  width = "100%",
  height = 14,
  radius = 8,
  className = "",
  style = {},
}) {
  return (
    <span
      className={`skeleton-box ${className}`}
      style={{ width, height, borderRadius: radius, ...style }}
      aria-hidden="true"
    />
  );
}

export function StatsSkeleton({ count = 4 }) {
  return (
    <div className="stats" aria-busy="true" aria-label="Loading statistics">
      {Array.from({ length: count }).map((_, idx) => (
        <div className="stat-card skeleton-card" key={idx}>
          <Skeleton width="55%" height={12} radius={6} />
          <Skeleton
            width="70%"
            height={26}
            radius={8}
            style={{ marginTop: 12 }}
          />
        </div>
      ))}
    </div>
  );
}

export function MenuGridSkeleton({ count = 8, withPills = true }) {
  return (
    <div aria-busy="true" aria-label="Loading menu items">
      {withPills && (
        <div className="cat-pills">
          {Array.from({ length: 5 }).map((_, idx) => (
            <Skeleton
              key={idx}
              width={idx === 0 ? 58 : 96}
              height={34}
              radius={20}
            />
          ))}
        </div>
      )}
      <div className="product-grid">
        {Array.from({ length: count }).map((_, idx) => (
          <div className="menu-card skeleton-menu-card" key={idx}>
            <Skeleton width="100%" height={130} radius={0} />
            <div className="menu-card-body">
              <Skeleton width="45%" height={10} radius={5} />
              <Skeleton width="82%" height={15} radius={6} />
              <div className="menu-card-footer" style={{ marginTop: 8 }}>
                <Skeleton width={54} height={18} radius={6} />
                <Skeleton width={64} height={26} radius={16} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function TableSkeleton({ rows = 6, cols = 6 }) {
  const widths = ["78%", "56%", "42%", "64%", "50%", "60%", "48%"];
  return (
    <div className="table-wrap" aria-busy="true" aria-label="Loading table data">
      <table>
        <thead>
          <tr>
            {Array.from({ length: cols }).map((_, c) => (
              <th key={c}>
                <Skeleton width={68} height={10} radius={4} />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }).map((_, r) => (
            <tr key={r}>
              {Array.from({ length: cols }).map((_, c) => (
                <td key={c}>
                  <Skeleton
                    width={widths[(r + c) % widths.length]}
                    height={14}
                    radius={6}
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function BreakdownSkeleton({ rows = 3 }) {
  return (
    <div className="breakdown-list" aria-busy="true">
      {Array.from({ length: rows }).map((_, idx) => (
        <div className="breakdown-row" key={idx}>
          <div style={{ display: "grid", gap: 6, flex: 1 }}>
            <Skeleton width="42%" height={13} radius={6} />
            <Skeleton width="28%" height={10} radius={5} />
          </div>
          <Skeleton width={70} height={16} radius={6} />
        </div>
      ))}
    </div>
  );
}

export function FormSkeleton({ fields = 6 }) {
  return (
    <div className="form-grid" aria-busy="true" aria-label="Loading settings">
      {Array.from({ length: fields }).map((_, idx) => (
        <div key={idx} style={{ display: "grid", gap: 8 }}>
          <Skeleton width="40%" height={11} radius={5} />
          <Skeleton width="100%" height={38} radius={8} />
        </div>
      ))}
    </div>
  );
}
