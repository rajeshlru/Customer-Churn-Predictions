import { useEffect, useMemo, useRef, useState } from "react";

const DEFAULT_FORM = {
  customer_name: "",
  credit_score: 650,
  country: "France",
  gender: "Female",
  age: 42,
  tenure: 3,
  balance: 75000,
  products_number: 1,
  credit_card: 1,
  active_member: 1,
  estimated_salary: 100000,
};

const QUICK_PROFILES = [
  {
    label: "High-Risk Profile",
    values: {
      customer_name: "Hannah Becker",
      credit_score: 540,
      country: "Germany",
      gender: "Female",
      age: 54,
      tenure: 2,
      balance: 142000,
      products_number: 3,
      credit_card: 1,
      active_member: 0,
      estimated_salary: 78000,
    },
  },
  {
    label: "Loyal Core",
    values: {
      customer_name: "Lucas Moreau",
      credit_score: 760,
      country: "France",
      gender: "Male",
      age: 35,
      tenure: 7,
      balance: 68000,
      products_number: 2,
      credit_card: 1,
      active_member: 1,
      estimated_salary: 112000,
    },
  },
  {
    label: "Zero-Balance New",
    values: {
      customer_name: "Sofia Navarro",
      credit_score: 685,
      country: "Spain",
      gender: "Female",
      age: 28,
      tenure: 1,
      balance: 0,
      products_number: 1,
      credit_card: 0,
      active_member: 1,
      estimated_salary: 54000,
    },
  },
];

const NUMERIC_FIELDS = [
  "credit_score",
  "age",
  "tenure",
  "balance",
  "products_number",
  "credit_card",
  "active_member",
  "estimated_salary",
];
const TOTAL_CHECKED = 10;

const COUNTRIES = [
  { value: "France", code: "FR" },
  { value: "Germany", code: "DE" },
  { value: "Spain", code: "ES" },
];
const GENDERS = [{ value: "Female" }, { value: "Male" }];

function validateCustomerForm(values) {
  const errors = {};
  const n = (k) => Number(values[k]);

  if (
    Number.isNaN(n("credit_score")) ||
    n("credit_score") < 350 ||
    n("credit_score") > 850
  ) {
    errors.credit_score = "Credit score must be between 350 and 850.";
  }
  if (!["France", "Germany", "Spain"].includes(values.country)) {
    errors.country = "Select a valid country (France, Germany, or Spain).";
  }
  if (!["Female", "Male"].includes(values.gender)) {
    errors.gender = "Select a valid gender.";
  }
  if (
    Number.isNaN(n("age")) ||
    !Number.isInteger(n("age")) ||
    n("age") < 18 ||
    n("age") > 100
  ) {
    errors.age = "Age must be a whole number between 18 and 100.";
  }
  if (
    Number.isNaN(n("tenure")) ||
    !Number.isInteger(n("tenure")) ||
    n("tenure") < 0 ||
    n("tenure") > 20
  ) {
    errors.tenure = "Tenure must be between 0 and 20 years.";
  }
  if (Number.isNaN(n("balance")) || n("balance") < 0) {
    errors.balance = "Balance cannot be negative.";
  }
  if (
    Number.isNaN(n("products_number")) ||
    !Number.isInteger(n("products_number")) ||
    n("products_number") < 1 ||
    n("products_number") > 4
  ) {
    errors.products_number = "Products count must be between 1 and 4.";
  }
  if (Number.isNaN(n("estimated_salary")) || n("estimated_salary") < 0) {
    errors.estimated_salary = "Estimated salary cannot be negative.";
  }
  if (![0, 1].includes(n("credit_card"))) errors.credit_card = "Select 0 or 1.";
  if (![0, 1].includes(n("active_member")))
    errors.active_member = "Select 0 or 1.";

  NUMERIC_FIELDS.forEach((k) => {
    if (values[k] === "" && !errors[k]) errors[k] = "Enter a value.";
  });
  return errors;
}

const creditBand = (s) =>
  s < 580
    ? "Poor"
    : s < 670
      ? "Fair"
      : s < 740
        ? "Good"
        : s < 800
          ? "Very good"
          : "Excellent";
const ageGroup = (a) =>
  a < 25
    ? "Under 25"
    : a < 35
      ? "25–34"
      : a < 45
        ? "35–44"
        : a < 55
          ? "45–54"
          : a < 65
            ? "55–64"
            : "65+";
const tenureBucket = (t) =>
  t === 0
    ? "Less than 1 year"
    : t <= 2
      ? "1–2 years"
      : t <= 5
        ? "3–5 years"
        : t <= 10
          ? "6–10 years"
          : "10+ years";
