import { COLORS } from "../data/constants";

export default function BarChart({ data, dark }) {
  const H = 160, bw = 16, gap = 6, gw = bw * 2 + gap, sp = 20;
  const maxV = Math.max(...data.flatMap(d => [d.income, d.expense]));
  const TW = data.length * (gw + sp);
  const grid = dark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)";
  const lbl  = dark ? "#64748b" : "#94a3b8";
  return (
    <svg width="100%" viewBox={`0 0 ${TW} ${H + 28}`} style={{ overflow: "visible" }}>
      {[0, 0.5, 1].map((t, i) => <line key={i} x1={0} y1={H - t * H} x2={TW} y2={H - t * H} stroke={grid} strokeWidth="1" />)}
      {data.map((d, i) => {
        const x = i * (gw + sp) + sp / 2;
        const ih = (d.income / maxV) * H, eh = (d.expense / maxV) * H;
        return (
          <g key={i}>
            <rect x={x}          y={H - ih} width={bw} height={ih} rx="4" fill={COLORS.income}  opacity="0.85" />
            <rect x={x + bw + gap} y={H - eh} width={bw} height={eh} rx="4" fill={COLORS.expense} opacity="0.85" />
            <text x={x + bw + gap / 2 - 1} y={H + 18} textAnchor="middle" fontSize="11" fill={lbl} fontFamily="DM Sans,sans-serif">{d.month}</text>
          </g>
        );
      })}
    </svg>
  );
}

