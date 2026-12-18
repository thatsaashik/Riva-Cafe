import React, { useEffect, useState } from "react";
import { Plus, Edit2, Trash2, Check, X } from "lucide-react";
import api from "../api";
import { money } from "../utils/format";

export default function AdminPanel({
  section = "categories",
  categories,
  products,
  prices,
  settings,
  onRefresh,
  onToast,
  onConfirm,
}) {
  const subTab = section;
  const sym = settings?.currencySymbol || "₹";

  // Category Master state
  const [catName, setCatName] = useState("");
  const [catDesc, setCatDesc] = useState("");
  const [catOrder, setCatOrder] = useState(0);
  const [editCatId, setEditCatId] = useState(null);
  const [editCatData, setEditCatData] = useState({ name: "", description: "", sortOrder: 0 });

  // Menu Master state
  const [prodName, setProdName] = useState("");
  const [prodCatId, setProdCatId] = useState("");
  const [prodPrice, setProdPrice] = useState("");
  const [prodVariant, setProdVariant] = useState("Regular");
  const [prodVeg, setProdVeg] = useState(true);
  const [prodImage, setProdImage] = useState("");
  const [editProdId, setEditProdId] = useState(null);
  const [editProdData, setEditProdData] = useState({ name: "", categoryId: "", isVeg: true, image: "" });

  // Price Master state
  const [priceProdId, setPriceProdId] = useState("");
  const [priceVariant, setPriceVariant] = useState("Regular");
  const [priceSell, setPriceSell] = useState("");
  const [priceCost, setPriceCost] = useState("");
  const [editPriceId, setEditPriceId] = useState(null);
  const [editPriceData, setEditPriceData] = useState({ variant: "", price: "", costPrice: "" });

  // Settings state
  const [cfg, setCfg] = useState({
    cafeName: "",
    tagline: "",
    address: "",
    phone: "",
    gstNumber: "",
    defaultTaxRate: 0,
    currencySymbol: "₹",
    paymentMethodsText: "Cash, UPI, Card, Other",
    receiptFooter: "",
  });

  // Security state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  useEffect(() => {
    if (categories.length && !categories.some((c) => c._id === prodCatId)) {
      setProdCatId(categories[0]._id);
    }
  }, [categories, prodCatId]);

  useEffect(() => {
    if (products.length && !products.some((p) => p._id === priceProdId)) {
      setPriceProdId(products[0]._id);
    }
  }, [products, priceProdId]);

  useEffect(() => {
    if (settings) {
      setCfg({
        cafeName: settings.cafeName || "",
        tagline: settings.tagline || "",
        address: settings.address || "",
        phone: settings.phone || "",
        gstNumber: settings.gstNumber || "",
        defaultTaxRate: settings.defaultTaxRate ?? 0,
        currencySymbol: settings.currencySymbol || "₹",
        paymentMethodsText: (settings.paymentMethods || ["Cash", "UPI", "Card", "Other"]).join(", "),
        receiptFooter: settings.receiptFooter || "",
      });
    }
  }, [settings]);

  // --- Category Master Handlers ---
  async function addCategory(e) {
    e.preventDefault();
    try {
      await api.post("/categories", {
        name: catName,
        description: catDesc,
        sortOrder: Number(catOrder) || 0,
      });
      setCatName("");
      setCatDesc("");
      setCatOrder(0);
      await onRefresh();
      onToast("Category added to Category Master.", "success");
    } catch (err) {
      onToast(err.response?.data?.message || "Could not add category", "error");
    }
  }

  async function saveCategory(id) {
    if (!editCatData.name.trim()) return onToast("Category name cannot be empty.", "error");
    try {
      await api.patch(`/categories/${id}`, editCatData);
      setEditCatId(null);
      await onRefresh();
      onToast("Category updated.", "success");
    } catch (err) {
      onToast(err.response?.data?.message || "Could not update category", "error");
    }
  }

  async function toggleCategory(c) {
    await api.patch(`/categories/${c._id}`, { active: !c.active });
    await onRefresh();
    onToast(`Category ${!c.active ? "activated" : "deactivated"}.`, "info");
  }

  function deleteCategory(c) {
    onConfirm({
      title: "Delete Category",
      message: `Are you sure you want to delete "${c.name}"?`,
      confirmText: "Delete",
      onConfirm: async () => {
        try {
          await api.delete(`/categories/${c._id}`);
          await onRefresh();
          onToast("Category deleted.", "success");
        } catch (err) {
          onToast(err.response?.data?.message || "Cannot delete category", "error");
        }
      },
    });
  }

  // --- Menu Master Handlers ---
  async function addProduct(e) {
    e.preventDefault();
    if (!prodName.trim()) return onToast("Enter a menu item name.", "error");
    if (Number(prodPrice) < 0 || prodPrice === "") return onToast("Enter a valid price.", "error");
    try {
      await api.post("/products", {
        name: prodName.trim(),
        categoryId: prodCatId,
        isVeg: prodVeg,
        image: prodImage.trim(),
        price: prodPrice,
        variant: prodVariant,
      });
      setProdName("");
      setProdPrice("");
      setProdImage("");
      await onRefresh();
      onToast("Item added to Menu Master & Price Master.", "success");
    } catch (err) {
      onToast(err.response?.data?.message || "Could not add menu item", "error");
    }
  }

  async function saveProduct(id) {
    if (!editProdData.name.trim()) return onToast("Item name cannot be empty.", "error");
    try {
      await api.patch(`/products/${id}`, editProdData);
      setEditProdId(null);
      await onRefresh();
      onToast("Menu item updated.", "success");
    } catch (err) {
      onToast(err.response?.data?.message || "Could not update menu item", "error");
    }
  }

  async function toggleProduct(p) {
    await api.patch(`/products/${p._id}`, { available: !p.available });
    await onRefresh();
    onToast(`${p.name} marked as ${!p.available ? "Available" : "Out of stock"}.`, "info");
  }

  function deleteProduct(p) {
    onConfirm({
      title: "Delete Menu Item",
      message: `Delete "${p.name}" and all its Price Master entries?`,
      confirmText: "Delete Item",
      onConfirm: async () => {
        await api.delete(`/products/${p._id}`);
        await onRefresh();
        onToast("Menu item deleted.", "success");
      },
    });
  }

  // --- Price Master Handlers ---
  async function addPrice(e) {
    e.preventDefault();
    if (Number(priceSell) < 0 || priceSell === "") return onToast("Enter a valid selling price.", "error");
    try {
      await api.post("/prices", {
        productId: priceProdId,
        variant: priceVariant.trim() || "Regular",
        price: Number(priceSell),
        costPrice: Number(priceCost) || 0,
      });
      setPriceSell("");
      setPriceCost("");
      await onRefresh();
      onToast("Price saved in Price Master.", "success");
    } catch (err) {
      onToast(err.response?.data?.message || "Could not save price", "error");
    }
  }

  async function savePrice(id) {
    if (Number(editPriceData.price) < 0) return onToast("Invalid price.", "error");
    try {
      await api.patch(`/prices/${id}`, {
        variant: editPriceData.variant,
        price: Number(editPriceData.price),
        costPrice: Number(editPriceData.costPrice) || 0,
      });
      setEditPriceId(null);
      await onRefresh();
      onToast("Price updated.", "success");
    } catch (err) {
      onToast(err.response?.data?.message || "Could not update price", "error");
    }
  }

  async function togglePrice(pr) {
    await api.patch(`/prices/${pr._id}`, { active: !pr.active });
    await onRefresh();
    onToast("Price status updated.", "info");
  }

  function deletePrice(pr) {
    onConfirm({
      title: "Delete Price Entry",
      message: `Delete "${pr.product?.name || "Item"} (${pr.variant})" price?`,
      confirmText: "Delete",
      onConfirm: async () => {
        await api.delete(`/prices/${pr._id}`);
        await onRefresh();
        onToast("Price entry deleted.", "success");
      },
    });
  }

  // --- Settings & Security Handlers ---
  async function saveSettings(e) {
    e.preventDefault();
    if (!cfg.cafeName.trim()) return onToast("Cafe Name is required.", "error");
    try {
      const paymentMethods = cfg.paymentMethodsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      if (!paymentMethods.length) return onToast("Add at least one payment method.", "error");
      await api.put("/settings", {
        cafeName: cfg.cafeName,
        tagline: cfg.tagline,
        address: cfg.address,
        phone: cfg.phone,
        gstNumber: cfg.gstNumber,
        defaultTaxRate: Number(cfg.defaultTaxRate) || 0,
        currencySymbol: cfg.currencySymbol || "₹",
        paymentMethods,
        receiptFooter: cfg.receiptFooter,
      });
      await onRefresh();
      onToast("Cafe settings saved.", "success");
    } catch (err) {
      onToast(err.response?.data?.message || "Could not save settings", "error");
    }
  }

  async function changePassword(e) {
    e.preventDefault();
    if (newPassword.length < 6) return onToast("New password must be at least 6 characters.", "error");
    try {
      const { data } = await api.put("/auth/password", {
        currentPassword,
        newPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      onToast(data.message || "Password updated.", "success");
    } catch (err) {
      onToast(err.response?.data?.message || "Could not update password", "error");
    }
  }

  return (
    <section className="animate-fade-up">

      {subTab === "categories" && (
        <>
          <div className="panel">
            <h3>Add Category (Category Master)</h3>
            <form className="add-product" onSubmit={addCategory}>
              <label>
                Category Name
                <input
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="e.g. Hot Beverages"
                  required
                />
              </label>
              <label>
                Description
                <input
                  value={catDesc}
                  onChange={(e) => setCatDesc(e.target.value)}
                  placeholder="Optional"
                />
              </label>
              <label>
                Sort Order
                <input
                  type="number"
                  value={catOrder}
                  onChange={(e) => setCatOrder(e.target.value)}
                />
              </label>
              <button className="primary">
                <Plus size={16} /> Add Category
              </button>
            </form>
          </div>

          <div className="panel">
            <div className="panel-head">
              <h3>All Categories</h3>
              <span className="muted">{categories.length} total</span>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Description</th>
                    <th>Order</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((c) => (
                    <tr key={c._id}>
                      <td>
                        {editCatId === c._id ? (
                          <input
                            value={editCatData.name}
                            onChange={(e) =>
                              setEditCatData({ ...editCatData, name: e.target.value })
                            }
                          />
                        ) : (
                          <b>{c.name}</b>
                        )}
                      </td>
                      <td>
                        {editCatId === c._id ? (
                          <input
                            value={editCatData.description}
                            onChange={(e) =>
                              setEditCatData({
                                ...editCatData,
                                description: e.target.value,
                              })
                            }
                          />
                        ) : (
                          c.description || "—"
                        )}
                      </td>
                      <td>
                        {editCatId === c._id ? (
                          <input
                            type="number"
                            value={editCatData.sortOrder}
                            onChange={(e) =>
                              setEditCatData({
                                ...editCatData,
                                sortOrder: Number(e.target.value),
                              })
                            }
                          />
                        ) : (
                          c.sortOrder
                        )}
                      </td>
                      <td>
                        <button
                          className={c.active ? "status on" : "status off"}
                          onClick={() => toggleCategory(c)}
                        >
                          {c.active ? "Active" : "Inactive"}
                        </button>
                      </td>
                      <td>
                        <div className="row-actions">
                          {editCatId === c._id ? (
                            <>
                              <button
                                className="icon-btn pay-btn"
                                onClick={() => saveCategory(c._id)}
                              >
                                <Check size={16} />
                              </button>
                              <button
                                className="icon-btn"
                                onClick={() => setEditCatId(null)}
                              >
                                <X size={16} />
                              </button>
                            </>
                          ) : (
                            <button
                              className="icon-btn"
                              onClick={() => {
                                setEditCatId(c._id);
                                setEditCatData({
                                  name: c.name,
                                  description: c.description || "",
                                  sortOrder: c.sortOrder || 0,
                                });
                              }}
                            >
                              <Edit2 size={16} />
                            </button>
                          )}
                          <button
                            className="icon-btn danger"
                            onClick={() => deleteCategory(c)}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!categories.length && (
                <div className="empty">No categories yet. Add your first category above.</div>
              )}
            </div>
          </div>
        </>
      )}

      {subTab === "menu" && (
        <>
          <div className="panel">
            <h3>Add Menu Item (Menu Master)</h3>
            {!categories.length ? (
              <div className="empty">
                Please create at least one category in <b>Category Master</b> first.
              </div>
            ) : (
              <form className="menu-form-grid" onSubmit={addProduct}>
                <label>
                  Item Name
                  <input
                    value={prodName}
                    onChange={(e) => setProdName(e.target.value)}
                    placeholder="e.g. Cold Coffee"
                    required
                  />
                </label>
                <label>
                  Category
                  <select
                    value={prodCatId}
                    onChange={(e) => setProdCatId(e.target.value)}
                    required
                  >
                    {categories.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Initial Variant
                  <input
                    value={prodVariant}
                    onChange={(e) => setProdVariant(e.target.value)}
                    placeholder="Regular"
                  />
                </label>
                <label>
                  Initial Price ({sym})
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={prodPrice}
                    onChange={(e) => setProdPrice(e.target.value)}
                    placeholder="0.00"
                    required
                  />
                </label>
                <label>
                  Image URL
                  <input
                    value={prodImage}
                    onChange={(e) => setProdImage(e.target.value)}
                    placeholder="https://..."
                  />
                </label>
                <label>
                  Type
                  <select
                    value={prodVeg ? "veg" : "nonveg"}
                    onChange={(e) => setProdVeg(e.target.value === "veg")}
                  >
                    <option value="veg">Veg</option>
                    <option value="nonveg">Non-Veg</option>
                  </select>
                </label>
                <button className="primary">
                  <Plus size={16} /> Add Item
                </button>
              </form>
            )}
          </div>

          <div className="panel">
            <div className="panel-head">
              <h3>Menu Master</h3>
              <span className="muted">{products.length} items</span>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Image</th>
                    <th>Item</th>
                    <th>Category</th>
                    <th>Type</th>
                    <th>Prices (Price Master)</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p._id}>
                      <td>
                        {editProdId === p._id ? (
                          <input
                            value={editProdData.image}
                            onChange={(e) =>
                              setEditProdData({ ...editProdData, image: e.target.value })
                            }
                            placeholder="Image URL"
                            style={{ width: 120 }}
                          />
                        ) : p.image ? (
                          <img src={p.image} alt={p.name} className="table-thumb" />
                        ) : (
                          <div className="table-thumb empty-thumb">—</div>
                        )}
                      </td>
                      <td>
                        {editProdId === p._id ? (
                          <input
                            value={editProdData.name}
                            onChange={(e) =>
                              setEditProdData({ ...editProdData, name: e.target.value })
                            }
                          />
                        ) : (
                          <b>{p.name}</b>
                        )}
                      </td>
                      <td>
                        {editProdId === p._id ? (
                          <select
                            value={editProdData.categoryId}
                            onChange={(e) =>
                              setEditProdData({
                                ...editProdData,
                                categoryId: e.target.value,
                              })
                            }
                          >
                            {categories.map((c) => (
                              <option key={c._id} value={c._id}>
                                {c.name}
                              </option>
                            ))}
                          </select>
                        ) : (
                          p.category?.name || "—"
                        )}
                      </td>
                      <td>
                        {editProdId === p._id ? (
                          <select
                            value={editProdData.isVeg ? "veg" : "nonveg"}
                            onChange={(e) =>
                              setEditProdData({
                                ...editProdData,
                                isVeg: e.target.value === "veg",
                              })
                            }
                          >
                            <option value="veg">Veg</option>
                            <option value="nonveg">Non-Veg</option>
                          </select>
                        ) : (
                          <span className={`pill ${p.isVeg ? "paid" : "unpaid"}`}>
                            {p.isVeg ? "Veg" : "Non-Veg"}
                          </span>
                        )}
                      </td>
                      <td>
                        {p.prices?.length
                          ? p.prices
                              .map((pr) => `${pr.variant}: ${money(pr.price, sym)}`)
                              .join(" | ")
                          : "No price set"}
                      </td>
                      <td>
                        <button
                          className={p.available ? "status on" : "status off"}
                          onClick={() => toggleProduct(p)}
                        >
                          {p.available ? "Available" : "Out of stock"}
                        </button>
                      </td>
                      <td>
                        <div className="row-actions">
                          {editProdId === p._id ? (
                            <>
                              <button
                                className="icon-btn pay-btn"
                                onClick={() => saveProduct(p._id)}
                              >
                                <Check size={16} />
                              </button>
                              <button
                                className="icon-btn"
                                onClick={() => setEditProdId(null)}
                              >
                                <X size={16} />
                              </button>
                            </>
                          ) : (
                            <button
                              className="icon-btn"
                              onClick={() => {
                                setEditProdId(p._id);
                                setEditProdData({
                                  name: p.name,
                                  categoryId: p.category?._id || "",
                                  isVeg: p.isVeg,
                                  image: p.image || "",
                                });
                              }}
                            >
                              <Edit2 size={16} />
                            </button>
                          )}
                          <button
                            className="icon-btn danger"
                            onClick={() => deleteProduct(p)}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!products.length && (
                <div className="empty">No menu items yet.</div>
              )}
            </div>
          </div>
        </>
      )}

      {subTab === "prices" && (
        <>
          <div className="panel">
            <h3>Add / Update Price Variant (Price Master)</h3>
            {!products.length ? (
              <div className="empty">
                Please add menu items in <b>Menu Master</b> first.
              </div>
            ) : (
              <form className="menu-form-grid" onSubmit={addPrice}>
                <label>
                  Menu Item
                  <select
                    value={priceProdId}
                    onChange={(e) => setPriceProdId(e.target.value)}
                    required
                  >
                    {products.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name} ({p.category?.name})
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Variant / Size
                  <input
                    value={priceVariant}
                    onChange={(e) => setPriceVariant(e.target.value)}
                    placeholder="e.g. Regular, Large, Half"
                    required
                  />
                </label>
                <label>
                  Selling Price ({sym})
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={priceSell}
                    onChange={(e) => setPriceSell(e.target.value)}
                    required
                  />
                </label>
                <label>
                  Cost Price ({sym})
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={priceCost}
                    onChange={(e) => setPriceCost(e.target.value)}
                    placeholder="Optional"
                  />
                </label>
                <button className="primary">
                  <Plus size={16} /> Save Price
                </button>
              </form>
            )}
          </div>

          <div className="panel">
            <div className="panel-head">
              <h3>Price Master</h3>
              <span className="muted">{prices.length} entries</span>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Category</th>
                    <th>Variant</th>
                    <th>Selling Price</th>
                    <th>Cost Price</th>
                    <th>Margin</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {prices.map((pr) => {
                    const margin =
                      pr.costPrice > 0
                        ? `${Math.round(((pr.price - pr.costPrice) / pr.price) * 100)}%`
                        : "—";
                    return (
                      <tr key={pr._id}>
                        <td>
                          <b>{pr.product?.name || "Deleted item"}</b>
                        </td>
                        <td>{pr.product?.category?.name || "—"}</td>
                        <td>
                          {editPriceId === pr._id ? (
                            <input
                              value={editPriceData.variant}
                              onChange={(e) =>
                                setEditPriceData({
                                  ...editPriceData,
                                  variant: e.target.value,
                                })
                              }
                            />
                          ) : (
                            pr.variant
                          )}
                        </td>
                        <td>
                          {editPriceId === pr._id ? (
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={editPriceData.price}
                              onChange={(e) =>
                                setEditPriceData({
                                  ...editPriceData,
                                  price: e.target.value,
                                })
                              }
                            />
                          ) : (
                            <b>{money(pr.price, sym)}</b>
                          )}
                        </td>
                        <td>
                          {editPriceId === pr._id ? (
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              value={editPriceData.costPrice}
                              onChange={(e) =>
                                setEditPriceData({
                                  ...editPriceData,
                                  costPrice: e.target.value,
                                })
                              }
                            />
                          ) : (
                            money(pr.costPrice, sym)
                          )}
                        </td>
                        <td>{margin}</td>
                        <td>
                          <button
                            className={pr.active ? "status on" : "status off"}
                            onClick={() => togglePrice(pr)}
                          >
                            {pr.active ? "Active" : "Inactive"}
                          </button>
                        </td>
                        <td>
                          <div className="row-actions">
                            {editPriceId === pr._id ? (
                              <>
                                <button
                                  className="icon-btn pay-btn"
                                  onClick={() => savePrice(pr._id)}
                                >
                                  <Check size={16} />
                                </button>
                                <button
                                  className="icon-btn"
                                  onClick={() => setEditPriceId(null)}
                                >
                                  <X size={16} />
                                </button>
                              </>
                            ) : (
                              <button
                                className="icon-btn"
                                onClick={() => {
                                  setEditPriceId(pr._id);
                                  setEditPriceData({
                                    variant: pr.variant,
                                    price: pr.price,
                                    costPrice: pr.costPrice || 0,
                                  });
                                }}
                              >
                                <Edit2 size={16} />
                              </button>
                            )}
                            <button
                              className="icon-btn danger"
                              onClick={() => deletePrice(pr)}
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {!prices.length && (
                <div className="empty">No prices configured yet.</div>
              )}
            </div>
          </div>
        </>
      )}

      {subTab === "settings" && (
        <div className="panel">
          <h3>Cafe & Bill Settings (Saved in MongoDB)</h3>
          <form onSubmit={saveSettings}>
            <div className="form-grid">
              <label>
                Cafe Name
                <input
                  value={cfg.cafeName}
                  onChange={(e) => setCfg({ ...cfg, cafeName: e.target.value })}
                  required
                />
              </label>
              <label>
                Tagline
                <input
                  value={cfg.tagline}
                  onChange={(e) => setCfg({ ...cfg, tagline: e.target.value })}
                />
              </label>
              <label>
                Address (printed on bill)
                <input
                  value={cfg.address}
                  onChange={(e) => setCfg({ ...cfg, address: e.target.value })}
                />
              </label>
              <label>
                Cafe Phone
                <input
                  value={cfg.phone}
                  onChange={(e) => setCfg({ ...cfg, phone: e.target.value })}
                />
              </label>
              <label>
                GSTIN / Tax ID
                <input
                  value={cfg.gstNumber}
                  onChange={(e) => setCfg({ ...cfg, gstNumber: e.target.value })}
                />
              </label>
              <label>
                Default Tax / GST (%)
                <input
                  type="number"
                  min="0"
                  step="0.1"
                  value={cfg.defaultTaxRate}
                  onChange={(e) =>
                    setCfg({ ...cfg, defaultTaxRate: e.target.value })
                  }
                />
              </label>
              <label>
                Currency Symbol
                <input
                  value={cfg.currencySymbol}
                  onChange={(e) =>
                    setCfg({ ...cfg, currencySymbol: e.target.value })
                  }
                />
              </label>
              <label>
                Payment Methods (comma-separated)
                <input
                  value={cfg.paymentMethodsText}
                  onChange={(e) =>
                    setCfg({ ...cfg, paymentMethodsText: e.target.value })
                  }
                />
              </label>
            </div>
            <label style={{ marginBottom: 14 }}>
              Receipt Footer Message
              <input
                value={cfg.receiptFooter}
                onChange={(e) =>
                  setCfg({ ...cfg, receiptFooter: e.target.value })
                }
              />
            </label>
            <button className="primary">Save Settings</button>
          </form>
        </div>
      )}

      {subTab === "security" && (
        <div className="panel" style={{ maxWidth: 480 }}>
          <h3>Change Owner Password</h3>
          <form onSubmit={changePassword}>
            <label style={{ marginBottom: 12 }}>
              Current Password
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />
            </label>
            <label style={{ marginBottom: 14 }}>
              New Password (min 6 chars)
              <input
                type="password"
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />
            </label>
            <button className="primary">Update Password</button>
          </form>
        </div>
      )}
    </section>
  );
}