const money = (v) => "$" + Math.round(v).toLocaleString("en-US");

const SURFACE = "bg-white rounded-2xl border border-slate-200";
const inputBase =
  "w-full rounded-xl border bg-white px-3.5 py-2.5 text-[15px] font-medium text-slate-900 placeholder:font-normal placeholder:text-slate-400 transition focus:outline-none focus:ring-4";
const tone = (error, ok) =>
  error
    ? "border-rose-400 bg-rose-50/40 focus:border-rose-500 focus:ring-rose-500/15"
    : ok
      ? "border-emerald-400/80 focus:border-emerald-500 focus:ring-emerald-500/15"
      : "border-slate-300 hover:border-slate-400 focus:border-emerald-600 focus:ring-emerald-500/15";
const ring =
  "focus:outline-none focus-visible:ring-4 focus-visible:ring-emerald-500/30";

const ICONS = {
  user: "M16 8a4 4 0 11-8 0 4 4 0 018 0zM4 20a8 8 0 0116 0",
  coin: "M12 7v10M9.5 9.5c0-.8 1-1.5 2.5-1.5s2.5.7 2.5 1.5-1 1.4-2.5 1.5-2.5.7-2.5 1.5 1 1.5 2.5 1.5 2.5-.7 2.5-1.5M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
  clock: "M12 7v5l3 2M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
};

function useCountUp(target, run) {
  const [v, setV] = useState(0);

  useEffect(() => {
    let raf = 0;
    let t0 = 0;
    const reduced = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    const tick = (t) => {
      if (!run) {
        setV(0);
        return;
      }
      if (reduced) {
        setV(target);
        return;
      }
      if (!t0) t0 = t;
      const p = Math.min((t - t0) / 850, 1);
      setV(target * (1 - Math.pow(1 - p, 3)));
      if (p < 1) raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, run]);

  return v;
}

function Field({ id, label, hint, error, ok, children }) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2 mb-1.5">
        <label
          htmlFor={id}
          className="text-[13px] font-semibold text-slate-800"
        >
          {label}
        </label>
        {hint && <span className="text-xs text-slate-500">{hint}</span>}
      </div>
      {children}
      <div className="min-h-[20px] mt-1" aria-live="polite">
        {error ? (
          <p
            id={`${id}-err`}
            className="na-err flex items-start gap-1.5 text-xs font-medium text-rose-700"
          >
            <svg
              viewBox="0 0 20 20"
              className="w-4 h-4 shrink-0"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M10 2a8 8 0 100 16 8 8 0 000-16zm-.75 4.5h1.5v5h-1.5v-5zm.75 8.25a.9.9 0 110-1.8.9.9 0 010 1.8z" />
            </svg>
            {error}
          </p>
        ) : ok ? (
          <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
            <svg
              viewBox="0 0 20 20"
              className="w-4 h-4 shrink-0"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M10 2a8 8 0 100 16 8 8 0 000-16zm3.7 6.2l-4.4 4.4a.75.75 0 01-1.06 0L6.3 10.7l1.06-1.06 1.4 1.4 3.88-3.9 1.06 1.06z" />
            </svg>
            Valid
          </p>
        ) : null}
      </div>
    </div>
  );
}

