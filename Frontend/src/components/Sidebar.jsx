import React, { useState } from "react";
import RivaLogo from "./RivaLogo";
import {
  LayoutDashboard,
  ShoppingCart,
  ShieldCheck,
  Users,
  Receipt,
  LogOut,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  FolderTree,
  Tag,
  Settings,
  Lock,
  Coffee,
} from "lucide-react";

function Nav({ active, onClick, icon, badge, collapsed, sub, children }) {
  return (
    <button
      className={`nav-item ${active ? "active" : ""} ${sub ? "sub-item" : ""}`}
      onClick={onClick}
      title={collapsed ? String(children) : undefined}
    >
      <span className="nav-icon">{icon}</span>
      {!collapsed && <span className="nav-label">{children}</span>}
      {!collapsed && badge !== undefined && badge > 0 && (
        <span className="nav-badge">{badge}</span>
      )}
    </button>
  );
}

export default function Sidebar({
  tab,
  setTab,
  user,
  cafeName,
  categoriesCount,
  productsCount,
  pricesCount,
  customersCount,
  collapsed,
  onToggleCollapse,
  onLogout,
}) {
  const isAdminTab = tab.startsWith("admin_");
  const [adminOpen, setAdminOpen] = useState(isAdminTab);

  return (
    <aside className={`sidebar ${collapsed ? "is-collapsed" : ""}`}>
      <div className="sidebar-top">
        <div className="logo">
          <RivaLogo size={38} />
          {!collapsed && (
            <div className="logo-text">
              <b>{cafeName || "Cafe POS"}</b>
              <small>Owner Counter</small>
            </div>
          )}
        </div>
        <button
          type="button"
          className="collapse-btn"
          onClick={onToggleCollapse}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>

      <div className="nav-section">
        {!collapsed && <span className="nav-group-title">Counter</span>}
        <nav>
          <Nav
            active={tab === "neworder"}
            onClick={() => setTab("neworder")}
            icon={<ShoppingCart size={18} />}
            collapsed={collapsed}
          >
            New Order
          </Nav>
          <Nav
            active={tab === "orders"}
            onClick={() => setTab("orders")}
            icon={<Receipt size={18} />}
            collapsed={collapsed}
          >
            Orders & Bills
          </Nav>
        </nav>
      </div>

      <div className="nav-section">
        {!collapsed && <span className="nav-group-title">Analytics & CRM</span>}
        <nav>
          <Nav
            active={tab === "dashboard"}
            onClick={() => setTab("dashboard")}
            icon={<LayoutDashboard size={18} />}
            collapsed={collapsed}
          >
            Dashboard
          </Nav>
          <Nav
            active={tab === "customers"}
            onClick={() => setTab("customers")}
            icon={<Users size={18} />}
            badge={customersCount}
            collapsed={collapsed}
          >
            Customers
          </Nav>
        </nav>
      </div>

      <div className="nav-section">
        {!collapsed && <span className="nav-group-title">Administration</span>}
        <nav>
          {!collapsed ? (
            <button
              className={`nav-item admin-parent ${isAdminTab ? "active-parent" : ""}`}
              onClick={() => setAdminOpen((o) => !o)}
            >
              <span className="nav-icon">
                <ShieldCheck size={18} />
              </span>
              <span className="nav-label">Admin Panel</span>
              <ChevronDown
                size={15}
                className={`chevron-toggle ${adminOpen ? "open" : ""}`}
              />
            </button>
          ) : (
            <Nav
              active={isAdminTab}
              onClick={() => setTab("admin_categories")}
              icon={<ShieldCheck size={18} />}
              collapsed={collapsed}
            >
              Admin Panel
            </Nav>
          )}

          {(collapsed || adminOpen) && (
            <div className={collapsed ? "subnav-collapsed" : "subnav"}>
              <Nav
                sub
                active={tab === "admin_categories"}
                onClick={() => setTab("admin_categories")}
                icon={<FolderTree size={16} />}
                badge={categoriesCount}
                collapsed={collapsed}
              >
                Category Master
              </Nav>
              <Nav
                sub
                active={tab === "admin_menu"}
                onClick={() => setTab("admin_menu")}
                icon={<Coffee size={16} />}
                badge={productsCount}
                collapsed={collapsed}
              >
                Menu Master
              </Nav>
              <Nav
                sub
                active={tab === "admin_prices"}
                onClick={() => setTab("admin_prices")}
                icon={<Tag size={16} />}
                badge={pricesCount}
                collapsed={collapsed}
              >
                Price Master
              </Nav>
              <Nav
                sub
                active={tab === "admin_settings"}
                onClick={() => setTab("admin_settings")}
                icon={<Settings size={16} />}
                collapsed={collapsed}
              >
                Cafe & Bill Settings
              </Nav>
              <Nav
                sub
                active={tab === "admin_security"}
                onClick={() => setTab("admin_security")}
                icon={<Lock size={16} />}
                collapsed={collapsed}
              >
                Owner Security
              </Nav>
            </div>
          )}
        </nav>
      </div>

      <div className="sidebar-bottom">
        <div
          className="user-card"
          title={collapsed ? `${user.name} (${user.email})` : undefined}
        >
          <div className="avatar">{user.name?.[0] || "O"}</div>
          {!collapsed && (
            <div className="user-meta">
              <b>{user.name}</b>
              <small>{user.email}</small>
            </div>
          )}
        </div>
        <button
          className="logout-btn"
          onClick={onLogout}
          title={collapsed ? "Sign Out" : undefined}
        >
          <LogOut size={16} /> {!collapsed && <span>Sign Out</span>}
        </button>
      </div>
    </aside>
  );
}
