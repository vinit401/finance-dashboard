import { useRef, useEffect } from "react";
export default function StatsTicker({ items, dark }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let pos = 0;
    const speed = 0.4;
    const tick = () => {
      pos -= speed;
      if (Math.abs(pos) >= el.scrollWidth / 2) pos = 0;
      el.style.transform = `translateX(${pos}px)`;
      requestAnimationFrame(tick);
    };
    const raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [items]);
  const doubled = [...items, ...items];
  return (
    <div style={{ background: dark ? "rgba(99,102,241,0.08)" : "rgba(99,102,241,0.06)", borderBottom: `1px solid ${dark ? "rgba(99,102,241,0.15)" : "rgba(99,102,241,0.1)"}`, overflow: "hidden", height: 32, display: "flex", alignItems: "center" }}>
      <div ref={ref} style={{ display: "flex", gap: 0, whiteSpace: "nowrap", willChange: "transform" }}>
        {doubled.map((item, i) => (
          <span key={i} style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "0 28px", fontSize: 12, color: dark ? "#94a3b8" : "#64748b", borderRight: `1px solid ${dark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)"}` }}>
            <span style={{ color: item.color, fontWeight: 700 }}>{item.icon}</span>
            <span style={{ fontWeight: 500, color: dark ? "#cbd5e1" : "#475569" }}>{item.label}:</span>
            <span style={{ fontFamily: "DM Mono,monospace", color: item.color, fontWeight: 600 }}>{item.value}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

