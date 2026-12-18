import React, { useCallback, useEffect, useState } from "react";
import { RefreshCw, ShoppingBag, Sun, Moon } from "lucide-react";
import api from "./api";
import Login from "./components/Login";
import Loader from "./components/Loader";
import Sidebar from "./components/Sidebar";
import ReceiptModal from "./components/ReceiptModal";
import ToastContainer from "./components/ToastContainer";
import ConfirmModal from "./components/ConfirmModal";
import Dashboard from "./pages/Dashboard";
import NewOrder from "./pages/NewOrder";
import CartPage from "./pages/CartPage";
import OrdersHistory from "./pages/OrdersHistory";
import Customers from "./pages/Customers";
import AdminPanel from "./pages/AdminPanel";

const TITLES = {
  neworder: "Menu & Counter",
  cart: "Order Checkout",
  dashboard: "Revenue Dashboard",
  orders: "Orders & Bills",
  customers: "Customers",
  admin_categories: "Admin · Category Master",
  admin_menu: "Admin · Menu Master",
  admin_prices: "Admin · Price Master",
  admin_settings: "Admin · Cafe & Bill Settings",
  admin_security: "Admin · Owner Security",
};

export default function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [tab, setTab] = useState("neworder");
  const [cart, setCart] = useState([]);
  const [theme, setTheme] = useState(
    () => localStorage.getItem("cafe_theme") || "light"
  );
  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    () => localStorage.getItem("cafe_sidebar_collapsed") === "true"
  );
  const [settings, setSettings] = useState(null);
  const [counts, setCounts] = useState({
    categories: 0,
    products: 0,
    prices: 0,
    customers: 0,
  });
  const [lastOrder, setLastOrder] = useState(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [customersResetKey, setCustomersResetKey] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [confirmState, setConfirmState] = useState({ open: false });

  const addToast = useCallback((message, type = "info", title = "") => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type, title }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const askConfirm = useCallback((opts) => {
    setConfirmState({ ...opts, open: true });
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("cafe_theme", theme);
  }, [theme]);

  useEffect(() => {
    api
      .get("/auth/me")
      .then((r) => setUser(r.data))
      .catch(() => {})
      .finally(() => setChecking(false));
  }, []);

  const refreshBootstrap = useCallback(
    async ({ bumpPage = true } = {}) => {
      setRefreshing(true);
      try {
        const { data } = await api.get("/settings/bootstrap");
        if (data?.settings) setSettings(data.settings);
        if (data?.counts) setCounts(data.counts);
        if (bumpPage) setRefreshKey((k) => k + 1);
      } catch (err) {
        addToast(
          err.response?.data?.message || "Could not connect to backend API.",
          "error",
          "Connection Error"
        );
      } finally {
        setRefreshing(false);
      }
    },
    [addToast]
  );

  useEffect(() => {
    if (user) refreshBootstrap({ bumpPage: false });
  }, [user, refreshBootstrap]);

  function logout() {
    localStorage.removeItem("cafe_token");
    setUser(null);
    addToast("Signed out successfully.", "info");
  }

  async function handleOrderPlaced(order) {
    setLastOrder(order);
    const sym = settings?.currencySymbol || "₹";
    addToast(
      `Bill #${order.billNo} · Total ${sym}${Number(order.total).toFixed(2)}`,
      "success",
      "Order Placed!"
    );
    await refreshBootstrap();
  }

  async function handleMarkPaid(orderId) {
    try {
      await api.patch(`/orders/${orderId}/pay`);
      addToast("Order marked as Paid.", "success");
      await refreshBootstrap({ bumpPage: false });
    } catch (err) {
      addToast(
        err.response?.data?.message || "Could not mark order as paid",
        "error"
      );
      throw err;
    }
  }

  function toggleSidebar() {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem("cafe_sidebar_collapsed", String(next));
      return next;
    });
  }

  function addToCart(product, priceEntry) {
    const cartKey = `${product._id}_${priceEntry._id}`;
    setCart((old) => {
      const found = old.find((x) => x.cartKey === cartKey);
      return found
        ? old.map((x) =>
            x.cartKey === cartKey ? { ...x, quantity: x.quantity + 1 } : x
          )
        : [
            ...old,
            {
              cartKey,
              productId: product._id,
              priceId: priceEntry._id,
              name: product.name,
              variant: priceEntry.variant,
              price: priceEntry.price,
              quantity: 1,
            },
          ];
    });
  }

  function changeCartQty(cartKey, delta) {
    setCart((old) =>
      old
        .map((x) =>
          x.cartKey === cartKey ? { ...x, quantity: x.quantity + delta } : x
        )
        .filter((x) => x.quantity > 0)
    );
  }

  const cartCount = cart.reduce((s, x) => s + x.quantity, 0);
  const cartSubtotal = cart.reduce((s, x) => s + x.price * x.quantity, 0);
  const sym = settings?.currencySymbol || "₹";

  if (checking) return <Loader subtitle="Starting Riva Cafe POS..." />;

  return (
    <>
      {!user ? (
        <Login onLogin={setUser} />
      ) : (
        <div className={`app-shell ${sidebarCollapsed ? "sidebar-collapsed" : ""}`}>
          <Sidebar
            tab={tab}
            setTab={(nextTab) => {
              if (nextTab === "customers") {
                setCustomersResetKey((k) => k + 1);
              }
              setTab(nextTab);
            }}
            user={user}
            cafeName={settings?.cafeName}
            categoriesCount={counts.categories}
            productsCount={counts.products}
            pricesCount={counts.prices}
            customersCount={counts.customers}
            collapsed={sidebarCollapsed}
            onToggleCollapse={toggleSidebar}
            onLogout={logout}
          />
          <main className="main">
            <header className="topbar">
              <div>
                <h2>{TITLES[tab]}</h2>
                <p className="muted">
                  {settings?.cafeName || "Riva Cafe"} · Counter & Billing
                </p>
              </div>
              <div className="topbar-actions">
                <button
                  className={`nav-cart-btn ${tab === "cart" ? "active" : ""}`}
                  onClick={() => setTab("cart")}
                  title="Open Order Cart"
                >
                  <ShoppingBag size={16} />
                  <span>Cart</span>
                  {cartCount > 0 && (
                    <span className="nav-cart-badge">
                      {cartCount} · {sym}
                      {cartSubtotal.toFixed(0)}
                    </span>
                  )}
                </button>
                <button
                  className="icon-btn theme-toggle-btn"
                  onClick={() => setTheme((t) => (t === "dark" ? "light" : "dark"))}
                  title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
                  aria-label="Toggle theme"
                >
                  {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
                </button>
                <button
                  className="outline"
                  disabled={refreshing}
                  onClick={async () => {
                    await refreshBootstrap();
                    addToast("Active page synced with database.", "info");
                  }}
                >
                  <RefreshCw size={16} className={refreshing ? "spin" : ""} />
                  {refreshing ? "Syncing..." : "Refresh"}
                </button>
              </div>
            </header>

            {tab === "neworder" && (
              <NewOrder
                cart={cart}
                settings={settings}
                refreshKey={refreshKey}
                onAddToCart={addToCart}
                onChangeQty={changeCartQty}
                onOpenCart={() => setTab("cart")}
                onGoToAdmin={() => setTab("admin_categories")}
                onToast={addToast}
              />
            )}

            {tab === "cart" && (
              <CartPage
                cart={cart}
                setCart={setCart}
                settings={settings}
                onOrderPlaced={handleOrderPlaced}
                onToast={addToast}
                onBackToMenu={() => setTab("neworder")}
              />
            )}

            {tab === "dashboard" && (
              <Dashboard
                settings={settings}
                refreshKey={refreshKey}
                onViewAllOrders={() => setTab("orders")}
                onPrint={setLastOrder}
                onMarkPaid={handleMarkPaid}
                onToast={addToast}
              />
            )}

            {tab === "orders" && (
              <OrdersHistory
                settings={settings}
                refreshKey={refreshKey}
                onPrint={setLastOrder}
                onMarkPaid={handleMarkPaid}
                onToast={addToast}
              />
            )}

            {tab === "customers" && (
              <Customers
                settings={settings}
                refreshKey={refreshKey}
                resetViewKey={customersResetKey}
                onPrint={setLastOrder}
                onMarkPaid={handleMarkPaid}
                onToast={addToast}
              />
            )}

            {tab.startsWith("admin_") && (
              <AdminPanel
                section={tab.replace("admin_", "")}
                settings={settings}
                refreshKey={refreshKey}
                onSyncCounts={() => refreshBootstrap({ bumpPage: false })}
                onToast={addToast}
                onConfirm={askConfirm}
              />
            )}
          </main>

          {lastOrder && (
            <ReceiptModal
              order={lastOrder}
              settings={settings}
              onClose={() => setLastOrder(null)}
            />
          )}

          <ConfirmModal
            open={confirmState.open}
            title={confirmState.title}
            message={confirmState.message}
            confirmText={confirmState.confirmText}
            onCancel={() => setConfirmState({ open: false })}
            onConfirm={async () => {
              const fn = confirmState.onConfirm;
              setConfirmState({ open: false });
              if (fn) await fn();
            }}
          />
        </div>
      )}

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}
