import React, { useCallback, useEffect, useState } from "react";
import { Plus, Edit2, Trash2, Check, X, Search } from "lucide-react";
import api from "../../api";
import { money } from "../../utils/format";
import { FormSkeleton, TableSkeleton } from "../../components/Skeleton";
import Pagination from "../../components/Pagination";

export default function PriceMaster({
  sym,
  refreshKey,
  onSyncCounts,
  onToast,
  onConfirm,
}) {
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(12);
  const [data, setData] = useState({ items: [], total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const [priceProdId, setPriceProdId] = useState("");
  const [priceVariant, setPriceVariant] = useState("Regular");
  const [priceSell, setPriceSell] = useState("");
  const [priceCost, setPriceCost] = useState("");
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const [editPriceId, setEditPriceId] = useState(null);
  const [editPriceData, setEditPriceData] = useState({
    variant: "",
    price: "",
    costPrice: "",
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
    setLoadingProducts(true);
    api
      .get("/products")
      .then((res) => {
        if (!active) return;
        const prods = Array.isArray(res.data) ? res.data : [];
        setProducts(prods);
        if (prods.length) {
          setPriceProdId((prev) =>
            prods.some((p) => p._id === prev) ? prev : prods[0]._id
          );
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoadingProducts(false);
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
      const res = await api.get("/prices", { params });
      setData({
        items: Array.isArray(res.data?.items) ? res.data.items : [],
        total: res.data?.total || 0,
        totalPages: res.data?.totalPages || 1,
      });
    } catch (err) {
      onToast(err.response?.data?.message || "Could not load price list", "error");
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch, onToast]);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  function validateAdd() {
    const next = {};
    const variant = priceVariant.trim();
    const sell = Number(priceSell);
    const cost = priceCost === "" ? 0 : Number(priceCost);

    if (!priceProdId) next.productId = "Select a menu item";
    if (!variant || variant.length > 40) {
      next.variant = "Variant must be 1–40 characters";
    }
    if (priceSell === "" || !Number.isFinite(sell) || sell < 0) {
      next.price = "Enter a valid selling price (0 or more)";
    }
    if (!Number.isFinite(cost) || cost < 0) {
      next.costPrice = "Cost price cannot be negative";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function addPrice(e) {
    e.preventDefault();
    if (!validateAdd()) return;
    setSubmitting(true);
    try {
      await api.post("/prices", {
        productId: priceProdId,
        variant: priceVariant.trim() || "Regular",
        price: Number(priceSell),
        costPrice: priceCost === "" ? 0 : Number(priceCost),
      });
      setPriceSell("");
      setPriceCost("");
      setErrors({});
      await Promise.all([load(), onSyncCounts?.()]);
      onToast("Price saved in Price Master.", "success");
    } catch (err) {
      onToast(err.response?.data?.message || "Could not save price", "error");
    } finally {
      setSubmitting(false);
    }
  }

  async function savePrice(id) {
    const variant = editPriceData.variant.trim();
    const sell = Number(editPriceData.price);
    const cost = editPriceData.costPrice === "" ? 0 : Number(editPriceData.costPrice);
    if (!variant || variant.length > 40) {
      return onToast("Variant must be 1–40 characters.", "error");
    }
    if (!Number.isFinite(sell) || sell < 0) {
      return onToast("Enter a valid selling price.", "error");
    }
    if (!Number.isFinite(cost) || cost < 0) {
      return onToast("Cost price cannot be negative.", "error");
    }
    try {
      await api.patch(`/prices/${id}`, {
        variant,
        price: sell,
        costPrice: cost,
      });
      setEditPriceId(null);
      await load();
      onToast("Price updated.", "success");
    } catch (err) {
      onToast(err.response?.data?.message || "Could not update price", "error");
    }
  }

  async function togglePrice(pr) {
    try {
      await api.patch(`/prices/${pr._id}`, { active: !pr.active });
      await load();
      onToast("Price status updated.", "info");
    } catch (err) {
      onToast(err.response?.data?.message || "Could not update status", "error");
    }
  }

  function deletePrice(pr) {
    onConfirm({
      title: "Delete Price Entry",
      message: `Delete "${pr.product?.name || "Item"} (${pr.variant})" price?`,
      confirmText: "Delete",
      onConfirm: async () => {
        try {
          await api.delete(`/prices/${pr._id}`);
          await Promise.all([load(), onSyncCounts?.()]);
          onToast("Price entry deleted.", "success");
        } catch (err) {
          onToast(err.response?.data?.message || "Could not delete price", "error");
        }
      },
    });
  }

  return (
    <>
      <div className="panel">
        <h3>Add / Update Price Variant (Price Master)</h3>
        {loadingProducts ? (
          <FormSkeleton fields={4} />
        ) : !products.length ? (
          <div className="empty">
            Please add menu items in <b>Menu Master</b> first.
          </div>
        ) : (
          <form className="menu-form-grid" onSubmit={addPrice} noValidate>
            <label>
              Menu Item
              <select
                className={errors.productId ? "input-invalid" : ""}
                value={priceProdId}
                onChange={(e) => setPriceProdId(e.target.value)}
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
                className={errors.variant ? "input-invalid" : ""}
                value={priceVariant}
                onChange={(e) => {
                  setPriceVariant(e.target.value);
                  if (errors.variant) setErrors((p) => ({ ...p, variant: "" }));
                }}
                placeholder="e.g. Regular, Large, Half"
              />
              {errors.variant && (
                <span className="field-error">{errors.variant}</span>
              )}
            </label>
            <label>
              Selling Price ({sym})
              <input
                type="number"
                min="0"
                step="0.01"
                className={errors.price ? "input-invalid" : ""}
                value={priceSell}
                onChange={(e) => {
                  setPriceSell(e.target.value);
                  if (errors.price) setErrors((p) => ({ ...p, price: "" }));
                }}
              />
              {errors.price && <span className="field-error">{errors.price}</span>}
            </label>
            <label>
              Cost Price ({sym})
              <input
                type="number"
                min="0"
                step="0.01"
                className={errors.costPrice ? "input-invalid" : ""}
                value={priceCost}
                onChange={(e) => {
                  setPriceCost(e.target.value);
                  if (errors.costPrice) setErrors((p) => ({ ...p, costPrice: "" }));
                }}
                placeholder="Optional"
              />
              {errors.costPrice && (
                <span className="field-error">{errors.costPrice}</span>
              )}
            </label>
            <button className="primary" disabled={submitting}>
              <Plus size={16} /> {submitting ? "Saving..." : "Save Price"}
            </button>
          </form>
        )}
      </div>

      <div className="panel">
        <div className="list-toolbar">
          <h3 style={{ margin: 0 }}>Price Master ({data.total})</h3>
          <div className="search-input-wrap">
            <Search size={15} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search item or variant..."
            />
          </div>
        </div>

        {loading ? (
          <TableSkeleton rows={6} cols={8} />
        ) : (
          <>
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
                  {data.items.map((pr) => {
                    const margin =
                      pr.costPrice > 0 && pr.price > 0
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
              {!data.items.length && (
                <div className="empty">No matching price entries found.</div>
              )}
            </div>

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
    </>
  );
}
