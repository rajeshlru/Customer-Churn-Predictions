import { useEffect, useMemo, useState } from "react";

const CV_MODELS = [
  { name: "GradientBoosting", auc: 0.8628, std: 0.0097, selected: true },
  { name: "RandomForest", auc: 0.8486, std: 0.013, selected: false },
  { name: "AdaBoost", auc: 0.8462, std: 0.0133, selected: false },
  { name: "SVC", auc: 0.8351, std: 0.0104, selected: false },
  { name: "LogisticRegression", auc: 0.7877, std: 0.0244, selected: false },
];

const TOP_FEATURES = [
  { name: "age", pct: 32.77, barClass: "bg-indigo-700" },
  { name: "products_number", pct: 26.65, barClass: "bg-blue-700" },
  { name: "balance_per_product", pct: 6.34, barClass: "bg-teal-600" },
  { name: "balance", pct: 5.7, barClass: "bg-amber-600" },
  { name: "active_member_0", pct: 5.27, barClass: "bg-rose-600" },
  { name: "country_Germany", pct: 5.07, barClass: "bg-violet-700" },
];

const PRODUCT_COHORTS = [
  { label: "1 Product", churnPct: 27.7, barClass: "bg-indigo-700" },
  { label: "2 Products", churnPct: 7.6, barClass: "bg-teal-600" },
  { label: "3 Products", churnPct: 82.7, barClass: "bg-rose-600" },
  { label: "4 Products", churnPct: 100.0, barClass: "bg-amber-600" },
];

const ENGINEERED_FIELDS = [
  {
    field: "balance_per_product",
    rule: "balance / products_number (0 when products_number is 0)",
  },
  {
    field: "salary_balance_ratio",
    rule: "estimated_salary / balance (median fill on zero/inf)",
  },
  { field: "age_group", rule: "<25, 25-34, 35-44, 45-54, 55-64, 65+" },
  { field: "tenure_bucket", rule: "0, 1-2, 3-5, 6-10, 10+ years" },
  { field: "high_balance", rule: "1 if balance > 75th percentile, else 0" },
];

const AX_MIN = 0.76;
const AX_MAX = 0.9;
const AX_TICKS = [0.76, 0.8, 0.84, 0.88];
const pos = (v) =>
  Math.max(0, Math.min(100, ((v - AX_MIN) / (AX_MAX - AX_MIN)) * 100));

