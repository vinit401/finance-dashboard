import { COLORS } from "../data/constants";
export function catColor(cat) {
  const m = { Food: COLORS.food, Transport: COLORS.transport, Shopping: COLORS.shopping, Health: COLORS.health, Entertainment: COLORS.entertainment, Utilities: COLORS.utilities, Salary: COLORS.salary, Other: COLORS.other };
  return m[cat] || COLORS.other;
}

export function catIcon(cat) {
  const m = { Food: "🍽", Transport: "🚗", Shopping: "🛍", Health: "💊", Entertainment: "🎬", Utilities: "⚡", Salary: "💼", Other: "💰" };
  return m[cat] || "💰";
}

export function fmtINR(n) {
  const a = Math.abs(n);
  if (a >= 100000) return `₹${(a / 100000).toFixed(1)}L`;
  if (a >= 1000)   return `₹${(a / 1000).toFixed(1)}K`;
  return `₹${a.toLocaleString("en-IN")}`;
}
export function fmtFull(n) { return `₹${Math.abs(n).toLocaleString("en-IN")}`; }

