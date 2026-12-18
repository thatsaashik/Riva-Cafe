import React, { useCallback, useEffect, useState } from "react";
import { Plus, Edit2, Trash2, Check, X, Search } from "lucide-react";
import api from "../../api";
import { money } from "../../utils/format";
import { FormSkeleton, TableSkeleton } from "../../components/Skeleton";
import Pagination from "../../components/Pagination";

function isValidHttpUrl(value) {
  if (!value) return true;
  try {
    const u = new URL(value);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

export default function MenuMaster({
  sym,
  refreshKey,
  onSyncCounts,
  onToast,
  onConfirm,
}) {
  const [categories, setCategories] = useState([]);
  const [loadingCats, setLoadingCats] = useState(true);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [filterCatId, setFilterCatId] = useState("All");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [data, setData] = useState({ items: [], total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const [prodName, setProdName] = useState("");
  const [prodCatId, setProdCatId] = useState("");
  const [prodPrice, setProdPrice] = useState("");
  const [prodVariant, setProdVariant] = useState("Regular");
  const [prodVeg, setProdVeg] = useState(true);
  const [prodImage, setProdImage] = useState("");
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const [editProdId, setEditProdId] = useState(null);
  const [editProdData, setEditProdData] = useState({
    name: "",
    categoryId: "",
    isVeg: true,
    image: "",
  });

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  useEffect(() => {
    let active = true;
    setLoadingCats(true);
    api
      .get("/categories")
      .then((res) => {
        if (!active) return;
        const cats = Array.isArray(res.data) ? res.data : [];
        setCategories(cats);
        if (cats.length) {
          setProdCatId((prev) =>
            cats.some((c) => c._id === prev) ? prev : cats[0]._id
          );
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingCats(false);
      });
    return () => {
      active = false;
    };
  }, [refreshKey]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit };
      if (debouncedSearch.trim()) params.q = debouncedSearch.trim();
      if (filterCatId !== "All") params.categoryId = filterCatId;
      const res = await api.get("/products", { params });
      setData({
        items: Array.isArray(res.data?.items) ? res.data.items : [],
        total: res.data?.total || 0,
        totalPages: res.data?.totalPages || 1,
      });
    } catch (err) {
      onToast(err.response?.data?.message || "Could not load menu items", "error");
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch, filterCatId, onToast]);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  function validateAdd() {
    const next = {};
    const name = prodName.trim();
    const img = prodImage.trim();
    const priceNum = Number(prodPrice);

    if (name.length < 2 || name.length > 100) {
      next.name = "Item name must be 2–100 characters";
    }
    if (!prodCatId) {
      next.categoryId = "Select a category";
    }
    if (prodPrice === "" || !Number.isFinite(priceNum) || priceNum < 0) {
      next.price = "Enter a valid price (0 or more)";
    }
    if (prodVariant.trim().length > 40) {
      next.variant = "Variant max 40 characters";
    }
    if (img && !isValidHttpUrl(img)) {
      next.image = "URL must start with http:// or https://";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function addProduct(e) {
    e.preventDefault();
    if (!validateAdd()) return;
    setSubmitting(true);
    try {
      await api.post("/products", {
        name: prodName.trim(),
        categoryId: prodCatId,
        isVeg: prodVeg,
        image: prodImage.trim(),
        price: Number(prodPrice),
        variant: prodVariant.trim() || "Regular",
      });
      setProdName("");
      setProdPrice("");
      setProdImage("");
      setErrors({});
      await Promise.all([load(), onSyncCounts?.()]);
      onToast("Item added to Menu Master & Price Master.", "success");
    } catch (err) {
      onToast(err.response?.data?.message || "Could not add menu item", "error");
    } finally {
      setSubmitting(false);
    }
  }

  async function saveProduct(id) {
    const name = editProdData.name.trim();
    if (name.length < 2 || name.length > 100) {
      return onToast("Item name must be 2–100 characters.", "error");
    }
    const img = editProdData.image.trim();
    if (img && !isValidHttpUrl(img)) {
      return onToast("Image URL must start with http:// or https://", "error");
    }
    try {
      await api.patch(`/products/${id}`, {
        ...editProdData,
        name,
        image: img,
      });
      setEditProdId(null);
      await load();
      onToast("Menu item updated.", "success");
    } catch (err) {
      onToast(err.response?.data?.message || "Could not update menu item", "error");
    }
  }

  async function toggleProduct(p) {
    try {
      await api.patch(`/products/${p._id}`, { available: !p.available });
      await load();
      onToast(
        `${p.name} marked as ${!p.available ? "Available" : "Out of stock"}.`,
        "info"
      );
    } catch (err) {
      onToast(err.response?.data?.message || "Could not update availability", "error");
    }
  }

  function deleteProduct(p) {
    onConfirm({
      title: "Delete Menu Item",
      message: `Delete "${p.name}" and all its Price Master entries?`,
      confirmText: "Delete Item",
      onConfirm: async () => {
        try {
          await api.delete(`/products/${p._id}`);
          await Promise.all([load(), onSyncCounts?.()]);
          onToast("Menu item deleted.", "success");
        } catch (err) {
          onToast(err.response?.data?.message || "Could not delete menu item", "error");
        }
      },
    });
  }

  return (
    <>
      <div className="panel">
        <h3>Add Menu Item (Menu Master)</h3>
        {loadingCats ? (
          <FormSkeleton fields={6} />
        ) : !categories.length ? (
          <div className="empty">
            Please create at least one category in <b>Category Master</b> first.
          </div>
        ) : (
          <form className="menu-form-grid" onSubmit={addProduct} noValidate>
            <label>
              Item Name
              <input
                className={errors.name ? "input-invalid" : ""}
                value={prodName}
                onChange={(e) => {
                  setProdName(e.target.value);
                  if (errors.name) setErrors((p) => ({ ...p, name: "" }));
                }}
                placeholder="e.g. Cold Coffee"
              />
              {errors.name && <span className="field-error">{errors.name}</span>}
            </label>
            <label>
              Category
              <select
                className={errors.categoryId ? "input-invalid" : ""}
                value={prodCatId}
                onChange={(e) => setProdCatId(e.target.value)}
              >
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>
              {errors.categoryId && (
                <span className="field-error">{errors.categoryId}</span>
              )}
            </label>
            <label>
              Initial Variant
              <input
                className={errors.variant ? "input-invalid" : ""}
                value={prodVariant}
                onChange={(e) => setProdVariant(e.target.value)}
                placeholder="Regular"
              />
              {errors.variant && (
                <span className="field-error">{errors.variant}</span>
              )}
            </label>
            <label>
              Initial Price ({sym})
              <input
                type="number"
                min="0"
                step="0.01"
                className={errors.price ? "input-invalid" : ""}
                value={prodPrice}
                onChange={(e) => {
                  setProdPrice(e.target.value);
                  if (errors.price) setErrors((p) => ({ ...p, price: "" }));
                }}
                placeholder="0.00"
              />
              {errors.price && <span className="field-error">{errors.price}</span>}
            </label>
            <label>
              Image URL
              <input
                className={errors.image ? "input-invalid" : ""}
                value={prodImage}
                onChange={(e) => {
                  setProdImage(e.target.value);
                  if (errors.image) setErrors((p) => ({ ...p, image: "" }));
                }}
                placeholder="https://..."
              />
              {errors.image && <span className="field-error">{errors.image}</span>}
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
            <button className="primary" disabled={submitting}>
              <Plus size={16} /> {submitting ? "Adding..." : "Add Item"}
            </button>
          </form>
        )}
      </div>

      <div className="panel">
        <div className="list-toolbar">
          <h3 style={{ margin: 0 }}>Menu Master ({data.total})</h3>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
            <select
              value={filterCatId}
              onChange={(e) => {
                setFilterCatId(e.target.value);
                setPage(1);
              }}
            >
              <option value="All">All Categories</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
            <div className="search-input-wrap">
              <Search size={15} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search items..."
              />
            </div>
          </div>
        </div>

        {loading ? (
          <TableSkeleton rows={6} cols={7} />
        ) : (
          <>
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
                  {data.items.map((p) => (
                    <tr key={p._id}>
                      <td>
                        {editProdId === p._id ? (
                          <input
                            value={editProdData.image}
                            onChange={(e) =>
                              setEditProdData({
                                ...editProdData,
                                image: e.target.value,
                              })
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
                              setEditProdData({
                                ...editProdData,
                                name: e.target.value,
                              })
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
              {!data.items.length && (
                <div className="empty">No matching menu items found.</div>
              )}
            </div>

            <Pagination
              page={page}
              totalPages={data.totalPages}
              total={data.total}
              limit={limit}
              limitOptions={[10, 20, 50]}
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
    </>
  );
}
