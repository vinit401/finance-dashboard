import { useState, useEffect, useRef, useCallback } from "react";
import { COLORS, CATEGORIES } from "./data/constants";
import { INITIAL_TRANSACTIONS, MONTHLY_DATA } from "./data/transactions";
import { catColor, catIcon, fmtINR, fmtFull } from "./utils/helpers";

import Counter from "./components/Counter";
import Spark from "./components/Spark";
import BarChart from "./components/BarChart";
import Donut from "./components/Donut";
import ToastContainer from "./components/ToastContainer";
import Confetti from "./components/Confetti";
import BudgetMeter from "./components/BudgetMeter";
import StatsTicker from "./components/StatsTicker";

export default function FinanceDashboard() {
  const [dark,         setDark]         = useState(false);
  const [role,         setRole]         = useState("Admin");
  const [tab,          setTab]          = useState("dashboard");
  const [transactions, setTransactions] = useState(INITIAL_TRANSACTIONS);
  const [search,       setSearch]       = useState("");
  const [filterType,   setFilterType]   = useState("all");
  const [filterCat,    setFilterCat]    = useState("all");
  const [sortBy,       setSortBy]       = useState("date-desc");
  const [modal,        setModal]        = useState(false);
  const [editId,       setEditId]       = useState(null);
  const [form,         setForm]         = useState({ desc: "", amount: "", category: "Food", type: "expense", date: new Date().toISOString().slice(0, 10) });
  const [formErr,      setFormErr]      = useState("");
  // New features
  const [toasts,       setToasts]       = useState([]);
  const [confetti,     setConfetti]     = useState(false);
  const [budgetTab,    setBudgetTab]    = useState(false);
  const [budgets,      setBudgets]      = useState({ Food: 5000, Transport: 4000, Shopping: 8000, Health: 3000, Entertainment: 2000, Utilities: 3000 });
  const [editBudget,   setEditBudget]   = useState(null);
  const toastRef = useRef(0);

  const pushToast = useCallback((msg, type = "success") => {
    const id = ++toastRef.current;
    setToasts(prev => [...prev, { id, msg, type }]);
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 3000);
  }, []);

  // Persist
  useEffect(() => { try { const s = localStorage.getItem("fd_dark"); if (s) setDark(s === "1"); } catch {} }, []);
  useEffect(() => { try { localStorage.setItem("fd_dark", dark ? "1" : "0"); } catch {} }, [dark]);
  useEffect(() => {
    try { const s = localStorage.getItem("fd_tx"); if (s) { const parsed = JSON.parse(s); if (Array.isArray(parsed) && parsed.length) setTransactions(parsed); } } catch {}
  }, []);
  useEffect(() => { try { localStorage.setItem("fd_tx", JSON.stringify(transactions)); } catch {} }, [transactions]);

  // ── Derived ───────────────────────────────────────────────────────────────
  const totalIncome  = transactions.filter(t => t.type === "income").reduce((s, t) => s + t.amount, 0);
  const totalExpense = transactions.filter(t => t.type === "expense").reduce((s, t) => s + Math.abs(t.amount), 0);
  const balance      = totalIncome - totalExpense;
  const savingsRate  = totalIncome > 0 ? ((balance / totalIncome) * 100).toFixed(1) : "0.0";

  const catSpend = CATEGORIES
    .map(cat => ({ label: cat, color: catColor(cat), value: transactions.filter(t => t.category === cat && t.type === "expense").reduce((s, t) => s + Math.abs(t.amount), 0) }))
    .filter(d => d.value > 0)
    .sort((a, b) => b.value - a.value);

  const topCat = catSpend[0];

  // ── Filtered / sorted list ────────────────────────────────────────────────
  const filtered = transactions
    .filter(t => {
      if (filterType !== "all" && t.type !== filterType) return false;
      if (filterCat  !== "all" && t.category !== filterCat) return false;
      if (search.trim() && !t.desc.toLowerCase().includes(search.toLowerCase()) && !t.category.toLowerCase().includes(search.toLowerCase())) return false;
      return true;
    })
    .sort((a, b) => {
      if (sortBy === "date-desc") return new Date(b.date) - new Date(a.date);
      if (sortBy === "date-asc")  return new Date(a.date) - new Date(b.date);
      if (sortBy === "amt-desc")  return Math.abs(b.amount) - Math.abs(a.amount);
      if (sortBy === "amt-asc")   return Math.abs(a.amount) - Math.abs(b.amount);
      return 0;
    });

  // ── CRUD ──────────────────────────────────────────────────────────────────
  function openAdd() {
    setEditId(null);
    setForm({ desc: "", amount: "", category: "Food", type: "expense", date: new Date().toISOString().slice(0, 10) });
    setFormErr("");
    setModal(true);
  }

  function openEdit(tx) {
    setEditId(tx.id);
    setForm({ desc: tx.desc, amount: String(Math.abs(tx.amount)), category: tx.category, type: tx.type, date: tx.date });
    setFormErr("");
    setModal(true);
  }

  function deleteTx(id) {
    setTransactions(prev => prev.filter(t => t.id !== id));
    pushToast("Transaction deleted", "error");
  }

  function saveForm() {
    const descTrimmed = form.desc.trim();
    if (!descTrimmed)                                                   { setFormErr("Description is required.");              return; }
    if (!form.amount || isNaN(Number(form.amount)) || Number(form.amount) <= 0) { setFormErr("Enter a valid amount greater than 0."); return; }
    if (!form.date)                                                     { setFormErr("Date is required.");                     return; }

    const amt = form.type === "expense" ? -Math.abs(Number(form.amount)) : Math.abs(Number(form.amount));

    if (editId !== null) {
      setTransactions(prev =>
        prev.map(t => t.id === editId
          ? { ...t, desc: descTrimmed, amount: amt, category: form.category, type: form.type, date: form.date }
          : t
        )
      );
      pushToast("Transaction updated ✏️", "info");
    } else {
      setTransactions(prev => [{ id: Date.now(), desc: descTrimmed, amount: amt, category: form.category, type: form.type, date: form.date }, ...prev]);
      if (form.type === "income") {
        pushToast("Income added! 💰 Great going!", "success");
        setConfetti(true);
        setTimeout(() => setConfetti(false), 3500);
      } else {
        pushToast("Expense recorded 📝", "warn");
      }
    }
    setModal(false);
    setFormErr("");
  }

  function exportCSV() {
    const rows = [["Date", "Description", "Category", "Type", "Amount"], ...transactions.map(t => [t.date, `"${t.desc}"`, t.category, t.type, t.amount])];
    const blob = new Blob([rows.map(r => r.join(",")).join("\n")], { type: "text/csv" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = "transactions.csv"; a.click();
  }

  // ── Theme tokens ──────────────────────────────────────────────────────────
  const D = {
    bg:      dark ? "#0f172a" : "#eef2ff",
    surface: dark ? "#1e293b" : "#ffffff",
    surf2:   dark ? "#162032" : "#f8fafc",
    border:  dark ? "rgba(255,255,255,0.07)" : "rgba(99,102,241,0.12)",
    text:    dark ? "#f1f5f9" : "#1e293b",
    muted:   dark ? "#64748b" : "#94a3b8",
    hover:   dark ? "#253347" : "#eef2ff",
  };

  const card = { background: D.surface, borderRadius: 16, border: `1px solid ${D.border}`, padding: "20px 22px", transition: "all 0.3s ease", boxShadow: dark ? "0 4px 24px rgba(0,0,0,0.35)" : "0 2px 16px rgba(99,102,241,0.07)" };
  const inputSx = { background: D.surf2, border: `1px solid ${D.border}`, borderRadius: 10, padding: "10px 14px", color: D.text, fontSize: 14, outline: "none", width: "100%", fontFamily: "inherit", transition: "border 0.2s" };
  const selectSx = { ...inputSx, cursor: "pointer", WebkitAppearance: "auto" };

  return (
    <div style={{ minHeight: "100vh", background: D.bg, color: D.text, fontFamily: "'DM Sans','Segoe UI',sans-serif", transition: "background 0.4s, color 0.3s" }}>
      <Confetti active={confetti} />
      <ToastContainer toasts={toasts} />
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=DM+Mono:wght@400;500&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 4px; height: 4px; }
        ::-webkit-scrollbar-thumb { background: rgba(99,102,241,0.3); border-radius: 4px; }
        .hov-card:hover { transform: translateY(-3px) !important; box-shadow: 0 12px 40px rgba(99,102,241,0.18) !important; }
        .hov-row:hover  { background: ${D.hover} !important; border-radius: 10px; }
        .btn-p { background:#6366f1; color:#fff; border:none; padding:10px 20px; border-radius:10px; font-size:14px; font-weight:600; cursor:pointer; transition:all 0.2s; font-family:inherit; }
        .btn-p:hover { background:#4f46e5; transform:translateY(-1px); box-shadow:0 4px 16px rgba(99,102,241,0.4); }
        .btn-p:active { transform:scale(0.97); }
        .btn-g { background:transparent; border:1px solid ${D.border}; padding:9px 16px; border-radius:9px; font-size:13px; font-weight:500; cursor:pointer; font-family:inherit; color:${D.muted}; transition:all 0.2s; }
        .btn-g:hover { background:${D.hover}; }
        .tab-btn { background:none; border:none; cursor:pointer; font-family:inherit; font-size:14px; font-weight:500; padding:7px 14px; border-radius:8px; transition:all 0.2s; white-space:nowrap; }
        @keyframes fadeUp  { from{opacity:0;transform:translateY(14px)} to{opacity:1;transform:translateY(0)} }
        @keyframes scIn    { from{opacity:0;transform:scale(0.94)}       to{opacity:1;transform:scale(1)} }
        @keyframes toastIn { from{opacity:0;transform:translateX(60px)}  to{opacity:1;transform:translateX(0)} }
        @keyframes pulse   { 0%,100%{opacity:1} 50%{opacity:0.5} }
        @keyframes ring    { 0%{transform:scale(1);opacity:0.6} 100%{transform:scale(1.5);opacity:0} }
        .fade-up { animation:fadeUp 0.4s ease both; }
        .sc-in   { animation:scIn  0.28s ease both; }
        .ring-anim::after { content:''; position:absolute; inset:-4px; border-radius:20px; border:2px solid #f43f5e; animation:ring 1.5s ease-out infinite; }
        @media(max-width:768px){
          .g4{grid-template-columns:1fr 1fr !important;}
          .g2{grid-template-columns:1fr !important;}
          .hide-m{display:none !important;}
        }
        @media(max-width:480px){ .g4{grid-template-columns:1fr !important;} }
      `}</style>

      {/* ── HEADER ─────────────────────────────────────────────────────────── */}
      <header style={{ background: D.surface, borderBottom: `1px solid ${D.border}`, padding: "0 22px", display: "flex", alignItems: "center", justifyContent: "space-between", height: 60, position: "sticky", top: 0, zIndex: 100, backdropFilter: "blur(14px)", transition: "background 0.4s" }}>

        {/* Logo */}
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ width: 34, height: 34, borderRadius: 10, background: "linear-gradient(135deg,#6366f1,#8b5cf6)", display: "flex", alignItems: "center", justifyContent: "center", boxShadow: "0 4px 14px rgba(99,102,241,0.45)", fontSize: 17 }}>💳</div>
          <span style={{ fontSize: 17, fontWeight: 700, letterSpacing: "-0.02em" }}>FinFlow</span>
        </div>

        {/* Nav */}
        <nav style={{ display: "flex", gap: 4 }}>
          {[{ id: "dashboard", label: "⊞ Overview" }, { id: "transactions", label: "↕ Transactions" }, { id: "insights", label: "◈ Insights" }, { id: "budget", label: "🎯 Budget" }].map(({ id, label }) => (
            <button key={id} className="tab-btn" onClick={() => setTab(id)} style={{ color: tab === id ? "#6366f1" : D.muted, background: tab === id ? (dark ? "rgba(99,102,241,0.15)" : "rgba(99,102,241,0.09)") : "transparent" }}>
              {label}
            </button>
          ))}
        </nav>

        {/* Right */}
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {/* Role selector */}
          <select value={role} onChange={e => setRole(e.target.value)} style={{ ...selectSx, width: "auto", padding: "6px 12px", fontSize: 13, fontWeight: 600 }}>
            <option value="Admin">👑 Admin</option>
            <option value="Viewer">👁 Viewer</option>
          </select>

          {/* Dark mode toggle — plain <div> so no nested interactive element bug */}
          <div
            role="switch"
            aria-checked={dark}
            aria-label="Toggle dark mode"
            onClick={() => setDark(d => !d)}
            style={{
              width: 50, height: 28, borderRadius: 14,
              background: dark ? "#6366f1" : "#cbd5e1",
              cursor: "pointer", position: "relative",
              transition: "background 0.35s",
              flexShrink: 0, userSelect: "none",
              border: `2px solid ${dark ? "rgba(99,102,241,0.6)" : "rgba(0,0,0,0.1)"}`,
            }}
          >
            <div style={{
              position: "absolute", top: 3, left: dark ? 22 : 3,
              width: 18, height: 18, borderRadius: "50%",
              background: "#fff",
              transition: "left 0.3s cubic-bezier(0.34,1.56,0.64,1)",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 11, lineHeight: 1, pointerEvents: "none",
            }}>
              {dark ? "🌙" : "☀️"}
            </div>
          </div>
        </div>
      </header>

      {/* Viewer banner */}
      {role === "Viewer" && (
        <div style={{ background: dark ? "rgba(245,158,11,0.1)" : "#fef9c3", borderBottom: "1px solid rgba(245,158,11,0.25)", padding: "7px 22px", textAlign: "center", fontSize: 13, color: "#b45309", fontWeight: 500 }}>
          👁 Viewer Mode — read only. Switch to Admin to add or edit transactions.
        </div>
      )}

      {/* Stats Ticker */}
      <StatsTicker dark={dark} items={[
        { icon: "💰", label: "Balance",      value: fmtINR(balance),      color: "#6366f1" },
        { icon: "↑",  label: "Income",       value: fmtINR(totalIncome),  color: "#10b981" },
        { icon: "↓",  label: "Expenses",     value: fmtINR(totalExpense), color: "#f43f5e" },
        { icon: "📊", label: "Savings Rate", value: `${savingsRate}%`,    color: "#f59e0b" },
        { icon: "🏆", label: "Top Category", value: topCat?.label || "—", color: topCat ? catColor(topCat.label) : "#94a3b8" },
        { icon: "💳", label: "Transactions", value: String(transactions.length), color: "#8b5cf6" },
        { icon: "📅", label: "Avg Daily",    value: fmtINR(Math.round(totalExpense / 30)), color: "#3b82f6" },
      ]} />

      {/* ── MAIN ───────────────────────────────────────────────────────────── */}
      <main style={{ maxWidth: 1280, margin: "0 auto", padding: "24px 22px" }}>

        {/* ════ DASHBOARD ════ */}
        {tab === "dashboard" && (
          <div className="fade-up">
            {/* Summary cards */}
            <div className="g4" style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: 14, marginBottom: 20 }}>
              {[
                { label: "Total Balance",  val: balance,            pre: "₹", suf: "",   col: "#6366f1", spark: [61,63,58,71,68, balance / 1000], ring: balance < 20000 },
                { label: "Total Income",   val: totalIncome,        pre: "₹", suf: "",   col: "#10b981", spark: [82,85,85,97,85, totalIncome / 1000], ring: false },
                { label: "Total Expenses", val: totalExpense,       pre: "₹", suf: "",   col: "#f43f5e", spark: [22,28,31,25,26, totalExpense / 1000], ring: false },
                { label: "Savings Rate",   val: Number(savingsRate), pre: "", suf: "%",  col: "#f59e0b", spark: [27,30,21,31,29, Number(savingsRate)], ring: false },
              ].map((c, i) => (
                <div key={i} className={`hov-card${c.ring ? " ring-anim" : ""}`} style={{ ...card, position: "relative", animationDelay: `${i * 0.07}s`, animation: "fadeUp 0.45s ease both" }}>
                  <div style={{ fontSize: 11, color: D.muted, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.07em", marginBottom: 6 }}>{c.label}</div>
                  <div style={{ fontSize: 22, fontWeight: 700, color: c.col, letterSpacing: "-0.02em", marginBottom: 10 }}>
                    <Counter to={c.val} prefix={c.pre} suffix={c.suf} />
                  </div>
                  <Spark data={c.spark} color={c.col} />
                </div>
              ))}
            </div>

            {/* Charts */}
            <div className="g2" style={{ display: "grid", gridTemplateColumns: "1.6fr 1fr", gap: 14, marginBottom: 20 }}>
              <div style={card}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                  <div>
                    <div style={{ fontSize: 15, fontWeight: 700 }}>Monthly Overview</div>
                    <div style={{ fontSize: 12, color: D.muted }}>Income vs Expenses — 6 months</div>
                  </div>
                  <div style={{ display: "flex", gap: 14, fontSize: 12, color: D.muted }}>
                    {[["#10b981","Income"],["#f43f5e","Expenses"]].map(([col,lbl]) => (
                      <span key={lbl} style={{ display: "flex", alignItems: "center", gap: 5 }}>
                        <span style={{ width: 10, height: 10, borderRadius: 2, background: col, display: "inline-block" }} />{lbl}
                      </span>
                    ))}
                  </div>
                </div>
                <div style={{ overflowX: "auto" }}><BarChart data={MONTHLY_DATA} dark={dark} /></div>
              </div>

              <div style={card}>
                <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 4 }}>Spending Breakdown</div>
                <div style={{ fontSize: 12, color: D.muted, marginBottom: 14 }}>By category</div>
                <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                  <Donut data={catSpend} dark={dark} />
                  <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 7 }}>
                    {catSpend.slice(0, 6).map((d, i) => {
                      const tot = catSpend.reduce((s, x) => s + x.value, 0);
                      return (
                        <div key={i} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <div style={{ width: 8, height: 8, borderRadius: 2, background: d.color, flexShrink: 0 }} />
                          <div style={{ flex: 1, fontSize: 12, color: D.muted, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{d.label}</div>
                          <div style={{ fontSize: 12, fontWeight: 600 }}>{((d.value / tot) * 100).toFixed(0)}%</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Recent */}
            <div style={card}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                <div style={{ fontSize: 15, fontWeight: 700 }}>Recent Transactions</div>
                <button className="btn-g" onClick={() => setTab("transactions")}>View all →</button>
              </div>
              {transactions.slice(0, 6).map((tx, i) => (
                <div key={tx.id} className="hov-row" style={{ display: "flex", alignItems: "center", padding: "9px 10px", transition: "background 0.2s", marginBottom: 2 }}>
                  <div style={{ width: 36, height: 36, borderRadius: 10, background: `${catColor(tx.category)}18`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16, marginRight: 12, flexShrink: 0 }}>{catIcon(tx.category)}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 600 }}>{tx.desc}</div>
                    <div style={{ fontSize: 11, color: D.muted }}>{tx.category} · {tx.date}</div>
                  </div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: tx.type === "income" ? COLORS.income : COLORS.expense }}>
                    {tx.type === "income" ? "+" : ""}{fmtFull(tx.amount)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ════ TRANSACTIONS ════ */}
        {tab === "transactions" && (
          <div className="fade-up">
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", marginBottom: 16 }}>
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="🔍 Search transactions…" style={{ ...inputSx, flex: "1 1 160px" }} />
              <select value={filterType} onChange={e => setFilterType(e.target.value)} style={{ ...selectSx, width: "auto" }}>
                <option value="all">All Types</option>
                <option value="income">Income</option>
                <option value="expense">Expense</option>
              </select>
              <select value={filterCat} onChange={e => setFilterCat(e.target.value)} style={{ ...selectSx, width: "auto" }}>
                <option value="all">All Categories</option>
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
              <select value={sortBy} onChange={e => setSortBy(e.target.value)} style={{ ...selectSx, width: "auto" }}>
                <option value="date-desc">Newest First</option>
                <option value="date-asc">Oldest First</option>
                <option value="amt-desc">Highest Amount</option>
                <option value="amt-asc">Lowest Amount</option>
              </select>
              <div style={{ marginLeft: "auto", display: "flex", gap: 8 }}>
                <button className="btn-g" onClick={exportCSV}>↓ CSV</button>
                {role === "Admin" && <button className="btn-p" onClick={openAdd}>+ Add Transaction</button>}
              </div>
            </div>

            <div style={{ fontSize: 12, color: D.muted, marginBottom: 10 }}>{filtered.length} transaction{filtered.length !== 1 ? "s" : ""}</div>

            <div style={{ ...card, padding: 0, overflow: "hidden" }}>
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                  <thead>
                    <tr style={{ borderBottom: `1px solid ${D.border}` }}>
                      {["Date","Description","Category","Type","Amount", role === "Admin" ? "Actions" : null].filter(Boolean).map(h => (
                        <th key={h} style={{ padding: "11px 16px", textAlign: "left", fontWeight: 600, color: D.muted, fontSize: 11, textTransform: "uppercase", letterSpacing: "0.06em" }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.length === 0 ? (
                      <tr><td colSpan={6} style={{ padding: "48px 24px", textAlign: "center", color: D.muted }}>
                        <div style={{ fontSize: 28, marginBottom: 8 }}>🔍</div>
                        <div style={{ fontWeight: 600, marginBottom: 4 }}>No transactions found</div>
                        <div style={{ fontSize: 12 }}>Try adjusting your filters</div>
                      </td></tr>
                    ) : filtered.map(tx => (
                      <tr key={tx.id} className="hov-row" style={{ borderBottom: `1px solid ${D.border}`, transition: "background 0.15s" }}>
                        <td style={{ padding: "11px 16px", color: D.muted, fontFamily: "DM Mono,monospace", fontSize: 12 }}>{tx.date}</td>
                        <td style={{ padding: "11px 16px", fontWeight: 500 }}>{tx.desc}</td>
                        <td style={{ padding: "11px 16px" }}>
                          <span style={{ background: `${catColor(tx.category)}18`, color: catColor(tx.category), padding: "3px 9px", borderRadius: 6, fontSize: 11, fontWeight: 600 }}>{tx.category}</span>
                        </td>
                        <td style={{ padding: "11px 16px" }}>
                          <span style={{ background: tx.type === "income" ? "rgba(16,185,129,0.1)" : "rgba(244,63,94,0.1)", color: tx.type === "income" ? COLORS.income : COLORS.expense, padding: "3px 9px", borderRadius: 6, fontSize: 11, fontWeight: 600 }}>
                            {tx.type === "income" ? "↑ Income" : "↓ Expense"}
                          </span>
                        </td>
                        <td style={{ padding: "11px 16px", fontWeight: 700, color: tx.type === "income" ? COLORS.income : COLORS.expense, fontFamily: "DM Mono,monospace" }}>
                          {tx.type === "income" ? "+" : ""}{fmtFull(tx.amount)}
                        </td>
                        {role === "Admin" && (
                          <td style={{ padding: "11px 16px" }}>
                            <div style={{ display: "flex", gap: 7 }}>
                              <button onClick={() => openEdit(tx)} style={{ background: "rgba(99,102,241,0.1)", color: "#6366f1", border: "none", padding: "5px 12px", borderRadius: 7, cursor: "pointer", fontSize: 12, fontWeight: 600, fontFamily: "inherit" }}>Edit</button>
                              <button onClick={() => deleteTx(tx.id)} style={{ background: "rgba(244,63,94,0.1)", color: "#f43f5e", border: "none", padding: "5px 12px", borderRadius: 7, cursor: "pointer", fontSize: 12, fontWeight: 600, fontFamily: "inherit" }}>Delete</button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ════ INSIGHTS ════ */}
        {tab === "insights" && (
          <div className="fade-up">
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(210px,1fr))", gap: 14, marginBottom: 20 }}>
              {[
                { title: "🏆 Top Category",    val: topCat?.label || "—",             sub: topCat ? `${fmtFull(topCat.value)} spent` : "No data", col: topCat ? catColor(topCat.label) : "#6366f1" },
                { title: "📈 Savings Rate",    val: `${savingsRate}%`,                 sub: `${fmtINR(balance)} saved`,                             col: Number(savingsRate) > 20 ? "#10b981" : "#f43f5e" },
                { title: "📊 Avg Daily Spend", val: fmtINR(Math.round(totalExpense / 30)), sub: "Estimated per day",                                col: "#3b82f6" },
                { title: "💳 Transactions",    val: String(transactions.length),       sub: "Total recorded",                                       col: "#8b5cf6" },
              ].map((c, i) => (
                <div key={i} className="hov-card" style={{ ...card, animationDelay: `${i * 0.06}s`, animation: "fadeUp 0.45s ease both" }}>
                  <div style={{ fontSize: 13, color: D.muted, marginBottom: 8 }}>{c.title}</div>
                  <div style={{ fontSize: 26, fontWeight: 700, color: c.col, marginBottom: 4 }}>{c.val}</div>
                  <div style={{ fontSize: 12, color: D.muted }}>{c.sub}</div>
                </div>
              ))}
            </div>

            <div style={{ ...card, marginBottom: 20 }}>
              <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 4 }}>Spending by Category</div>
              <div style={{ fontSize: 12, color: D.muted, marginBottom: 18 }}>Relative breakdown</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 13 }}>
                {catSpend.map((c, i) => (
                  <div key={i}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5, fontSize: 13 }}>
                      <span style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 500 }}>
                        <span style={{ width: 10, height: 10, borderRadius: 2, background: c.color, display: "inline-block" }} />{c.label}
                      </span>
                      <span style={{ fontWeight: 700, color: c.color, fontFamily: "DM Mono,monospace", fontSize: 12 }}>{fmtFull(c.value)}</span>
                    </div>
                    <div style={{ height: 7, background: dark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.06)", borderRadius: 4, overflow: "hidden" }}>
                      <div style={{ height: "100%", width: `${(c.value / catSpend[0].value) * 100}%`, background: c.color, borderRadius: 4, transition: "width 1s cubic-bezier(0.34,1.56,0.64,1)" }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div style={card}>
              <div style={{ fontSize: 15, fontWeight: 700, marginBottom: 4 }}>Month Comparison</div>
              <div style={{ fontSize: 12, color: D.muted, marginBottom: 16 }}>November vs December</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                {[
                  { lbl: "Income",   nov: 85000, dec: 117000, col: COLORS.income  },
                  { lbl: "Expenses", nov: 26000, dec: 22858,  col: COLORS.expense },
                ].map((r, i) => {
                  const diff = ((r.dec - r.nov) / r.nov * 100).toFixed(1);
                  const up   = r.dec > r.nov;
                  return (
                    <div key={i} style={{ background: D.surf2, borderRadius: 12, padding: "16px 18px", border: `1px solid ${D.border}` }}>
                      <div style={{ fontSize: 12, color: D.muted, marginBottom: 10 }}>{r.lbl}</div>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6, fontSize: 12, color: D.muted }}>
                        <span>Nov: <b style={{ color: D.text }}>{fmtINR(r.nov)}</b></span>
                        <span>Dec: <b style={{ color: D.text }}>{fmtINR(r.dec)}</b></span>
                      </div>
                      <div style={{ fontSize: 14, fontWeight: 700, color: up ? (r.lbl === "Income" ? COLORS.income : COLORS.expense) : COLORS.income }}>
                        {up ? "▲" : "▼"} {Math.abs(diff)}%
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}
        {/* ════ BUDGET ════ */}
        {tab === "budget" && (
          <div className="fade-up">
            {/* Header */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
              <div>
                <div style={{ fontSize: 20, fontWeight: 700, marginBottom: 4 }}>🎯 Budget Tracker</div>
                <div style={{ fontSize: 13, color: D.muted }}>Set monthly limits per category and track your spending</div>
              </div>
              {role === "Admin" && (
                <div style={{ fontSize: 12, color: D.muted, background: D.surf2, border: `1px solid ${D.border}`, borderRadius: 8, padding: "6px 14px" }}>
                  Click any budget to edit it
                </div>
              )}
            </div>

            {/* Overall budget health */}
            {(() => {
              const totalBudget = Object.values(budgets).reduce((s, v) => s + v, 0);
              const totalSpent  = Object.keys(budgets).reduce((s, cat) => s + transactions.filter(t => t.category === cat && t.type === "expense").reduce((a, t) => a + Math.abs(t.amount), 0), 0);
              const overallPct  = Math.min((totalSpent / totalBudget) * 100, 100);
              const overBudget  = totalSpent > totalBudget;
              return (
                <div style={{ ...card, marginBottom: 20, background: overBudget ? (dark ? "rgba(244,63,94,0.08)" : "#fff5f5") : D.surface, border: `1px solid ${overBudget ? "rgba(244,63,94,0.25)" : D.border}` }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                    <div style={{ fontSize: 15, fontWeight: 700 }}>Overall Budget Health</div>
                    <span style={{ fontSize: 13, fontWeight: 700, color: overBudget ? "#f43f5e" : overallPct > 80 ? "#f59e0b" : "#10b981" }}>
                      {overBudget ? "⚠️ Over Budget" : overallPct > 80 ? "⚡ Near Limit" : "✅ On Track"}
                    </span>
                  </div>
                  <div style={{ height: 12, background: dark ? "rgba(255,255,255,0.07)" : "rgba(0,0,0,0.06)", borderRadius: 6, overflow: "hidden", marginBottom: 10 }}>
                    <div style={{ height: "100%", width: `${overallPct}%`, background: overBudget ? "#f43f5e" : overallPct > 80 ? "#f59e0b" : "#10b981", borderRadius: 6, transition: "width 1s cubic-bezier(0.34,1.56,0.64,1)" }} />
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                    <span style={{ color: D.muted }}>Spent: <b style={{ color: D.text }}>₹{totalSpent.toLocaleString("en-IN")}</b></span>
                    <span style={{ color: D.muted }}>{overallPct.toFixed(0)}% used</span>
                    <span style={{ color: D.muted }}>Budget: <b style={{ color: D.text }}>₹{totalBudget.toLocaleString("en-IN")}</b></span>
                  </div>
                </div>
              );
            })()}

            {/* Per-category meters */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", gap: 14 }}>
              {Object.entries(budgets).map(([cat, budget]) => {
                const spent = transactions.filter(t => t.category === cat && t.type === "expense").reduce((s, t) => s + Math.abs(t.amount), 0);
                return (
                  <div key={cat} style={{ position: "relative" }} onClick={() => role === "Admin" && setEditBudget(cat)}>
                    <div style={{ cursor: role === "Admin" ? "pointer" : "default", transition: "transform 0.2s" }}
                      onMouseEnter={e => { if (role === "Admin") e.currentTarget.style.transform = "scale(1.02)"; }}
                      onMouseLeave={e => { e.currentTarget.style.transform = "scale(1)"; }}>
                      <BudgetMeter category={cat} budget={budget} spent={spent} color={catColor(cat)} dark={dark} />
                      {role === "Admin" && (
                        <div style={{ position: "absolute", top: 10, right: 12, fontSize: 12, color: D.muted, opacity: 0.5 }}>✏️</div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>

      {/* ── Budget Edit Modal ─────────────────────────────────────────────────── */}
      {editBudget && (
        <div className="sc-in" onClick={e => { if (e.target === e.currentTarget) setEditBudget(null); }}
          style={{ position: "fixed", inset: 0, zIndex: 200, background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}>
          <div onClick={e => e.stopPropagation()} style={{ background: D.surface, borderRadius: 20, border: `1px solid ${D.border}`, padding: "28px 30px", width: "100%", maxWidth: 360, boxShadow: "0 24px 80px rgba(0,0,0,0.5)" }}>
            <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 6 }}>✏️ Edit Budget</div>
            <div style={{ fontSize: 13, color: D.muted, marginBottom: 20, display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ width: 10, height: 10, borderRadius: 2, background: catColor(editBudget), display: "inline-block" }} />{editBudget}
            </div>
            <div style={{ marginBottom: 20 }}>
              <label style={{ display: "block", fontSize: 12, color: D.muted, fontWeight: 600, marginBottom: 6 }}>Monthly Budget (₹)</label>
              <input type="number" min="100" defaultValue={budgets[editBudget]} id="budget-input"
                style={{ ...inputSx }} autoFocus />
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button className="btn-g" onClick={() => setEditBudget(null)} style={{ flex: 1 }}>Cancel</button>
              <button className="btn-p" style={{ flex: 2 }} onClick={() => {
                const val = Number(document.getElementById("budget-input").value);
                if (val > 0) {
                  setBudgets(prev => ({ ...prev, [editBudget]: val }));
                  pushToast(`${editBudget} budget updated to ₹${val.toLocaleString("en-IN")}`, "info");
                  setEditBudget(null);
                }
              }}>Save Budget</button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL ──────────────────────────────────────────────────────────── */}
      {modal && (
        <div
          className="sc-in"
          onClick={e => { if (e.target === e.currentTarget) setModal(false); }}
          style={{ position: "fixed", inset: 0, zIndex: 200, background: "rgba(0,0,0,0.6)", backdropFilter: "blur(4px)", display: "flex", alignItems: "center", justifyContent: "center", padding: 24 }}
        >
          <div onClick={e => e.stopPropagation()} style={{ background: D.surface, borderRadius: 20, border: `1px solid ${D.border}`, padding: "28px 30px", width: "100%", maxWidth: 430, boxShadow: "0 24px 80px rgba(0,0,0,0.5)" }}>
            <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 22 }}>
              {editId !== null ? "✏️ Edit Transaction" : "➕ New Transaction"}
            </div>

            {/* Description */}
            <div style={{ marginBottom: 14 }}>
              <label style={{ display: "block", fontSize: 12, color: D.muted, fontWeight: 600, marginBottom: 6 }}>Description *</label>
              <input value={form.desc} onChange={e => setForm(f => ({ ...f, desc: e.target.value }))} placeholder="e.g. Grocery Shopping" style={inputSx} />
            </div>

            {/* Amount */}
            <div style={{ marginBottom: 14 }}>
              <label style={{ display: "block", fontSize: 12, color: D.muted, fontWeight: 600, marginBottom: 6 }}>Amount (₹) *</label>
              <input type="number" min="1" step="any" value={form.amount} onChange={e => setForm(f => ({ ...f, amount: e.target.value }))} placeholder="e.g. 500" style={inputSx} />
            </div>

            {/* Date */}
            <div style={{ marginBottom: 14 }}>
              <label style={{ display: "block", fontSize: 12, color: D.muted, fontWeight: 600, marginBottom: 6 }}>Date *</label>
              <input type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} style={inputSx} />
            </div>

            {/* Type + Category */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 14 }}>
              <div>
                <label style={{ display: "block", fontSize: 12, color: D.muted, fontWeight: 600, marginBottom: 6 }}>Type</label>
                <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value }))} style={selectSx}>
                  <option value="expense">↓ Expense</option>
                  <option value="income">↑ Income</option>
                </select>
              </div>
              <div>
                <label style={{ display: "block", fontSize: 12, color: D.muted, fontWeight: 600, marginBottom: 6 }}>Category</label>
                <select value={form.category} onChange={e => setForm(f => ({ ...f, category: e.target.value }))} style={selectSx}>
                  {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>

            {/* Error */}
            {formErr && (
              <div style={{ background: "rgba(244,63,94,0.1)", color: "#f43f5e", border: "1px solid rgba(244,63,94,0.25)", borderRadius: 8, padding: "8px 12px", fontSize: 13, marginBottom: 14 }}>
                ⚠️ {formErr}
              </div>
            )}

            {/* Actions */}
            <div style={{ display: "flex", gap: 10 }}>
              <button className="btn-g" onClick={() => setModal(false)} style={{ flex: 1 }}>Cancel</button>
              <button className="btn-p" onClick={saveForm} style={{ flex: 2 }}>
                {editId !== null ? "Save Changes" : "Add Transaction"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}