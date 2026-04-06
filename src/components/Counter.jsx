import { useState,useEffect } from "react";
export default function Counter({ to, prefix = "", suffix = "" }) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    let raf, t0;
    const run = (ts) => {
      if (!t0) t0 = ts;
      const p = Math.min((ts - t0) / 900, 1);
      setVal(Math.floor((1 - Math.pow(1 - p, 3)) * to));
      if (p < 1) raf = requestAnimationFrame(run);
      else setVal(to);
    };
    raf = requestAnimationFrame(run);
    return () => cancelAnimationFrame(raf);
  }, [to]);
  return <>{prefix}{val.toLocaleString("en-IN")}{suffix}</>;
}

