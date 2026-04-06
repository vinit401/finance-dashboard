export default function Donut({ data, dark }) {
  const cx = 75, cy = 75, R = 62, r = 38;
  const total = data.reduce((s, d) => s + d.value, 0);
  let ang = -Math.PI / 2;
  const slices = data.map(d => {
    const sweep = (d.value / total) * 2 * Math.PI;
    const x1 = cx + R * Math.cos(ang), y1 = cy + R * Math.sin(ang);
    ang += sweep;
    const x2 = cx + R * Math.cos(ang), y2 = cy + R * Math.sin(ang);
    const ix1 = cx + r * Math.cos(ang - sweep), iy1 = cy + r * Math.sin(ang - sweep);
    const ix2 = cx + r * Math.cos(ang), iy2 = cy + r * Math.sin(ang);
    const lg = sweep > Math.PI ? 1 : 0;
    return { path: `M${x1} ${y1}A${R} ${R} 0 ${lg} 1 ${x2} ${y2}L${ix2} ${iy2}A${r} ${r} 0 ${lg} 0 ${ix1} ${iy1}Z`, color: d.color };
  });
  return (
    <svg width="150" height="150" viewBox="0 0 150 150">
      {slices.map((s, i) => <path key={i} d={s.path} fill={s.color} stroke={dark ? "#1e293b" : "#fff"} strokeWidth="2" opacity="0.9" />)}
      <text x={cx} y={cy - 4}  textAnchor="middle" fontSize="12" fontWeight="600" fill={dark ? "#e2e8f0" : "#1e293b"} fontFamily="DM Sans,sans-serif">Spend</text>
      <text x={cx} y={cy + 12} textAnchor="middle" fontSize="10"                 fill={dark ? "#64748b" : "#94a3b8"}  fontFamily="DM Sans,sans-serif">by category</text>
    </svg>
  );
}