function Readout({ items }) {
  return (
    <dl className="mt-auto grid grid-cols-3 divide-x divide-slate-200 rounded-xl bg-white border border-slate-200/80 text-center">
      {items.map(([k, v]) => (
        <div key={k} className="px-3 py-2.5">
          <dt className="text-[11px] text-slate-500">{k}</dt>
          <dd className="text-sm font-bold text-slate-900 mt-0.5 tabular-nums">
            {v}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export default function AnalyticsPage({ history = [] }) {
  const [selectedModel, setSelectedModel] = useState("GradientBoosting");
  const [selectedCohort, setSelectedCohort] = useState("3 Products");
  const [selectedFeature, setSelectedFeature] = useState("age");
  const [featureMode, setFeatureMode] = useState("each");
  const [cutoff, setCutoff] = useState(50);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() =>
      requestAnimationFrame(() => setReady(true)),
    );
    return () => cancelAnimationFrame(id);
  }, []);

  const activeModel =
    CV_MODELS.find((m) => m.name === selectedModel) || CV_MODELS[0];
  const best = CV_MODELS[0];
  const modelRank = CV_MODELS.findIndex((m) => m.name === activeModel.name) + 1;

  const activeCohort =
    PRODUCT_COHORTS.find((c) => c.label === selectedCohort) ||
    PRODUCT_COHORTS[2];
  const lowest = PRODUCT_COHORTS.reduce((a, b) =>
    b.churnPct < a.churnPct ? b : a,
  );
  const highest = PRODUCT_COHORTS.reduce((a, b) =>
    b.churnPct > a.churnPct ? b : a,
  );

  const activeFeature =
    TOP_FEATURES.find((f) => f.name === selectedFeature) || TOP_FEATURES[0];
  const featureIdx = TOP_FEATURES.findIndex(
    (f) => f.name === activeFeature.name,
  );
  const running = TOP_FEATURES.map((_, i) =>
    TOP_FEATURES.slice(0, i + 1).reduce((s, f) => s + f.pct, 0),
  );
  const cumulative = featureMode === "each";
  const axisMax = cumulative ? 40 : 100;
  const yTicks = cumulative ? [0, 10, 20, 30, 40] : [0, 25, 50, 75, 100];

  const logStats = useMemo(() => {
    const total = history.length;
    const probs = history.map((i) => i.churn_percentage || 0);
    const predictedChurn = probs.filter((p) => p >= cutoff).length;
    const lowRisk = history.filter((i) => i.risk_level === "Low").length;
    const highRisk = history.filter((i) => i.risk_level === "High").length;
    const avgProb =
      total > 0 ? (probs.reduce((a, b) => a + b, 0) / total).toFixed(1) : "0.0";
    const bins = Array.from({ length: 10 }, () => 0);
    probs.forEach((p) => {
      bins[Math.min(9, Math.max(0, Math.floor(p / 10)))] += 1;
    });
    return {
      total,
      predictedChurn,
      lowRisk,
      highRisk,
      avgProb,
      bins,
      maxBin: Math.max(1, ...bins),
    };
  }, [history, cutoff]);
  const sharePct =
    logStats.total > 0
      ? Math.round((logStats.predictedChurn / logStats.total) * 100)
      : 0;

  const grow = (pct, delay = 0) => ({
    width: ready ? `${pct}%` : "0%",
    transitionDelay: `${delay}ms`,
  });
  const focus =
    "focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500";

  return (
    <div className="space-y-8 bg-slate-50 rounded-3xl p-4 sm:p-6">
      <style>{`
        .an-range { -webkit-appearance: none; appearance: none; height: 6px; border-radius: 999px; cursor: pointer;
          background: linear-gradient(to right, #4338ca var(--fill), #e2e8f0 var(--fill)); }
        .an-range::-webkit-slider-thumb { -webkit-appearance: none; width: 20px; height: 20px; border-radius: 50%; background: #fff; border: 3px solid #4338ca; }
        .an-range::-moz-range-thumb { width: 15px; height: 15px; border-radius: 50%; background: #fff; border: 3px solid #4338ca; }
        .an-range:focus-visible { outline: 2px solid #4338ca; outline-offset: 4px; }
        @media (prefers-reduced-motion: reduce) { .an-t { transition: none !important; } }
      `}</style>

      <div className="bg-indigo-50/10 rounded-2xl border border-indigo-200 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Analytics
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Notebook run breakdown across 5-fold stratified CV models, top
            feature weights, product count churn rates, and live scored history.
          </p>
        </div>
        <div className="grid grid-cols-3 gap-3 shrink-0">
          {[
            [
              "CV Folds",
              "5-Fold",
              "bg-white border-slate-200/80",
              "text-slate-500",
              "text-slate-900",
            ],
            [
              "Best CV AUC",
              best.auc.toFixed(4),
              "bg-white border-indigo-200/80",
              "text-indigo-700",
              "text-indigo-950",
            ],
            [
              "Saved Log",
              logStats.total,
              "bg-white border-teal-200/80",
              "text-teal-800",
              "text-teal-950",
            ],
          ].map(([k, v, box, kc, vc]) => (
            <div key={k} className={`rounded-xl border px-4 py-3 ${box}`}>
              <div className={`text-[11px] font-medium ${kc}`}>{k}</div>
              <div
                className={`text-base sm:text-lg font-bold mt-0.5 tabular-nums ${vc}`}
              >
                {v}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
        <div className="lg:col-span-6 bg-sky-50/30 rounded-2xl border border-sky-200/20 p-6 sm:p-8 flex flex-col gap-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                5-Fold CV ROC-AUC by Model
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Dot is the mean across folds, the line is ± one standard
                deviation. Click a row to inspect.
              </p>
            </div>
            <span className="text-xs font-medium text-slate-500 shrink-0">
              StratifiedKFold
            </span>
          </div>

          <div className="flex-1 flex flex-col justify-between">
            <div className="flex-1 flex flex-col justify-between gap-1">
              {CV_MODELS.map((m) => {
                const on = m.name === activeModel.name;
                const tone = m.selected ? "bg-indigo-700" : "bg-slate-500";
                return (
                  <button
                    key={m.name}
                    type="button"
                    onClick={() => setSelectedModel(m.name)}
                    aria-pressed={on}
                    className={`w-full flex items-center gap-3 rounded-lg px-2 py-2 text-left transition cursor-pointer ${focus} ${on ? "bg-white shadow-sm" : "hover:bg-white/60"}`}
                  >
                    <span
                      className={`w-32 sm:w-36 shrink-0 text-xs truncate ${on ? "font-bold text-slate-900" : "font-medium text-slate-700"}`}
                    >
                      {m.name}
                    </span>
                    <span className="relative flex-1 h-6">
                      {AX_TICKS.map((t) => (
                        <span
                          key={t}
                          className="absolute inset-y-0 w-px bg-slate-300/80"
                          style={{ left: `${pos(t)}%` }}
                        />
                      ))}
                      <span
                        className={`an-t absolute top-1/2 h-0.5 -translate-y-1/2 rounded-full transition-all duration-700 ${on ? tone : "bg-slate-300"}`}
                        style={{
                          left: `${pos(m.auc - m.std)}%`,
                          width: ready
                            ? `${pos(m.auc + m.std) - pos(m.auc - m.std)}%`
                            : "0%",
                        }}
                      />
                      <span
                        className={`an-t absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white transition-all duration-700 ${tone} ${on ? "w-4 h-4 ring-2 ring-indigo-200" : "w-3 h-3"}`}
                        style={{
                          left: ready ? `${pos(m.auc)}%` : `${pos(AX_MIN)}%`,
                        }}
                      />
                    </span>
                    <span className="w-14 text-right text-xs font-bold text-slate-900 tabular-nums shrink-0">
                      {m.auc.toFixed(4)}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="flex items-center gap-3 px-2 mt-1">
              <span className="w-32 sm:w-36 shrink-0" />
              <span className="relative flex-1 h-4">
                {AX_TICKS.map((t) => (
                  <span
                    key={t}
                    className="absolute -translate-x-1/2 text-[10px] text-slate-400 tabular-nums"
                    style={{ left: `${pos(t)}%` }}
                  >
                    {t.toFixed(2)}
                  </span>
                ))}
              </span>
              <span className="w-14 shrink-0" />
            </div>
          </div>

          <Readout
            items={[
              ["Rank", `${modelRank} of ${CV_MODELS.length}`],
              ["Fold std", `±${activeModel.std.toFixed(4)}`],
              [
                "Gap to best",
                activeModel.name === best.name
                  ? "Best"
                  : (best.auc - activeModel.auc).toFixed(4),
              ],
            ]}
          />
        </div>

        <div className="lg:col-span-6 bg-amber-50/10 rounded-2xl border border-amber-200/20 p-6 sm:p-8 flex flex-col gap-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Churn Rate by Products Number
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Product count pattern explored in your EDA &amp; feature pipeline
            </p>
          </div>

          <div className="flex-1 flex flex-col justify-between gap-3">
            {PRODUCT_COHORTS.map((c, i) => {
              const on = c.label === activeCohort.label;
              return (
                <button
                  key={c.label}
                  type="button"
                  onClick={() => setSelectedCohort(c.label)}
                  aria-pressed={on}
                  className={`w-full text-left rounded-xl border p-3.5 transition cursor-pointer ${focus} ${on ? "bg-white border-indigo-300/20 shadow-sm" : "bg-white/70 border-amber-200/80 hover:bg-white"}`}
                >
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="font-bold text-slate-900">
                      {c.label}
                      {c.label === highest.label && (
                        <span className="ml-2 text-[10px] font-semibold text-rose-700">
                          highest
                        </span>
                      )}
                      {c.label === lowest.label && (
                        <span className="ml-2 text-[10px] font-semibold text-teal-700">
                          lowest
                        </span>
                      )}
                    </span>
                    <span className="font-bold text-slate-900 tabular-nums">
                      {c.churnPct.toFixed(1)}%
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      style={grow(c.churnPct, i * 60)}
                      className={`an-t h-full rounded-full transition-all duration-700 ease-out ${c.barClass}`}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          <Readout
            items={[
              ["Tier", activeCohort.label],
              ["Churn rate", `${activeCohort.churnPct.toFixed(1)}%`],
              [
                "Vs lowest tier",
                activeCohort.label === lowest.label
                  ? "Baseline"
                  : `${(activeCohort.churnPct / lowest.churnPct).toFixed(1)}×`,
              ],
            ]}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
        <div className="lg:col-span-7 bg-teal-50/10 rounded-2xl border border-teal-200/20 p-6 sm:p-8 flex flex-col gap-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Feature Importances Bar Chart
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Top feature weights from the trained tree classifier pipeline
              </p>
            </div>
            <div
              className="flex gap-1 bg-teal-100 p-1 rounded-xl text-xs shrink-0"
              role="group"
              aria-label="Chart view"
            >
              {[
                ["each", "Each"],
                ["total", "Running total"],
              ].map(([m, l]) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={featureMode === m}
                  onClick={() => setFeatureMode(m)}
                  className={`px-2.5 py-1 rounded-lg font-medium transition cursor-pointer ${focus} ${featureMode === m ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}
                >
                  {l}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-3 flex-1 min-h-[12rem]">
            <div className="relative w-8 shrink-0" aria-hidden="true">
              {yTicks.map((t) => (
                <span
                  key={t}
                  className="absolute right-0 translate-y-1/2 text-[10px] text-slate-400 tabular-nums"
                  style={{ bottom: `${(t / axisMax) * 100}%` }}
                >
                  {t}%
                </span>
              ))}
            </div>
            <div className="relative flex-1">
              {yTicks.map((t) => (
                <span
                  key={t}
                  className={`absolute inset-x-0 h-px ${t === 0 ? "bg-slate-300" : "bg-teal-100"}`}
                  style={{ bottom: `${(t / axisMax) * 100}%` }}
                />
              ))}
              <div className="absolute inset-0 grid grid-cols-6 gap-3 sm:gap-5 px-1">
                {TOP_FEATURES.map((f, i) => {
                  const on = f.name === activeFeature.name;
                  const value = cumulative ? f.pct : running[i];
                  const h = (value / axisMax) * 100;
                  return (
                    <button
                      key={f.name}
                      type="button"
                      onClick={() => setSelectedFeature(f.name)}
                      aria-pressed={on}
                      aria-label={`${f.name}, ${value.toFixed(2)}%`}
                      className={`group relative h-full cursor-pointer rounded-t ${focus}`}
                    >
                      <span
                        className={`an-t absolute left-0 right-0 text-center text-[11px] font-bold tabular-nums transition-all duration-700 ${on ? "text-slate-900" : "text-slate-500"}`}
                        style={{ bottom: ready ? `calc(${h}% + 4px)` : "4px" }}
                      >
                        {Number(value.toFixed(1))}%
                      </span>
                      <span
                        className={`an-t absolute bottom-0 left-1/2 -translate-x-1/2 w-full max-w-11 rounded-t-md transition-all duration-700 ease-out ${f.barClass} ${on ? "opacity-100" : "opacity-40 group-hover:opacity-70"}`}
                        style={{
                          height: ready ? `${h}%` : "0%",
                          transitionDelay: `${i * 60}ms`,
                        }}
                      />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <span className="w-8 shrink-0" />
            <div className="flex-1 grid grid-cols-6 gap-3 sm:gap-5 px-1 text-center">
              {TOP_FEATURES.map((f) => (
                <div
                  key={f.name}
                  title={f.name}
                  className={`text-[10px] sm:text-[11px] font-mono truncate ${f.name === activeFeature.name ? "text-slate-950 font-bold" : "text-slate-600"}`}
                >
                  {f.name}
                </div>
              ))}
            </div>
          </div>

          <Readout
            items={[
              ["Feature", `#${featureIdx + 1}`],
              ["Importance", `${activeFeature.pct}%`],
              [
                `Top ${featureIdx + 1} together`,
                `${running[featureIdx].toFixed(2)}%`,
              ],
            ]}
          />
        </div>

        <div className="lg:col-span-5 bg-violet-50/30 rounded-2xl border border-violet-200/30 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-slate-900">
              Probability Cutoff &amp; Log Summary
            </h2>
            <p className="text-xs text-slate-500 leading-relaxed">
              Test a probability cutoff against your current assessment history
              (default binary prediction cutoff: 50%).
            </p>

            <div className="rounded-xl bg-white border border-violet-200/80 p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <label
                  htmlFor="an-cutoff"
                  className="font-semibold text-slate-700"
                >
                  Churn Probability Cutoff
                </label>
                <span className="font-bold text-indigo-800 text-sm tabular-nums">
                  {cutoff}%
                </span>
              </div>
              <input
                id="an-cutoff"
                type="range"
                min={0}
                max={100}
                step={5}
                value={cutoff}
                className="an-range w-full"
                style={{ "--fill": `${cutoff}%` }}
                onChange={(e) => setCutoff(Number(e.target.value))}
              />

              {logStats.total === 0 ? (
                <p className="text-xs text-slate-500 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-3 leading-relaxed">
                  No saved assessments yet. Score a customer and the spread of
                  probabilities will show up here.
                </p>
              ) : (
                <div className="space-y-1">
                  <div
                    className="relative h-20 w-full flex items-end gap-1 border-b border-slate-300"
                    role="img"
                    aria-label="Spread of saved churn probabilities"
                  >
                    {logStats.bins.map((n, i) => {
                      const lo = i * 10;
                      const hi = lo + 10;
                      const tone =
                        lo >= cutoff
                          ? "bg-rose-500"
                          : hi > cutoff
                            ? "bg-rose-300"
                            : "bg-indigo-300";
                      return (
                        <div
                          key={i}
                          className="flex-1 flex items-end h-full min-w-0"
                          title={`${lo}–${hi}%: ${n}`}
                        >
                          <div
                            className={`an-t w-full rounded-t transition-all duration-500 ${tone}`}
                            style={{
                              height:
                                n === 0
                                  ? "2px"
                                  : `${(n / logStats.maxBin) * 100}%`,
                              opacity: n === 0 ? 0.4 : 1,
                            }}
                          />
                        </div>
                      );
                    })}
                    <div
                      className="an-t absolute top-0 bottom-0 w-px bg-slate-800 pointer-events-none transition-all duration-300"
                      style={{ left: `${cutoff}%` }}
                    />
                  </div>
                  <div className="relative h-4 w-full text-[10px] text-slate-400 tabular-nums">
                    <span className="absolute left-0">0%</span>
                    <span className="absolute left-1/2 -translate-x-1/2">
                      50%
                    </span>
                    <span className="absolute right-0">100%</span>
                  </div>
                </div>
              )}
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl bg-rose-50 border border-rose-200/80 p-3">
                <div className="text-[11px] text-rose-800 font-medium">
                  Above {cutoff}%
                </div>
                <div className="text-lg font-bold text-rose-950 mt-1 tabular-nums">
                  {logStats.predictedChurn}
                </div>
              </div>
              <div className="rounded-xl bg-teal-50 border border-teal-200/80 p-3">
                <div className="text-[11px] text-teal-800 font-medium">
                  Low Risk Log
                </div>
                <div className="text-lg font-bold text-teal-950 mt-1 tabular-nums">
                  {logStats.lowRisk}
                </div>
              </div>
              <div className="rounded-xl bg-white border border-slate-200/80 p-3">
                <div className="text-[11px] text-slate-600 font-medium">
                  Mean Churn
                </div>
                <div className="text-lg font-bold text-slate-900 mt-1 tabular-nums">
                  {logStats.avgProb}%
                </div>
              </div>
            </div>

            {logStats.total > 0 && (
              <p className="text-xs text-slate-600">
                {sharePct}% of {logStats.total} saved assessments sit at or
                above {cutoff}%. {logStats.highRisk} are labelled High risk.
              </p>
            )}
          </div>

          <div className="space-y-2.5 pt-3 border-t border-violet-200">
            <div className="text-xs font-bold text-slate-900">
              Engineered Columns in Notebook
            </div>
            <div className="space-y-1">
              {ENGINEERED_FIELDS.map((item) => (
                <div
                  key={item.field}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg px-2 py-1.5 -mx-2 hover:bg-white/70"
                >
                  <code className="font-mono text-slate-900 bg-white px-1.5 py-0.5 rounded text-[11px]">
                    {item.field}
                  </code>
                  <span className="text-[11px] text-slate-500">
                    {item.rule}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