function Select({ id, value, options, onChange, onBlur, error, ok }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef(null);
  const list = useRef(null);
  const idx = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );
  const current = options[idx];

  useEffect(() => {
    if (!open) return;
    const away = (e) => {
      if (!root.current?.contains(e.target)) {
        setOpen(false);
        onBlur?.();
      }
    };
    document.addEventListener("mousedown", away);
    return () => document.removeEventListener("mousedown", away);
  }, [open, onBlur]);

  useEffect(() => {
    if (open)
      list.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  const openList = () => {
    setActive(idx);
    setOpen(true);
  };
  const choose = (i) => {
    onChange(options[i].value);
    setOpen(false);
    onBlur?.();
  };

  const onKey = (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!open) return openList();
      setActive((a) =>
        e.key === "ArrowDown"
          ? Math.min(options.length - 1, a + 1)
          : Math.max(0, a - 1),
      );
    } else if (e.key === "Home" || e.key === "End") {
      if (open) {
        e.preventDefault();
        setActive(e.key === "Home" ? 0 : options.length - 1);
      }
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (open) choose(active);
      else openList();
    } else if (e.key === "Escape" && open) {
      e.preventDefault();
      setOpen(false);
    } else if (e.key === "Tab") {
      setOpen(false);
    } else if (e.key.length === 1) {
      const i = options.findIndex((o) =>
        o.value.toLowerCase().startsWith(e.key.toLowerCase()),
      );
      if (i >= 0) {
        if (open) setActive(i);
        else onChange(options[i].value);
      }
    }
  };

  return (
    <div ref={root} className="relative">
      <button
        type="button"
        id={id}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-activedescendant={open ? `${id}-o${active}` : undefined}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={onKey}
        onBlur={() => {
          if (!open) onBlur?.();
        }}
        className={`${inputBase} flex items-center justify-between gap-2 text-left cursor-pointer ${tone(
          error,
          ok,
        )} ${open ? "border-emerald-600 ring-4 ring-emerald-500/15" : ""}`}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          {current.code && (
            <span className="px-1.5 py-0.5 rounded-md bg-slate-100 text-[10px] font-bold text-slate-700">
              {current.code}
            </span>
          )}
          <span className="truncate">{current.value}</span>
        </span>
        <svg
          viewBox="0 0 20 20"
          className={`w-4 h-4 text-slate-500 shrink-0 transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M5.3 7.3a1 1 0 011.4 0L10 10.6l3.3-3.3a1 1 0 111.4 1.4l-4 4a1 1 0 01-1.4 0l-4-4a1 1 0 010-1.4z" />
        </svg>
      </button>
      {open && (
        <ul
          ref={list}
          id={`${id}-list`}
          role="listbox"
          className="na-pop na-scroll absolute z-30 left-0 right-0 mt-1.5 max-h-56 overflow-y-auto rounded-xl bg-white p-1.5 border border-slate-200 shadow-xl"
        >
          {options.map((o, i) => {
            const selected = o.value === value;
            return (
              <li
                key={o.value}
                id={`${id}-o${i}`}
                role="option"
                aria-selected={selected}
                onMouseEnter={() => setActive(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(i)}
                className={`flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm cursor-pointer transition-colors ${
                  i === active
                    ? "bg-emerald-50 text-emerald-900"
                    : "text-slate-700"
                } ${selected ? "font-semibold" : "font-medium"}`}
              >
                <span className="flex items-center gap-2.5">
                  {o.code && (
                    <span className="px-1.5 py-0.5 rounded-md bg-white border border-slate-200 text-[10px] font-bold text-slate-700">
                      {o.code}
                    </span>
                  )}
                  {o.value}
                </span>
                {selected && (
                  <svg
                    viewBox="0 0 20 20"
                    className="w-4 h-4 text-emerald-600"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M8.2 13.6L4.8 10.2l1.2-1.2 2.2 2.2 5.8-5.8 1.2 1.2z" />
                  </svg>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function Pills({ id, value, options, onChange, onBlur, error }) {
  return (
    <div
      role="radiogroup"
      onBlur={onBlur}
      style={{
        gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))`,
      }}
      className={`grid gap-1 rounded-xl p-1 bg-slate-100 border ${
        error ? "border-rose-400" : "border-slate-200/80"
      }`}
    >
      {options.map(([v, l], i) => {
        const on = Number(value) === v;
        return (
          <button
            key={v}
            id={i === 0 ? id : undefined}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(v)}
            className={`rounded-lg py-2 text-sm font-semibold transition-all duration-150 cursor-pointer ${ring} ${
              on
                ? "bg-emerald-600 text-white shadow-sm"
                : "text-slate-600 hover:bg-white hover:text-slate-900"
            }`}
          >
            {l}
          </button>
        );
      })}
    </div>
  );
}

