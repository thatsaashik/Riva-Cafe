import React, { useCallback, useEffect, useState } from "react";
import { Plus, Edit2, Trash2, Check, X, Search } from "lucide-react";
import api from "../../api";
import { TableSkeleton } from "../../components/Skeleton";
import Pagination from "../../components/Pagination";

export default function CategoryMaster({
  refreshKey,
  onSyncCounts,
  onToast,
  onConfirm,
}) {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [data, setData] = useState({ items: [], total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  const [catName, setCatName] = useState("");
  const [catDesc, setCatDesc] = useState("");
  const [catOrder, setCatOrder] = useState(0);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const [editCatId, setEditCatId] = useState(null);
  const [editCatData, setEditCatData] = useState({
    name: "",
    description: "",
    sortOrder: 0,
  });

  useEffect(() => {
    const t = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = { page, limit };
      if (debouncedSearch.trim()) params.q = debouncedSearch.trim();
      const res = await api.get("/categories", { params });
      setData({
        items: Array.isArray(res.data?.items) ? res.data.items : [],
        total: res.data?.total || 0,
        totalPages: res.data?.totalPages || 1,
      });
    } catch (err) {
      onToast(err.response?.data?.message || "Could not load categories", "error");
    } finally {
      setLoading(false);
    }
  }, [page, limit, debouncedSearch, onToast]);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  function validateAdd() {
    const next = {};
    const name = catName.trim();
    const order = Number(catOrder);
    if (name.length < 2 || name.length > 60) {
      next.name = "Name must be 2–60 characters";
    }
    if (catDesc.trim().length > 160) {
      next.description = "Description max 160 characters";
    }
    if (!Number.isFinite(order) || order < 0 || order > 9999) {
      next.sortOrder = "Order must be 0–9999";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function addCategory(e) {
    e.preventDefault();
    if (!validateAdd()) return;
    setSubmitting(true);
    try {
      await api.post("/categories", {
        name: catName.trim(),
        description: catDesc.trim(),
        sortOrder: Math.floor(Number(catOrder) || 0),
      });
      setCatName("");
      setCatDesc("");
      setCatOrder(0);
      setErrors({});
      await Promise.all([load(), onSyncCounts?.()]);
      onToast("Category added to Category Master.", "success");
    } catch (err) {
      onToast(err.response?.data?.message || "Could not add category", "error");
    } finally {
      setSubmitting(false);
    }
  }

  async function saveCategory(id) {
    const name = editCatData.name.trim();
    if (name.length < 2 || name.length > 60) {
      return onToast("Category name must be 2–60 characters.", "error");
    }
    const order = Number(editCatData.sortOrder);
    if (!Number.isFinite(order) || order < 0 || order > 9999) {
      return onToast("Sort order must be 0–9999.", "error");
    }
    try {
      await api.patch(`/categories/${id}`, {
        name,
        description: editCatData.description.trim(),
        sortOrder: Math.floor(order),
      });
      setEditCatId(null);
      await load();
      onToast("Category updated.", "success");
    } catch (err) {
      onToast(err.response?.data?.message || "Could not update category", "error");
    }
  }

  async function toggleCategory(c) {
    try {
      await api.patch(`/categories/${c._id}`, { active: !c.active });
      await load();
      onToast(`Category ${!c.active ? "activated" : "deactivated"}.`, "info");
    } catch (err) {
      onToast(err.response?.data?.message || "Could not update status", "error");
    }
  }

  function deleteCategory(c) {
    onConfirm({
      title: "Delete Category",
      message: `Are you sure you want to delete "${c.name}"?`,
      confirmText: "Delete",
      onConfirm: async () => {
        try {
          await api.delete(`/categories/${c._id}`);
          await Promise.all([load(), onSyncCounts?.()]);
          onToast("Category deleted.", "success");
        } catch (err) {
          onToast(
            err.response?.data?.message || "Cannot delete category",
            "error"
          );
        }
      },
    });
  }

  return (
    <>
      <div className="panel">
        <h3>Add Category (Category Master)</h3>
        <form className="add-product" onSubmit={addCategory} noValidate>
          <label>
            Category Name
            <input
              className={errors.name ? "input-invalid" : ""}
              value={catName}
              onChange={(e) => {
                setCatName(e.target.value);
                if (errors.name) setErrors((p) => ({ ...p, name: "" }));
              }}
              placeholder="e.g. Hot Beverages"
            />
            {errors.name && <span className="field-error">{errors.name}</span>}
          </label>
          <label>
            Description
            <input
              className={errors.description ? "input-invalid" : ""}
              value={catDesc}
              onChange={(e) => {
                setCatDesc(e.target.value);
                if (errors.description)
                  setErrors((p) => ({ ...p, description: "" }));
              }}
              placeholder="Optional"
            />
            {errors.description && (
              <span className="field-error">{errors.description}</span>
            )}
          </label>
          <label>
            Sort Order
            <input
              type="number"
              min="0"
              max="9999"
              className={errors.sortOrder ? "input-invalid" : ""}
              value={catOrder}
              onChange={(e) => {
                setCatOrder(e.target.value);
                if (errors.sortOrder) setErrors((p) => ({ ...p, sortOrder: "" }));
              }}
            />
            {errors.sortOrder && (
              <span className="field-error">{errors.sortOrder}</span>
            )}
          </label>
          <button className="primary" disabled={submitting}>
            <Plus size={16} /> {submitting ? "Adding..." : "Add Category"}
          </button>
        </form>
      </div>

      <div className="panel">
        <div className="list-toolbar">
          <div className="panel-head" style={{ margin: 0 }}>
            <h3 style={{ margin: 0 }}>All Categories ({data.total})</h3>
          </div>
          <div className="search-input-wrap">
            <Search size={15} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search categories..."
            />
          </div>
        </div>

        {loading ? (
          <TableSkeleton rows={6} cols={5} />
        ) : (
          <>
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
                  {data.items.map((c) => (
                    <tr key={c._id}>
                      <td>
                        {editCatId === c._id ? (
                          <input
                            value={editCatData.name}
                            onChange={(e) =>
                              setEditCatData({
                                ...editCatData,
                                name: e.target.value,
                              })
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
                            min="0"
                            value={editCatData.sortOrder}
                            onChange={(e) =>
                              setEditCatData({
                                ...editCatData,
                                sortOrder: e.target.value,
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
              {!data.items.length && (
                <div className="empty">
                  {debouncedSearch
                    ? "No matching categories found."
                    : "No categories yet. Add your first category above."}
                </div>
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
