export default function ToastContainer({ toasts }) {
  return (
    <div style={{ position: "fixed", bottom: 24, right: 24, zIndex: 9999, display: "flex", flexDirection: "column", gap: 10, pointerEvents: "none" }}>
      {toasts.map(t => (
        <div key={t.id} style={{
          background: t.type === "success" ? "#10b981" : t.type === "error" ? "#f43f5e" : t.type === "warn" ? "#f59e0b" : "#6366f1",
          color: "#fff", padding: "12px 20px", borderRadius: 12, fontSize: 13, fontWeight: 600,
          boxShadow: "0 8px 32px rgba(0,0,0,0.25)", display: "flex", alignItems: "center", gap: 10,
          animation: "toastIn 0.35s cubic-bezier(0.34,1.56,0.64,1) both",
          minWidth: 220, maxWidth: 320,
        }}>
          <span style={{ fontSize: 16 }}>{t.type === "success" ? "✅" : t.type === "error" ? "❌" : t.type === "warn" ? "⚠️" : "💡"}</span>
          {t.msg}
        </div>
      ))}
    </div>
  );
}

