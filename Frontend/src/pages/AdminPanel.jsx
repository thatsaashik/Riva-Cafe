import React from "react";
import CategoryMaster from "./admin/CategoryMaster";
import MenuMaster from "./admin/MenuMaster";
import PriceMaster from "./admin/PriceMaster";
import { CafeSettings, OwnerSecurity } from "./admin/SettingsAndSecurity";

export default function AdminPanel({
  section = "categories",
  settings,
  refreshKey,
  onSyncCounts,
  onToast,
  onConfirm,
}) {
  const sym = settings?.currencySymbol || "₹";

  return (
    <section className="animate-fade-up">
      {section === "categories" && (
        <CategoryMaster
          refreshKey={refreshKey}
          onSyncCounts={onSyncCounts}
          onToast={onToast}
          onConfirm={onConfirm}
        />
      )}
      {section === "menu" && (
        <MenuMaster
          sym={sym}
          refreshKey={refreshKey}
          onSyncCounts={onSyncCounts}
          onToast={onToast}
          onConfirm={onConfirm}
        />
      )}
      {section === "prices" && (
        <PriceMaster
          sym={sym}
          refreshKey={refreshKey}
          onSyncCounts={onSyncCounts}
          onToast={onToast}
          onConfirm={onConfirm}
        />
      )}
      {section === "settings" && (
        <CafeSettings
          settings={settings}
          refreshKey={refreshKey}
          onSyncCounts={onSyncCounts}
          onToast={onToast}
        />
      )}
      {section === "security" && <OwnerSecurity onToast={onToast} />}
    </section>
  );
}
