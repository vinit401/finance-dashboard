export default function BudgetMeter({ category, budget, spent, color, dark }) {
  const pct = Math.min((spent / budget) * 100, 100);
  const over = spent > budget;
  const D = { text: dark ? "#f1f5f9" : "#1e293b", muted: dark ? "#64748b" : "#94a3b8", surf2: dark ? "#162032" : "#f8fafc", border: dark ? "rgba(255,255,255,0.07)" : "rgba(99,102,241,0.12)" };
  return (
    <div style={{ background: D.surf2, borderRadius: 12, padding: "14px 16px", border: `1px solid ${over ? "rgba(244,63,94,0.3)" : D.border}`, transition: "border 0.3s" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: D.text, display: "flex", alignItems: "center", gap: 6 }}>
          <span style={{ width: 8, height: 8, borderRadius: 2, background: color, display: "inline-block" }} />{category}
        </span>
        <span style={{ fontSize: 11, color: over ? "#f43f5e" : D.muted, fontWeight: 600 }}>
          {over ? "⚠️ Over budget!" : `₹${(budget - spent).toLocaleString("en-IN")} left`}
        </span>
      </div>
      <div style={{ height: 8, background: dark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.06)", borderRadius: 4, overflow: "hidden", marginBottom: 6 }}>
        <div style={{
          height: "100%", width: `${pct}%`,
          background: over ? "#f43f5e" : pct > 80 ? "#f59e0b" : color,
          borderRadius: 4, transition: "width 0.8s cubic-bezier(0.34,1.56,0.64,1), background 0.3s",
          animation: over ? "pulse 1.5s ease infinite" : "none",
        }} />
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: D.muted }}>
        <span>Spent: <b style={{ color: over ? "#f43f5e" : D.text }}>₹{spent.toLocaleString("en-IN")}</b></span>
        <span>Budget: <b style={{ color: D.text }}>₹{budget.toLocaleString("en-IN")}</b></span>
      </div>
    </div>
  );
}

