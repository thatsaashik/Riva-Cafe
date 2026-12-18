import React, { useEffect, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import api from "../../api";
import { FormSkeleton } from "../../components/Skeleton";

export function CafeSettings({ settings, refreshKey, onSyncCounts, onToast }) {
  const [loading, setLoading] = useState(!settings);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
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

  function applySettingsDoc(doc) {
    if (!doc) return;
    setCfg({
      cafeName: doc.cafeName || "",
      tagline: doc.tagline || "",
      address: doc.address || "",
      phone: doc.phone || "",
      gstNumber: doc.gstNumber || "",
      defaultTaxRate: doc.defaultTaxRate ?? 0,
      currencySymbol: doc.currencySymbol || "₹",
      paymentMethodsText: (
        doc.paymentMethods || ["Cash", "UPI", "Card", "Other"]
      ).join(", "),
      receiptFooter: doc.receiptFooter || "",
    });
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get("/settings")
      .then((res) => {
        if (active) applySettingsDoc(res.data);
      })
      .catch(() => {
        if (active && settings) applySettingsDoc(settings);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshKey]);

  function validate() {
    const next = {};
    const name = cfg.cafeName.trim();
    const phone = cfg.phone.trim();
    const tax = Number(cfg.defaultTaxRate);
    const sym = cfg.currencySymbol.trim();
    const methods = cfg.paymentMethodsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    if (name.length < 2 || name.length > 80) {
      next.cafeName = "Cafe name must be 2–80 characters";
    }
    if (phone && !/^[+\d\s()-]{7,20}$/.test(phone)) {
      next.phone = "Enter a valid phone number (7–20 digits/symbols)";
    }
    if (!Number.isFinite(tax) || tax < 0 || tax > 100) {
      next.defaultTaxRate = "Tax rate must be 0–100%";
    }
    if (!sym || sym.length > 5) {
      next.currencySymbol = "Currency symbol must be 1–5 characters";
    }
    if (!methods.length) {
      next.paymentMethodsText = "Add at least one payment method";
    }
    setErrors(next);
    return Object.keys(next).length === 0 ? methods : null;
  }

  async function saveSettings(e) {
    e.preventDefault();
    const paymentMethods = validate();
    if (!paymentMethods) return;
    setSaving(true);
    try {
      await api.put("/settings", {
        cafeName: cfg.cafeName.trim(),
        tagline: cfg.tagline.trim(),
        address: cfg.address.trim(),
        phone: cfg.phone.trim(),
        gstNumber: cfg.gstNumber.trim(),
        defaultTaxRate: Number(cfg.defaultTaxRate) || 0,
        currencySymbol: cfg.currencySymbol.trim(),
        paymentMethods,
        receiptFooter: cfg.receiptFooter.trim(),
      });
      await onSyncCounts?.();
      onToast("Cafe settings saved.", "success");
    } catch (err) {
      onToast(err.response?.data?.message || "Could not save settings", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="panel">
      <h3>Cafe & Bill Settings (Saved in MongoDB)</h3>
      {loading ? (
        <FormSkeleton fields={8} />
      ) : (
        <form onSubmit={saveSettings} noValidate>
          <div className="form-grid">
            <label>
              Cafe Name
              <input
                className={errors.cafeName ? "input-invalid" : ""}
                value={cfg.cafeName}
                onChange={(e) => {
                  setCfg({ ...cfg, cafeName: e.target.value });
                  if (errors.cafeName) setErrors((p) => ({ ...p, cafeName: "" }));
                }}
              />
              {errors.cafeName && (
                <span className="field-error">{errors.cafeName}</span>
              )}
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
                className={errors.phone ? "input-invalid" : ""}
                value={cfg.phone}
                onChange={(e) => {
                  setCfg({ ...cfg, phone: e.target.value });
                  if (errors.phone) setErrors((p) => ({ ...p, phone: "" }));
                }}
              />
              {errors.phone && <span className="field-error">{errors.phone}</span>}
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
                max="100"
                step="0.1"
                className={errors.defaultTaxRate ? "input-invalid" : ""}
                value={cfg.defaultTaxRate}
                onChange={(e) => {
                  setCfg({ ...cfg, defaultTaxRate: e.target.value });
                  if (errors.defaultTaxRate)
                    setErrors((p) => ({ ...p, defaultTaxRate: "" }));
                }}
              />
              {errors.defaultTaxRate && (
                <span className="field-error">{errors.defaultTaxRate}</span>
              )}
            </label>
            <label>
              Currency Symbol
              <input
                maxLength={5}
                className={errors.currencySymbol ? "input-invalid" : ""}
                value={cfg.currencySymbol}
                onChange={(e) => {
                  setCfg({ ...cfg, currencySymbol: e.target.value });
                  if (errors.currencySymbol)
                    setErrors((p) => ({ ...p, currencySymbol: "" }));
                }}
              />
              {errors.currencySymbol && (
                <span className="field-error">{errors.currencySymbol}</span>
              )}
            </label>
            <label>
              Payment Methods (comma-separated)
              <input
                className={errors.paymentMethodsText ? "input-invalid" : ""}
                value={cfg.paymentMethodsText}
                onChange={(e) => {
                  setCfg({ ...cfg, paymentMethodsText: e.target.value });
                  if (errors.paymentMethodsText)
                    setErrors((p) => ({ ...p, paymentMethodsText: "" }));
                }}
              />
              {errors.paymentMethodsText && (
                <span className="field-error">{errors.paymentMethodsText}</span>
              )}
            </label>
          </div>
          <label style={{ marginBottom: 14 }}>
            Receipt Footer Message
            <input
              value={cfg.receiptFooter}
              onChange={(e) => setCfg({ ...cfg, receiptFooter: e.target.value })}
            />
          </label>
          <button className="primary" disabled={saving}>
            {saving ? "Saving..." : "Save Settings"}
          </button>
        </form>
      )}
    </div>
  );
}

export function OwnerSecurity({ onToast }) {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurr, setShowCurr] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  function validate() {
    const next = {};
    if (!currentPassword) next.currentPassword = "Enter your current password";
    if (newPassword.length < 6 || newPassword.length > 72) {
      next.newPassword = "New password must be 6–72 characters";
    } else if (newPassword === currentPassword) {
      next.newPassword = "New password must differ from current password";
    }
    if (confirmPassword !== newPassword) {
      next.confirmPassword = "Passwords do not match";
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function changePassword(e) {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      const { data } = await api.put("/auth/password", {
        currentPassword,
        newPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setErrors({});
      onToast(data.message || "Password updated.", "success");
    } catch (err) {
      onToast(err.response?.data?.message || "Could not update password", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="panel" style={{ maxWidth: 480 }}>
      <h3>Change Owner Password</h3>
      <form onSubmit={changePassword} noValidate>
        <label style={{ marginBottom: 12 }}>
          Current Password
          <div className="password-field">
            <input
              type={showCurr ? "text" : "password"}
              className={errors.currentPassword ? "input-invalid" : ""}
              value={currentPassword}
              onChange={(e) => {
                setCurrentPassword(e.target.value);
                if (errors.currentPassword)
                  setErrors((p) => ({ ...p, currentPassword: "" }));
              }}
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowCurr((v) => !v)}
              aria-label={showCurr ? "Hide password" : "Show password"}
            >
              {showCurr ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {errors.currentPassword && (
            <span className="field-error">{errors.currentPassword}</span>
          )}
        </label>

        <label style={{ marginBottom: 12 }}>
          New Password (min 6 chars)
          <div className="password-field">
            <input
              type={showNew ? "text" : "password"}
              className={errors.newPassword ? "input-invalid" : ""}
              value={newPassword}
              onChange={(e) => {
                setNewPassword(e.target.value);
                if (errors.newPassword)
                  setErrors((p) => ({ ...p, newPassword: "" }));
              }}
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowNew((v) => !v)}
              aria-label={showNew ? "Hide password" : "Show password"}
            >
              {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {errors.newPassword && (
            <span className="field-error">{errors.newPassword}</span>
          )}
        </label>

        <label style={{ marginBottom: 14 }}>
          Confirm New Password
          <input
            type={showNew ? "text" : "password"}
            className={errors.confirmPassword ? "input-invalid" : ""}
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              if (errors.confirmPassword)
                setErrors((p) => ({ ...p, confirmPassword: "" }));
            }}
          />
          {errors.confirmPassword && (
            <span className="field-error">{errors.confirmPassword}</span>
          )}
        </label>

        <button className="primary" disabled={saving}>
          {saving ? "Updating..." : "Update Password"}
        </button>
      </form>
    </div>
  );
}