function NumberInput({
  id,
  name,
  value,
  onChange,
  onBlur,
  error,
  ok,
  prefix,
  stepper,
  min,
  max,
  step = 1,
}) {
  const bump = (d) => {
    const base = value === "" ? (min ?? 0) : Number(value);
    onChange(
      name,
      Math.min(
        max ?? Infinity,
        Math.max(min ?? -Infinity, +(base + d * step).toFixed(2)),
      ),
    );
  };
  return (
    <div className="relative">
      {prefix && (
        <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-medium text-slate-500">
          {prefix}
        </span>
      )}
      <input
        id={id}
        type="number"
        name={name}
        value={value}
        min={min}
        max={max}
        step={step}
        inputMode="decimal"
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-err` : undefined}
        onChange={(e) =>
          onChange(name, e.target.value === "" ? "" : Number(e.target.value))
        }
        onBlur={() => onBlur(name)}
        className={`na-num ${inputBase} ${tone(error, ok)} ${
          prefix ? "pl-8" : ""
        } ${stepper ? "pr-[84px]" : ""}`}
      />
      {stepper && (
        <div className="absolute right-1.5 top-1/2 -translate-y-1/2 flex gap-1">
          {[
            [-1, "−", "Decrease"],
            [1, "+", "Increase"],
          ].map(([d, s, l]) => (
            <button
              key={d}
              type="button"
              aria-label={`${l} ${name.replace("_", " ")}`}
              onClick={() => bump(d)}
              className={`w-8 h-8 rounded-lg bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 active:scale-95 text-slate-700 text-base leading-none transition cursor-pointer ${ring}`}
            >
              {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function Section({ icon, title, note, children }) {
  return (
    <fieldset className="space-y-4">
      <legend className="w-full pb-2 border-b border-slate-100">
        <span className="flex items-center gap-3">
          <span className="flex items-center justify-center w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200/70">
            <svg
              viewBox="0 0 24 24"
              className="w-[18px] h-[18px]"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d={ICONS[icon]} />
            </svg>
          </span>
          <span>
            <span className="block text-[15px] font-bold text-slate-900 leading-tight">
              {title}
            </span>
            <span className="block text-xs text-slate-500 font-normal mt-0.5">
              {note}
            </span>
          </span>
        </span>
      </legend>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-2 pt-1">
        {children}
      </div>
    </fieldset>
  );
}

const RISK = {
  High: {
    hex: "#e11d48",
    pill: "bg-rose-50 text-rose-800 border-rose-200",
    callout: "bg-rose-50/60 border-rose-200/80",
  },
  Medium: {
    hex: "#f59e0b",
    pill: "bg-amber-50 text-amber-900 border-amber-200",
    callout: "bg-amber-50/60 border-amber-200/80",
  },
  Low: {
    hex: "#059669",
    pill: "bg-emerald-50 text-emerald-800 border-emerald-200",
    callout: "bg-emerald-50/60 border-emerald-200/80",
  },
};
const ACTION = {
  High: "Trigger proactive account review, engagement perks, and product bundle check.",
  Medium: "Monitor activity status and share tailored loyalty incentives.",
  Low: "Customer profile shows low churn likelihood; continue standard engagement.",
};
const ARC = Math.PI * 80;

function ResultCard({ result, onEdit }) {
  const [shown, setShown] = useState(false);
  const [copied, setCopied] = useState(false);
  const r = RISK[result.risk_level] || RISK.Low;
  const pct = Math.min(100, Math.max(0, Number(result.churn_percentage) || 0));
  const counted = useCountUp(pct, shown);

  useEffect(() => {
    const id = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const copySummary = () => {
    const text = `Customer: ${result.customer_name || "Unnamed"} | Risk: ${result.risk_level} | Churn Probability: ${pct.toFixed(2)}% | Prediction: ${result.churn_prediction === 1 ? "Churn (1)" : "Stay (0)"}`;
    navigator.clipboard?.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className={`na-rise ${SURFACE} p-6 sm:p-8 scroll-mt-6`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-xs font-semibold text-slate-500">
            Prediction result
          </div>
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 mt-0.5">
            {result.customer_name || "Unnamed customer"}
          </h2>
        </div>
        <span
          className={`px-3.5 py-1.5 rounded-full text-xs font-bold border ${r.pill}`}
        >
          {result.risk_level} risk
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-5 gap-6 mt-6 items-center">
        <div className="md:col-span-2">
          <div className="relative mx-auto max-w-[260px]">
            <svg viewBox="0 0 200 112" className="w-full" aria-hidden="true">
              <path
                d="M20 100 A80 80 0 0 1 180 100"
                fill="none"
                stroke="#e2e8f0"
                strokeWidth="14"
                strokeLinecap="round"
              />
              <path
                d="M20 100 A80 80 0 0 1 180 100"
                fill="none"
                stroke={r.hex}
                strokeWidth="14"
                strokeLinecap="round"
                strokeDasharray={ARC}
                strokeDashoffset={shown ? ARC * (1 - pct / 100) : ARC}
                style={{
                  transition:
                    "stroke-dashoffset 0.9s cubic-bezier(.25,.8,.25,1)",
                }}
              />
            </svg>
            <div className="absolute inset-x-0 bottom-0 text-center">
              <div className="text-4xl font-extrabold tracking-tight text-slate-900 tabular-nums">
                {counted.toFixed(2)}%
              </div>
              <div className="text-xs font-medium text-slate-600">
                Churn probability
              </div>
            </div>
          </div>
        </div>

        <div className="md:col-span-3 space-y-3">
          <dl className="grid grid-cols-2 gap-3">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
              <dt className="text-xs font-medium text-slate-600">
                Predicted outcome
              </dt>
              <dd className="text-[15px] font-bold text-slate-900 mt-1">
                {result.churn_prediction === 1
                  ? "Likely to churn (1)"
                  : "Likely to stay (0)"}
              </dd>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
              <dt className="text-xs font-medium text-slate-600">
                Probability score
              </dt>
              <dd className="text-[15px] font-bold text-slate-900 mt-1 tabular-nums">
                {result.churn_probability}
              </dd>
            </div>
          </dl>

          <div className={`rounded-xl border p-4 ${r.callout}`}>
            <div className="text-xs font-semibold text-slate-700">
              Recommended action
            </div>
            <p className="text-sm text-slate-800 leading-relaxed mt-1">
              {ACTION[result.risk_level] || ACTION.Low}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={onEdit}
              className={`px-4 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-800 hover:bg-slate-50 text-sm font-semibold transition cursor-pointer ${ring}`}
            >
              Edit and re-run
            </button>
            <button
              type="button"
              onClick={copySummary}
              className={`px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200/70 text-slate-700 text-sm font-semibold transition cursor-pointer ${ring}`}
            >
              {copied ? "Copied summary" : "Copy result"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function NewAssessmentPage({
  initialValues,
  latestResult,
  onPredict,
  loading,
}) {
  const [form, setForm] = useState(() => ({
    ...DEFAULT_FORM,
    ...(initialValues || {}),
  }));
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const topRef = useRef(null);
  const resultRef = useRef(null);
  const firstRender = useRef(true);

  const errors = useMemo(() => validateCustomerForm(form), [form]);
  const errorKeys = Object.keys(errors);
  const show = (name) => submitted || touched[name];
  const err = (name) => (show(name) ? errors[name] : undefined);
  const ok = (name) => touched[name] && !errors[name];

  const setValue = (name, value) => setForm((p) => ({ ...p, [name]: value }));
  const blur = (name) =>
    setTouched((t) => (t[name] ? t : { ...t, [name]: true }));
  const field = (name) => ({
    id: `f-${name}`,
    name,
    value: form[name],
    onChange: setValue,
    onBlur: blur,
    error: err(name),
    ok: ok(name),
  });

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (latestResult)
      resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [latestResult]);

  const goTo = (name) => {
    const el = document.getElementById(`f-${name}`);
    el?.scrollIntoView({ behavior: "smooth", block: "center" });
    setTimeout(() => el?.focus({ preventScroll: true }), 300);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
    if (errorKeys.length > 0) {
      goTo(errorKeys[0]);
      return;
    }
    onPredict({
      ...form,
      credit_score: Number(form.credit_score),
      age: Number(form.age),
      tenure: Number(form.tenure),
      balance: Number(form.balance),
      products_number: Number(form.products_number),
      credit_card: Number(form.credit_card),
      active_member: Number(form.active_member),
      estimated_salary: Number(form.estimated_salary),
    });
  };

  const handleReset = () => {
    setForm(DEFAULT_FORM);
    setTouched({});
    setSubmitted(false);
  };

  const applyPreset = (presetValues) => {
    setForm(presetValues);
    setTouched({});
    setSubmitted(false);
  };

  const snap = (() => {
    if (
      errors.age ||
      errors.tenure ||
      errors.balance ||
      errors.products_number ||
      errors.estimated_salary
    )
      return null;
    const bal = Number(form.balance),
      sal = Number(form.estimated_salary),
      prod = Number(form.products_number);
    return [
      ["Age group", ageGroup(Number(form.age))],
      ["Tenure bucket", tenureBucket(Number(form.tenure))],
      ["Balance per product", money(bal / prod)],
      [
        "Salary to balance",
        bal > 0 ? (sal / bal).toFixed(2) + "×" : "Not defined",
      ],
    ];
  })();

  const signals = [
    ["Age 45 or older", "Age is the strongest driver", Number(form.age) >= 45],
    [
      "Three or more products",
      "Second-largest driver",
      Number(form.products_number) >= 3,
    ],
    [
      "Inactive member",
      "Low day-to-day engagement",
      Number(form.active_member) === 0,
    ],
    [
      "Customer in Germany",
      "Regional churn tendency",
      form.country === "Germany",
    ],
  ];
  const signalsOn = signals.filter((s) => s[2]).length;

  const cs = Math.min(850, Math.max(350, Number(form.credit_score) || 350));
  const readyCount = TOTAL_CHECKED - Math.min(TOTAL_CHECKED, errorKeys.length);
  const RING = 2 * Math.PI * 9;

  return (
    <div className="na-root space-y-6" ref={topRef}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Manrope:wght@400;500;600;700;800&display=swap');
        .na-root { font-family: 'Manrope', system-ui, -apple-system, 'Segoe UI', sans-serif; }
        @keyframes na-pop { from { opacity: 0; transform: translateY(-6px) scale(.98); } to { opacity: 1; transform: none; } }
        @keyframes na-rise { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: none; } }
        @keyframes na-err { from { opacity: 0; transform: translateY(-3px); } to { opacity: 1; transform: none; } }
        .na-pop { animation: na-pop .16s ease-out; transform-origin: top; }
        .na-rise { animation: na-rise .45s cubic-bezier(.2,.8,.2,1) both; }
        .na-err { animation: na-err .2s ease-out; }
        .na-scroll { scrollbar-width: thin; scrollbar-color: #cbd5e1 transparent; }
        .na-scroll::-webkit-scrollbar { width: 8px; }
        .na-scroll::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 999px; border: 2px solid #fff; }
        .na-num::-webkit-outer-spin-button, .na-num::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
        .na-num { -moz-appearance: textfield; }
        .na-band { -webkit-appearance: none; appearance: none; height: 8px; border-radius: 999px; cursor: pointer;
          background: linear-gradient(to right, #f43f5e 0 46%, #f59e0b 46% 64%, #84cc16 64% 78%, #10b981 78% 90%, #047857 90% 100%); }
        .na-band::-webkit-slider-thumb { -webkit-appearance: none; width: 22px; height: 22px; border-radius: 50%; background: #fff; border: 3px solid #0f172a; box-shadow: 0 2px 6px rgba(15,23,42,.28); transition: transform .15s; }
        .na-band::-moz-range-thumb { width: 16px; height: 16px; border-radius: 50%; background: #fff; border: 3px solid #0f172a; }
        .na-band:active::-webkit-slider-thumb { transform: scale(1.15); }
        .na-band:focus-visible { outline: 2px solid #059669; outline-offset: 5px; }
        @media (prefers-reduced-motion: reduce) { .na-pop, .na-rise, .na-err { animation: none; } }
      `}</style>

      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
            New Assessment
          </h1>
          <p className="text-[15px] text-slate-600 mt-1">
            Validated single-customer churn risk scoring with probability and
            retention guidance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500 mr-1">
            Quick fill:
          </span>
          {QUICK_PROFILES.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => applyPreset(preset.values)}
              className={`px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/50 text-xs font-semibold text-slate-700 transition cursor-pointer ${ring}`}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSubmit}
          noValidate
          className={`lg:col-span-8 ${SURFACE} p-6 sm:p-8 space-y-8`}
        >
          {submitted && errorKeys.length > 0 && (
            <div
              role="alert"
              className="na-err rounded-xl bg-rose-50 border border-rose-200 p-4"
            >
              <p className="text-sm font-bold text-rose-900">
                {errorKeys.length}{" "}
                {errorKeys.length === 1 ? "field needs" : "fields need"}{" "}
                attention before scoring
              </p>
              <ul className="mt-2.5 flex flex-wrap gap-2">
                {errorKeys.map((k) => (
                  <li key={k}>
                    <button
                      type="button"
                      onClick={() => goTo(k)}
                      className={`px-3 py-1 rounded-full bg-white border border-rose-200 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition cursor-pointer ${ring}`}
                    >
                      {k.replace(/_/g, " ")}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <Section
            icon="user"
            title="Customer"
            note="Who you are scoring. The name only labels the result."
          >
            <Field id="f-customer_name" label="Customer name" hint="Optional">
              <input
                id="f-customer_name"
                type="text"
                name="customer_name"
                maxLength={60}
                autoComplete="off"
                value={form.customer_name}
                onChange={(e) => setValue("customer_name", e.target.value)}
                placeholder="e.g., Arjun Rao"
                className={`${inputBase} ${tone(false, false)}`}
              />
            </Field>
            <Field
              id="f-country"
              label="Country"
              error={err("country")}
              ok={ok("country")}
            >
              <Select
                id="f-country"
                value={form.country}
                options={COUNTRIES}
                onChange={(v) => setValue("country", v)}
                onBlur={() => blur("country")}
                error={err("country")}
                ok={ok("country")}
              />
            </Field>
            <Field
              id="f-gender"
              label="Gender"
              error={err("gender")}
              ok={ok("gender")}
            >
              <Select
                id="f-gender"
                value={form.gender}
                options={GENDERS}
                onChange={(v) => setValue("gender", v)}
                onBlur={() => blur("gender")}
                error={err("gender")}
                ok={ok("gender")}
              />
            </Field>
            <Field
              id="f-age"
              label="Age"
              hint="18–100 yrs"
              error={err("age")}
              ok={ok("age")}
            >
              <NumberInput {...field("age")} min={18} max={100} stepper />
            </Field>
          </Section>

          <Section
            icon="coin"
            title="Financial profile"
            note="Money held with the bank and the customer's credit standing."
          >
            <div className="sm:col-span-2">
              <Field
                id="f-credit_score"
                label="Credit score"
                hint="350–850"
                error={err("credit_score")}
                ok={ok("credit_score")}
              >
                <div className="flex items-center gap-5">
                  <div className="w-32 shrink-0">
                    <NumberInput
                      {...field("credit_score")}
                      min={350}
                      max={850}
                    />
                  </div>
                  <div className="flex-1 min-w-0">
                    <input
                      type="range"
                      min={350}
                      max={850}
                      step={1}
                      aria-label="Credit score slider"
                      className="na-band w-full"
                      value={cs}
                      onChange={(e) => {
                        setValue("credit_score", Number(e.target.value));
                        blur("credit_score");
                      }}
                    />
                    <div className="flex justify-between text-[11px] font-medium text-slate-500 mt-2">
                      <span>Poor</span>
                      <span
                        className={`font-bold ${
                          errors.credit_score
                            ? "text-rose-700"
                            : "text-slate-900"
                        }`}
                      >
                        {errors.credit_score ? "Out of range" : creditBand(cs)}
                      </span>
                      <span>Excellent</span>
                    </div>
                  </div>
                </div>
              </Field>
            </div>
            <Field
              id="f-balance"
              label="Account balance"
              error={err("balance")}
              ok={ok("balance")}
            >
              <NumberInput
                {...field("balance")}
                min={0}
                step={0.01}
                prefix="$"
              />
            </Field>
            <Field
              id="f-estimated_salary"
              label="Estimated salary"
              error={err("estimated_salary")}
              ok={ok("estimated_salary")}
            >
              <NumberInput
                {...field("estimated_salary")}
                min={0}
                step={0.01}
                prefix="$"
              />
            </Field>
          </Section>

          <Section
            icon="clock"
            title="Relationship with the bank"
            note="How long and how deeply the customer is engaged."
          >
            <Field
              id="f-tenure"
              label="Tenure"
              hint="0–20 yrs"
              error={err("tenure")}
              ok={ok("tenure")}
            >
              <NumberInput {...field("tenure")} min={0} max={20} stepper />
            </Field>
            <Field
              id="f-products_number"
              label="Products held"
              hint="1–4"
              error={err("products_number")}
              ok={ok("products_number")}
            >
              <Pills
                id="f-products_number"
                value={form.products_number}
                options={[
                  [1, "1"],
                  [2, "2"],
                  [3, "3"],
                  [4, "4"],
                ]}
                onChange={(v) => {
                  setValue("products_number", v);
                  blur("products_number");
                }}
                onBlur={() => blur("products_number")}
                error={err("products_number")}
              />
            </Field>
            <Field
              id="f-credit_card"
              label="Has a credit card"
              error={err("credit_card")}
            >
              <Pills
                id="f-credit_card"
                value={form.credit_card}
                options={[
                  [1, "Yes"],
                  [0, "No"],
                ]}
                onChange={(v) => setValue("credit_card", v)}
                onBlur={() => blur("credit_card")}
                error={err("credit_card")}
              />
            </Field>
            <Field
              id="f-active_member"
              label="Active member"
              error={err("active_member")}
            >
              <Pills
                id="f-active_member"
                value={form.active_member}
                options={[
                  [1, "Yes"],
                  [0, "No"],
                ]}
                onChange={(v) => setValue("active_member", v)}
                onBlur={() => blur("active_member")}
                error={err("active_member")}
              />
            </Field>
          </Section>

          <div className="sticky bottom-3 z-20 -mx-2 flex flex-wrap items-center gap-3 rounded-2xl bg-white/95 backdrop-blur-md border border-slate-200 px-4 py-3 shadow-lg">
            <button
              type="submit"
              disabled={loading}
              className={`inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:scale-[0.98] disabled:opacity-60 text-white text-sm font-bold shadow-sm transition cursor-pointer ${ring}`}
            >
              {loading && (
                <svg
                  className="animate-spin w-4 h-4"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <circle
                    cx="12"
                    cy="12"
                    r="9"
                    stroke="currentColor"
                    strokeWidth="3"
                    opacity=".3"
                  />
                  <path
                    d="M21 12a9 9 0 00-9-9"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                </svg>
              )}
              {loading ? "Scoring customer..." : "Predict churn"}
            </button>
            <button
              type="button"
              onClick={handleReset}
              className={`px-4 py-2.5 rounded-xl text-slate-700 hover:bg-slate-100 text-sm font-semibold transition cursor-pointer ${ring}`}
            >
              Reset defaults
            </button>
            <span
              className="ml-auto flex items-center gap-2.5 text-xs font-semibold"
              aria-live="polite"
            >
              <svg
                viewBox="0 0 24 24"
                className="w-6 h-6 -rotate-90"
                aria-hidden="true"
              >
                <circle
                  cx="12"
                  cy="12"
                  r="9"
                  fill="none"
                  stroke="#e2e8f0"
                  strokeWidth="3"
                />
                <circle
                  cx="12"
                  cy="12"
                  r="9"
                  fill="none"
                  stroke={errorKeys.length ? "#f59e0b" : "#059669"}
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeDasharray={RING}
                  strokeDashoffset={RING * (1 - readyCount / TOTAL_CHECKED)}
                  style={{
                    transition: "stroke-dashoffset .4s ease, stroke .3s",
                  }}
                />
              </svg>
              <span
                className={
                  errorKeys.length === 0 ? "text-emerald-700" : "text-slate-700"
                }
              >
                {errorKeys.length === 0
                  ? "Ready to score"
                  : `${errorKeys.length} ${
                      errorKeys.length === 1 ? "field" : "fields"
                    } to fix`}
              </span>
            </span>
          </div>
        </form>

        <aside className="lg:col-span-4 lg:sticky lg:top-6 space-y-5">
          <div className={`${SURFACE} p-5 sm:p-6`}>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-[15px] font-bold text-slate-900">
                  Churn drivers to watch
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Highlights when the profile matches top model drivers.
                </p>
              </div>
              <span
                className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-bold tabular-nums border ${
                  signalsOn >= 3
                    ? "bg-rose-50 text-rose-800 border-rose-200"
                    : signalsOn >= 1
                      ? "bg-amber-50 text-amber-900 border-amber-200"
                      : "bg-emerald-50 text-emerald-800 border-emerald-200"
                }`}
              >
                {signalsOn} of 4
              </span>
            </div>
            <ul className="mt-4 space-y-2">
              {signals.map(([name, why, on]) => (
                <li
                  key={name}
                  className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 border transition-colors ${
                    on
                      ? "bg-amber-50/70 border-amber-200"
                      : "bg-slate-50/80 border-slate-200/70"
                  }`}
                >
                  <span
                    className={`flex items-center justify-center w-6 h-6 rounded-full shrink-0 transition-colors ${
                      on
                        ? "bg-amber-500 text-white"
                        : "bg-white border border-slate-300 text-transparent"
                    }`}
                  >
                    <svg
                      viewBox="0 0 20 20"
                      className="w-3.5 h-3.5"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path d="M8.2 13.6L4.8 10.2l1.2-1.2 2.2 2.2 5.8-5.8 1.2 1.2z" />
                    </svg>
                  </span>
                  <span className="min-w-0">
                    <span
                      className={`block text-sm font-semibold ${
                        on ? "text-slate-900" : "text-slate-700"
                      }`}
                    >
                      {name}
                    </span>
                    <span className="block text-xs text-slate-500">{why}</span>
                  </span>
                </li>
              ))}
            </ul>
            <p className="text-[11px] text-slate-400 mt-3">
              Directional guide only. Press Predict churn for the model score.
            </p>
          </div>

          <div className={`${SURFACE} p-5 sm:p-6`}>
            <h2 className="text-[15px] font-bold text-slate-900">
              Profile snapshot
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Derived features computed before inference.
            </p>
            {snap ? (
              <dl className="mt-3 divide-y divide-slate-100">
                {snap.map(([k, v]) => (
                  <div
                    key={k}
                    className="flex items-baseline justify-between gap-3 py-2.5"
                  >
                    <dt className="text-xs font-medium text-slate-600">{k}</dt>
                    <dd className="text-sm font-bold text-slate-900 text-right tabular-nums">
                      {v}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="mt-3 text-xs text-slate-600 rounded-xl border border-dashed border-slate-300 px-3 py-3">
                Fix the highlighted fields to see derived values.
              </p>
            )}
          </div>
        </aside>
      </div>

      {latestResult && (
        <div ref={resultRef} className="scroll-mt-6">
          <ResultCard
            key={
              latestResult.id ||
              `${latestResult.customer_name}-${latestResult.churn_percentage}-${latestResult.churn_probability}`
            }
            result={latestResult}
            onEdit={() =>
              topRef.current?.scrollIntoView({
                behavior: "smooth",
                block: "start",
              })
            }
          />
        </div>
      )}
    </div>
  );
}
