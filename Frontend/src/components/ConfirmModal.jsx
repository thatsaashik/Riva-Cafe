import React from "react";
import { AlertTriangle, X } from "lucide-react";

export default function ConfirmModal({
  open,
  title = "Confirm Action",
  message = "Are you sure you want to proceed?",
  confirmText = "Confirm",
  cancelText = "Cancel",
  danger = true,
  onConfirm,
  onCancel,
}) {
  if (!open) return null;

  return (
    <div className="modal-backdrop animate-fade" onClick={onCancel}>
      <div
        className="confirm-modal animate-pop"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="confirm-head">
          <div className={`confirm-icon ${danger ? "danger" : ""}`}>
            <AlertTriangle size={22} />
          </div>
          <button className="icon-btn" onClick={onCancel} aria-label="Close">
            <X size={16} />
          </button>
        </div>
        <h3>{title}</h3>
        <p className="muted">{message}</p>
        <div className="confirm-actions">
          <button className="outline" onClick={onCancel}>
            {cancelText}
          </button>
          <button
            className={danger ? "btn-danger" : "primary"}
            onClick={onConfirm}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}
