export default function Spark({ data, color }) {
  const W = 110, H = 36;
  const mn = Math.min(...data), mx = Math.max(...data), rng = mx - mn || 1;
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * (W - 8) + 4},${H - 4 - ((v - mn) / rng) * (H - 8)}`).join(" ");
  const lx = W - 4, ly = H - 4 - ((data[data.length - 1] - mn) / rng) * (H - 8);
  return (
    <svg width={W} height={H}>
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={lx} cy={ly} r="3" fill={color} />
    </svg>
  );
}

