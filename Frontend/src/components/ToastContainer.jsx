import React from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";

const ICONS = {
  success: <CheckCircle2 size={18} />,
  error: <AlertCircle size={18} />,
  info: <Info size={18} />,
};

export default function ToastContainer({ toasts, onDismiss }) {
  if (!toasts.length) return null;

  return (
    <div className="toast-container no-print" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`toast toast-${t.type || "info"}`}>
          <span className="toast-icon">{ICONS[t.type] || ICONS.info}</span>
          <div className="toast-body">
            {t.title && <strong>{t.title}</strong>}
            <span>{t.message}</span>
          </div>
          <button
            className="toast-close"
            onClick={() => onDismiss(t.id)}
            aria-label="Dismiss"
          >
            <X size={15} />
          </button>
          <div className="toast-progress" />
        </div>
      ))}
    </div>
  );
}
