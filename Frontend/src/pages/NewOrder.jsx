import React, { useMemo, useState } from "react";
import { Search, Coffee, ShoppingBag, ArrowRight, Plus, Minus } from "lucide-react";
import { money } from "../utils/format";

function ProductImage({ src, alt }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div className="tile-img-fallback">
        <Coffee size={28} />
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      className="tile-img"
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}

export default function NewOrder({
  products,
  categories,
  cart,
  settings,
  onAddToCart,
  onChangeQty,
  onOpenCart,
  onGoToAdmin,
}) {
  const sym = settings?.currencySymbol || "₹";
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("All");

  const activeCategories = useMemo(
    () => (Array.isArray(categories) ? categories : []).filter((c) => c.active),
    [categories]
  );

  const availableProducts = useMemo(
    () =>
      (Array.isArray(products) ? products : []).filter(
        (p) =>
          p.available &&
          p.category?.active !== false &&
          p.prices?.some((pr) => pr.active)
      ),
    [products]
  );

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return availableProducts.filter((p) => {
      const catOk = categoryId === "All" || p.category?._id === categoryId;
      const catName = p.category?.name || "";
      const qOk =
        !q ||
        p.name.toLowerCase().includes(q) ||
        catName.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [availableProducts, categoryId, search]);

  const totalItems = cart.reduce((s, x) => s + x.quantity, 0);
  const subtotal = cart.reduce((s, x) => s + x.price * x.quantity, 0);

  return (
    <section className="animate-fade-up">
      <div className="panel menu-picker">
        <div className="panel-head">
          <div>
            <h3>Cafe Menu</h3>
            <small className="muted">
              Select items to add to the customer's order
            </small>
          </div>
          <span className="muted">{availableProducts.length} items ready</span>
        </div>

        <div className="menu-search-row">
          <div className="search-input-wrap">
            <Search size={15} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search coffee, snacks, desserts..."
            />
          </div>
        </div>

        <div className="cat-pills">
          <button
            className={`pill-btn ${categoryId === "All" ? "active" : ""}`}
            onClick={() => setCategoryId("All")}
          >
            All
          </button>
          {activeCategories.map((cat) => (
            <button
              key={cat._id}
              className={`pill-btn ${categoryId === cat._id ? "active" : ""}`}
              onClick={() => setCategoryId(cat._id)}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {!availableProducts.length ? (
          <div className="empty">
            No active menu items with prices yet.
            <div style={{ marginTop: 12 }}>
              <button className="primary" onClick={onGoToAdmin}>
                Open Admin Panel to Add Categories, Menu & Prices
              </button>
            </div>
          </div>
        ) : (
          <div className="product-grid">
            {filteredProducts.map((p) => {
              const activePrices = p.prices.filter((pr) => pr.active);
              const singlePrice =
                activePrices.length === 1 ? activePrices[0] : null;
              const qtyInCart = cart
                .filter((c) => c.productId === p._id)
                .reduce((s, c) => s + c.quantity, 0);

              return (
                <div
                  className={`menu-card ${qtyInCart ? "in-cart" : ""}`}
                  key={p._id}
                  onClick={() =>
                    singlePrice && qtyInCart === 0 && onAddToCart(p, singlePrice)
                  }
                  style={{
                    cursor: singlePrice && qtyInCart === 0 ? "pointer" : "default",
                  }}
                >
                  <div className="menu-card-media">
                    <ProductImage src={p.image} alt={p.name} />
                    <span
                      className={`veg-badge ${p.isVeg ? "veg" : "nonveg"}`}
                      title={p.isVeg ? "Veg" : "Non-Veg"}
                    >
                      <span />
                    </span>
                    {qtyInCart > 0 && (
                      <span className="cart-count-badge">{qtyInCart}</span>
                    )}
                  </div>

                  <div className="menu-card-body">
                    <small className="menu-card-cat">{p.category?.name}</small>
                    <b className="menu-card-title">{p.name}</b>

                    {singlePrice ? (
                      <div className="menu-card-footer">
                        <strong>{money(singlePrice.price, sym)}</strong>
                        {qtyInCart > 0 ? (
                          <div
                            className="card-qty-stepper"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              onClick={() =>
                                onChangeQty(`${p._id}_${singlePrice._id}`, -1)
                              }
                              aria-label="Decrease quantity"
                            >
                              <Minus size={13} />
                            </button>
                            <b>{qtyInCart}</b>
                            <button
                              type="button"
                              onClick={() =>
                                onChangeQty(`${p._id}_${singlePrice._id}`, 1)
                              }
                              aria-label="Increase quantity"
                            >
                              <Plus size={13} />
                            </button>
                          </div>
                        ) : (
                          <span className="add-pill">+ Add</span>
                        )}
                      </div>
                    ) : (
                      <div className="variant-btns">
                        {activePrices.map((pr) => {
                          const vKey = `${p._id}_${pr._id}`;
                          const vQty =
                            cart.find((c) => c.cartKey === vKey)?.quantity || 0;
                          return vQty > 0 ? (
                            <div key={pr._id} className="variant-chip active-var">
                              <span>
                                {pr.variant} · {money(pr.price, sym)}
                              </span>
                              <div className="mini-stepper">
                                <button
                                  type="button"
                                  onClick={() => onChangeQty(vKey, -1)}
                                  aria-label="Decrease"
                                >
                                  <Minus size={11} />
                                </button>
                                <b>{vQty}</b>
                                <button
                                  type="button"
                                  onClick={() => onChangeQty(vKey, 1)}
                                  aria-label="Increase"
                                >
                                  <Plus size={11} />
                                </button>
                              </div>
                            </div>
                          ) : (
                            <button
                              key={pr._id}
                              type="button"
                              className="variant-chip"
                              onClick={(e) => {
                                e.stopPropagation();
                                onAddToCart(p, pr);
                              }}
                            >
                              <span>{pr.variant}</span>
                              <b>{money(pr.price, sym)}</b>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {totalItems > 0 && (
        <div className="floating-cart-bar animate-fade-up">
          <div className="floating-cart-info">
            <span className="floating-cart-count">{totalItems}</span>
            <div>
              <b>
                {cart
                  .slice(0, 3)
                  .map((i) => `${i.name} ×${i.quantity}`)
                  .join(", ")}
                {cart.length > 3 ? ` +${cart.length - 3} more` : ""}
              </b>
              <small className="muted">Real-time order total: {money(subtotal, sym)}</small>
            </div>
          </div>
          <button className="primary" onClick={onOpenCart}>
            <ShoppingBag size={16} />
            Checkout · {money(subtotal, sym)}
            <ArrowRight size={15} />
          </button>
        </div>
      )}
    </section>
  );
}
