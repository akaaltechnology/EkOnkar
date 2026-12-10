/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * Small building blocks for the admin portal.
 */
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { X } from "lucide-react";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

export const Card: React.FC<{ title?: React.ReactNode; desc?: React.ReactNode; actions?: React.ReactNode; className?: string; children: React.ReactNode }> = ({
  title, desc, actions, className, children,
}) => (
  <section className={cx("adm-glass rounded-2xl p-4 sm:p-5", className)}>
    {(title || actions) && (
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          {title && <h2 className="text-base font-bold text-white">{title}</h2>}
          {desc && <p className="text-sm text-[#ADA5D6] mt-0.5">{desc}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    )}
    {children}
  </section>
);

type BtnKind = "primary" | "ghost" | "danger" | "soft";
export const Button: React.FC<React.ButtonHTMLAttributes<HTMLButtonElement> & { kind?: BtnKind; icon?: React.ReactNode }> = ({
  kind = "soft", icon, className, children, ...rest
}) => (
  <button
    type="button"
    {...rest}
    className={cx(
      "inline-flex items-center justify-center gap-2 min-h-[40px] px-4 rounded-xl text-sm font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed",
      kind === "primary" && "bg-[#FF7A2F] text-white shadow-[0_3px_0_#C9500F] hover:brightness-105 active:translate-y-[2px] active:shadow-none",
      kind === "soft" && "bg-white/8 border border-white/12 text-white hover:bg-white/14",
      kind === "ghost" && "text-[#CFC9EE] hover:text-white hover:bg-white/8",
      kind === "danger" && "bg-rose-500/15 border border-rose-400/40 text-rose-200 hover:bg-rose-500/25",
      className
    )}
  >
    {icon}
    {children}
  </button>
);

export const Field: React.FC<{ label: string; hint?: React.ReactNode; children: React.ReactNode; className?: string }> = ({ label, hint, children, className }) => (
  <label className={cx("block", className)}>
    <span className="block text-xs font-semibold text-[#CFC9EE] mb-1">{label}</span>
    {children}
    {hint && <span className="block text-[11px] text-[#8F88BD] mt-1">{hint}</span>}
  </label>
);

export function Segmented<T extends string>({ value, onChange, options, label }: {
  value: T; onChange: (v: T) => void; options: { id: T; label: React.ReactNode }[]; label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex flex-wrap rounded-xl bg-white/6 border border-white/10 p-1 gap-1">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={value === o.id}
          onClick={() => onChange(o.id)}
          className={cx(
            "px-3 min-h-[34px] rounded-lg text-sm font-semibold transition",
            value === o.id ? "bg-[#FF7A2F] text-white" : "text-[#CFC9EE] hover:text-white"
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export const Toggle: React.FC<{ on: boolean; onChange: (v: boolean) => void; label: string }> = ({ on, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={on}
    aria-label={label}
    onClick={() => onChange(!on)}
    className={cx("relative w-12 h-7 rounded-full transition shrink-0", on ? "bg-emerald-500" : "bg-white/15")}
  >
    <span className={cx("absolute top-1 w-5 h-5 rounded-full bg-white shadow transition-all", on ? "left-6" : "left-1")} />
  </button>
);

const BADGE: Record<string, string> = {
  green: "bg-emerald-500/15 text-emerald-200 border-emerald-400/30",
  orange: "bg-[#FF7A2F]/15 text-[#FFC3A0] border-[#FF7A2F]/35",
  purple: "bg-violet-500/15 text-violet-200 border-violet-400/30",
  yellow: "bg-amber-400/15 text-amber-100 border-amber-300/35",
  red: "bg-rose-500/15 text-rose-200 border-rose-400/30",
  grey: "bg-white/8 text-[#CFC9EE] border-white/12",
  blue: "bg-sky-500/15 text-sky-200 border-sky-400/30",
};
export const Badge: React.FC<{ tone?: keyof typeof BADGE; children: React.ReactNode }> = ({ tone = "grey", children }) => (
  <span className={cx("inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap", BADGE[tone])}>{children}</span>
);

export const Drawer: React.FC<{ title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }> = ({ title, onClose, children, wide }) => {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-[2px]" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className={cx("h-full w-full bg-[#1B1640]/95 backdrop-blur-xl border-l border-white/10 overflow-y-auto adm-scroll", wide ? "max-w-[640px]" : "max-w-[480px]")}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-5 py-4 bg-[#1B1640]/95 border-b border-white/10">
          <h2 className="text-lg font-bold text-white truncate">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="p-2 rounded-lg text-[#ADA5D6] hover:text-white hover:bg-white/10">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="p-5 space-y-5">{children}</div>
      </div>
    </div>
  );
};

// ---- toasts ----
const ToastCtx = createContext<(msg: string, tone?: "ok" | "err") => void>(() => {});
export const useToast = () => useContext(ToastCtx);
export const ToastHost: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<{ id: number; msg: string; tone: "ok" | "err" }[]>([]);
  const push = useCallback((msg: string, tone: "ok" | "err" = "ok") => {
    const id = Date.now() + Math.random();
    setItems((x) => [...x, { id, msg, tone }]);
    setTimeout(() => setItems((x) => x.filter((i) => i.id !== id)), 3800);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[60] flex flex-col gap-2 items-center" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className={cx("px-4 py-2.5 rounded-xl text-sm font-semibold shadow-xl", t.tone === "ok" ? "bg-emerald-500 text-white" : "bg-rose-500 text-white")}>
            {t.msg}
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
};

export const money = (cents: number | null | undefined, currency = "USD") =>
  cents == null ? "—" : new Intl.NumberFormat("en-US", { style: "currency", currency: currency || "USD", minimumFractionDigits: 2 }).format(cents / 100);
export const dateStr = (ms: number | null | undefined) =>
  ms ? new Date(ms).toLocaleDateString("en-CA", { year: "numeric", month: "short", day: "numeric" }) : "—";
export const dateTimeStr = (ms: number | null | undefined) =>
  ms ? new Date(ms).toLocaleString("en-CA", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "—";

export const Empty: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="text-center text-sm text-[#ADA5D6] py-10">{children}</div>
);
