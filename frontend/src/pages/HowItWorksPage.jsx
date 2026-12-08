import { useMemo, useState } from "react";

const PIPELINE_STEPS = [
  {
    id: "input",
    number: "01",
    label: "Validated Input",
    cardActive: "bg-sky-50/90 border-sky-300 ring-1 ring-sky-200",
    stepColor: "text-sky-700",
    badgeClass: "bg-sky-50 text-sky-800 border-sky-200",
    dotClass: "bg-sky-600",
    headline: "Schema & range validation before model execution",
    summary:
      "Form inputs or CSV batches are validated for ranges and types before reaching the API.",
    checks: [
      "Verifies numeric bounds for credit score, age, tenure, balance, and salary.",
      "Normalizes categorical labels like country and active status.",
      "Rejects malformed rows early so partial or corrupt records never pollute scoring.",
    ],
    artifact: "Validated customer payload / batch dataframe",
  },
  {
    id: "features",
    number: "02",
    label: "Feature Engineering",
    cardActive: "bg-indigo-50/90 border-indigo-300 ring-1 ring-indigo-200",
    stepColor: "text-indigo-700",
    badgeClass: "bg-indigo-50 text-indigo-800 border-indigo-200",
    dotClass: "bg-indigo-600",
    headline: "Domain ratios and behavioral buckets derived from raw fields",
    summary:
      "Computes balance_per_product, salary_balance_ratio, age_group, tenure_bucket, and high_balance.",
    checks: [
      "balance_per_product captures capital concentration across active accounts.",
      "salary_balance_ratio compares account holdings against estimated annual income.",
      "age_group, tenure_bucket, and high_balance group customers into practical risk bands.",
    ],
    artifact: "Engineered domain features + original customer attributes",
  },
  {
    id: "preprocessing",
    number: "03",
    label: "Preprocessing",
    cardActive: "bg-amber-50/90 border-amber-300 ring-1 ring-amber-200",
    stepColor: "text-amber-800",
    badgeClass: "bg-amber-50 text-amber-900 border-amber-200",
    dotClass: "bg-amber-600",
    headline: "Consistent scaling and encoding inside the ML pipeline",
    summary:
      "Applies imputation, StandardScaler for numeric columns, and OneHotEncoder for categories.",
    checks: [
      "Handles missing values cleanly without leaking validation or test statistics.",
      "Scales continuous metrics with StandardScaler for balanced numerical behavior.",
      "Encodes categorical columns via OneHotEncoder so tree and linear models align.",
    ],
    artifact: "Transformed feature matrix ready for inference",
  },
  {
    id: "scoring",
    number: "04",
    label: "Churn Scoring",
    cardActive: "bg-emerald-50/90 border-emerald-300 ring-1 ring-emerald-200",
    stepColor: "text-emerald-700",
    badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
    dotClass: "bg-emerald-600",
    headline: "GradientBoostingClassifier probability mapped to risk tiers",
    summary:
      "GradientBoostingClassifier outputs churn class and probability mapped to Low, Medium, or High risk.",
    checks: [
      "Computes churn probability from sequential boosted decision trees.",
      "Maps predicted probabilities into Low, Medium, and High risk buckets.",
      "Returns structured results for both single assessments and batch CSV uploads.",
    ],
    artifact: "Churn probability (%) + risk tier label",
  },
];

const FEATURE_IMPORTANCE = [
  {
    rank: 1,
    name: "age",
    pct: 32.77,
    kind: "Demographic",
    accentPill: "bg-indigo-50 text-indigo-800 border-indigo-200",
    activeCard: "border-indigo-300 bg-indigo-50/70 ring-1 ring-indigo-200",
    bar: "bg-indigo-600",
    takeaway:
      "Single strongest predictor; churn rises noticeably in older age brackets.",
    howModelUses:
      "Boosted trees split across age thresholds and age_group buckets to capture life-stage shifts in banking needs.",
    whatToCheck:
      "Customers in mid-to-late age brackets paired with low active engagement or shifting product counts.",
    retentionAction:
      "Review relationship tier benefits, dedicated support, and account simplicity early.",
  },
  {
    rank: 2,
    name: "products_number",
    pct: 26.65,
    kind: "Account Mix",
    accentPill: "bg-sky-50 text-sky-800 border-sky-200",
    activeCard: "border-sky-300 bg-sky-50/70 ring-1 ring-sky-200",
    bar: "bg-sky-600",
    takeaway:
      "Second largest driver; multi-product holding shifts churn risk sharply.",
    howModelUses:
      "Splits on number of bank products held alongside balance_per_product to distinguish healthy multi-use from over-bundled accounts.",
    whatToCheck:
      "Accounts holding 3 or more products where usage or balance concentration looks unbalanced.",
    retentionAction:
      "Audit unused add-on products and check if customers added products without clear ongoing value.",
  },
  {
    rank: 3,
    name: "balance_per_product",
    pct: 6.34,
    kind: "Engineered Ratio",
    accentPill: "bg-emerald-50 text-emerald-800 border-emerald-200",
    activeCard: "border-emerald-300 bg-emerald-50/70 ring-1 ring-emerald-200",
    bar: "bg-emerald-600",
    takeaway:
      "Engineered ratio showing how heavily funds are concentrated per product.",
    howModelUses:
      "Computed as balance divided by products_number (safe zero handling when products_number is 0) before scaling.",
    whatToCheck:
      "High capital parked in a single product or thinly spread balances across multiple products.",
    retentionAction:
      "Offer tailored yield, fee waivers, or clear cross-account allocation options.",
  },
  {
    rank: 4,
    name: "balance",
    pct: 5.7,
    kind: "Account Balance",
    accentPill: "bg-amber-50 text-amber-900 border-amber-200",
    activeCard: "border-amber-300 bg-amber-50/70 ring-1 ring-amber-200",
    bar: "bg-amber-500",
    takeaway:
      "Account balance level helps separate high-value accounts at risk of exit.",
    howModelUses:
      "Used both as a scaled continuous feature and to flag high_balance tiers above the 75th percentile.",
    whatToCheck:
      "Significant balances sitting idle or shifting away from expected salary-to-balance patterns.",
    retentionAction:
      "Prioritize proactive outreach for high-balance profiles showing early churn probability.",
  },
  {
    rank: 5,
    name: "active_member_0",
    pct: 5.27,
    kind: "Engagement",
    accentPill: "bg-rose-50 text-rose-800 border-rose-200",
    activeCard: "border-rose-300 bg-rose-50/70 ring-1 ring-rose-200",
    bar: "bg-rose-500",
    takeaway:
      "Inactive membership flags lower day-to-day engagement with the bank.",
    howModelUses:
      "One-hot encoded indicator from active_member showing customers who are not actively engaged.",
    whatToCheck:
      "Inactive status (0) combined with higher age or non-zero account balance.",
    retentionAction:
      "Re-engage with lightweight check-ins, auto-pay or alert setup, and relevant perks.",
  },
  {
    rank: 6,
    name: "country_Germany",
    pct: 5.07,
    kind: "Region",
    accentPill: "bg-violet-50 text-violet-800 border-violet-200",
    activeCard: "border-violet-300 bg-violet-50/70 ring-1 ring-violet-200",
    bar: "bg-violet-600",
    takeaway:
      "Regional indicator reflecting higher churn tendency in German records.",
    howModelUses:
      "One-hot encoded country column after SimpleImputer and OneHotEncoder inside the pipeline.",
    whatToCheck:
      "Regional cohort comparisons when evaluating batch CSV uploads across countries.",
    retentionAction:
      "Compare local pricing, product fit, and service expectations against baseline cohorts.",
  },
];

const SAMPLE_PRESETS = [
  {
    label: "Elevated Risk",
    data: {
      age: 52,
      products: 3,
      balance: 138000,
      salary: 64000,
      tenure: 4,
      active: false,
    },
  },
  {
    label: "Steady Core",
    data: {
      age: 34,
      products: 2,
      balance: 72000,
      salary: 85000,
      tenure: 7,
      active: true,
    },
  },
  {
    label: "Zero-Balance New",
    data: {
      age: 27,
      products: 1,
      balance: 0,
      salary: 48000,
      tenure: 1,
      active: true,
    },
  },
];

const MAX_PCT = FEATURE_IMPORTANCE[0].pct;
const CUTOFF = 127000;
const eur = (n) => "€" + Math.round(n).toLocaleString("en-US");
const ageGroup = (a) =>
  a < 30 ? "under_30" : a < 45 ? "30_44" : a < 60 ? "45_59" : "60_plus";
const tenureBucket = (t) => (t <= 2 ? "new" : t <= 6 ? "established" : "loyal");

function Slider({
  label,
  value,
  min,
  max,
  step,
  display,
  accentClass,
  onChange,
}) {
  return (
    <label className="block space-y-1.5">
      <div className="flex items-baseline justify-between text-xs">
        <span className="font-medium text-slate-600">{label}</span>
        <span className="font-bold text-slate-900 tabular-nums">{display}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className={`w-full h-1.5 bg-slate-200 rounded-lg cursor-pointer ${accentClass}`}
      />
    </label>
  );
}

export default function HowItWorksPage() {
  const [selectedStepId, setSelectedStepId] = useState("features");
  const [selectedFeatureName, setSelectedFeatureName] = useState("age");
  const [sortMode, setSortMode] = useState("importance");
  const [customer, setCustomer] = useState(SAMPLE_PRESETS[0].data);

  const updateField = (key) => (val) =>
    setCustomer((prev) => ({ ...prev, [key]: val }));

  const stepIdx = Math.max(
    0,
    PIPELINE_STEPS.findIndex((s) => s.id === selectedStepId),
  );
  const activeStep = PIPELINE_STEPS[stepIdx];

  const orderedFeatures = useMemo(() => {
    const list = [...FEATURE_IMPORTANCE];
    return sortMode === "name"
      ? list.sort((a, b) => a.name.localeCompare(b.name))
      : list.sort((a, b) => b.pct - a.pct);
  }, [sortMode]);

  const activeFeature =
    FEATURE_IMPORTANCE.find((f) => f.name === selectedFeatureName) ||
    FEATURE_IMPORTANCE[0];

  const bpp = customer.products > 0 ? customer.balance / customer.products : 0;
  const isHighBalance = customer.balance > CUTOFF;

  const derived = [
    {
      name: "balance_per_product",
      value: eur(bpp),
      box: "bg-emerald-50/70 border-emerald-200/80",
      labelColor: "text-emerald-800",
    },
    {
      name: "salary_balance_ratio",
      value: (customer.balance / customer.salary).toFixed(2),
      box: "bg-sky-50/70 border-sky-200/80",
      labelColor: "text-sky-800",
    },
    {
      name: "age_group",
      value: ageGroup(customer.age),
      box: "bg-indigo-50/70 border-indigo-200/80",
      labelColor: "text-indigo-800",
    },
    {
      name: "tenure_bucket",
      value: tenureBucket(customer.tenure),
      box: "bg-violet-50/70 border-violet-200/80",
      labelColor: "text-violet-800",
    },
    {
      name: "high_balance",
      value: isHighBalance ? "Yes" : "No",
      box: "bg-amber-50/70 border-amber-200/80",
      labelColor: "text-amber-900",
    },
  ];

  const signals = [
    customer.age >= 45 && {
      name: "age",
      why: `Age ${customer.age}`,
      pill: "border-indigo-200 bg-indigo-50/80 text-indigo-900 hover:bg-indigo-100/70",
    },
    customer.products >= 3 && {
      name: "products_number",
      why: `${customer.products} products`,
      pill: "border-sky-200 bg-sky-50/80 text-sky-900 hover:bg-sky-100/70",
    },
    isHighBalance && {
      name: "balance",
      why: "High balance",
      pill: "border-amber-200 bg-amber-50/80 text-amber-950 hover:bg-amber-100/70",
    },
    !customer.active && {
      name: "active_member_0",
      why: "Inactive member",
      pill: "border-rose-200 bg-rose-50/80 text-rose-900 hover:bg-rose-100/70",
    },
  ].filter(Boolean);

  return (
    <div className="space-y-7">
      <section className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-7">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-1.5 max-w-2xl">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              How It Works
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              End-to-end ML pipeline, feature engineering steps, and top churn
              drivers.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 shrink-0">
            <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-4 py-3">
              <div className="text-[11px] font-medium text-slate-500">
                Dataset Size
              </div>
              <div className="text-base sm:text-lg font-bold text-slate-900 mt-0.5 tabular-nums">
                10,000
              </div>
            </div>

            <div className="rounded-xl bg-indigo-50/70 border border-indigo-200/80 px-4 py-3">
              <div className="text-[11px] font-medium text-indigo-700">
                Test ROC-AUC
              </div>
              <div className="text-base sm:text-lg font-bold text-indigo-950 mt-0.5 tabular-nums">
                0.8692
              </div>
            </div>

            <div className="rounded-xl bg-emerald-50/70 border border-emerald-200/80 px-4 py-3">
              <div className="text-[11px] font-medium text-emerald-800">
                Test Accuracy
              </div>
              <div className="text-base sm:text-lg font-bold text-emerald-950 mt-0.5 tabular-nums">
                86.80%
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-7 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Inference Pipeline Flow
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Select any stage to explore what happens to customer data
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-400 hidden sm:inline mr-1">
              Stage {stepIdx + 1} of {PIPELINE_STEPS.length}
            </span>
            <button
              type="button"
              onClick={() =>
                setSelectedStepId(
                  PIPELINE_STEPS[
                    (stepIdx - 1 + PIPELINE_STEPS.length) %
                      PIPELINE_STEPS.length
                  ].id,
                )
              }
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 font-medium cursor-pointer"
            >
              Prev
            </button>
            <button
              type="button"
              onClick={() =>
                setSelectedStepId(
                  PIPELINE_STEPS[(stepIdx + 1) % PIPELINE_STEPS.length].id,
                )
              }
              className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 font-medium cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {PIPELINE_STEPS.map((step, idx) => {
            const isCurrent = step.id === activeStep.id;
            const isPast = idx < stepIdx;
            return (
              <button
                key={step.id}
                type="button"
                onClick={() => setSelectedStepId(step.id)}
                className={`w-full text-left rounded-xl border p-4 transition-colors cursor-pointer ${
                  isCurrent
                    ? `${step.cardActive} text-slate-900`
                    : isPast
                      ? "bg-white text-slate-800 border-slate-200 hover:bg-slate-50"
                      : "bg-slate-50/70 text-slate-800 border-slate-200/80 hover:bg-slate-100/70"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className={`text-xs font-bold ${step.stepColor}`}>
                    Step {step.number}
                  </span>
                  <span className="text-[11px] px-2 py-0.5 rounded bg-white text-slate-600 border border-slate-200/80">
                    {isPast ? "Done" : step.id}
                  </span>
                </div>
                <div className="text-sm font-semibold mt-2 text-slate-900">
                  {step.label}
                </div>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start rounded-2xl border border-slate-200 bg-slate-50/60 p-5">
          <div className="lg:col-span-7 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`text-xs font-semibold px-3 py-1 rounded-md border ${activeStep.badgeClass}`}
              >
                Stage {activeStep.number} · {activeStep.label}
              </span>
              <span className="text-xs text-slate-500">
                Output:{" "}
                <strong className="text-slate-800">
                  {activeStep.artifact}
                </strong>
              </span>
            </div>

            <h3 className="text-base font-bold text-slate-900">
              {activeStep.headline}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              {activeStep.summary}
            </p>
          </div>

          <ul className="lg:col-span-5 space-y-2 text-xs text-slate-700 lg:border-l lg:border-slate-200/80 lg:pl-5">
            {activeStep.checks.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2.5 leading-relaxed"
              >
                <span
                  className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${activeStep.dotClass}`}
                />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="text-xs font-semibold text-slate-800">
            Engineered Features Added in Step 02:
          </div>
          <div className="flex flex-wrap gap-2">
            {[
              {
                name: "balance_per_product",
                tone: "bg-emerald-50 text-emerald-800 border-emerald-200",
              },
              {
                name: "salary_balance_ratio",
                tone: "bg-sky-50 text-sky-800 border-sky-200",
              },
              {
                name: "age_group",
                tone: "bg-indigo-50 text-indigo-800 border-indigo-200",
              },
              {
                name: "tenure_bucket",
                tone: "bg-violet-50 text-violet-800 border-violet-200",
              },
              {
                name: "high_balance",
                tone: "bg-amber-50 text-amber-900 border-amber-200",
              },
            ].map((feat) => (
              <code
                key={feat.name}
                className={`text-xs font-medium px-2.5 py-1 rounded-lg border ${
                  stepIdx >= 1
                    ? feat.tone
                    : "bg-slate-50 text-slate-500 border-slate-200/80"
                }`}
              >
                {feat.name}
              </code>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Try a Sample Customer
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Adjust the fields or pick a preset to see how raw attributes map
              into engineered features.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            {SAMPLE_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => setCustomer(preset.data)}
                className="px-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50/70 hover:bg-slate-100 text-slate-700 font-medium transition-colors cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 rounded-xl bg-slate-50/70 border border-slate-200/80 p-5 space-y-4">
            <Slider
              label="Age"
              value={customer.age}
              min={18}
              max={92}
              step={1}
              display={`${customer.age} yrs`}
              accentClass="accent-indigo-600"
              onChange={updateField("age")}
            />
            <Slider
              label="Products held"
              value={customer.products}
              min={1}
              max={4}
              step={1}
              display={customer.products}
              accentClass="accent-sky-600"
              onChange={updateField("products")}
            />
            <Slider
              label="Balance"
              value={customer.balance}
              min={0}
              max={250000}
              step={1000}
              display={eur(customer.balance)}
              accentClass="accent-amber-600"
              onChange={updateField("balance")}
            />
            <Slider
              label="Estimated salary"
              value={customer.salary}
              min={10000}
              max={200000}
              step={1000}
              display={eur(customer.salary)}
              accentClass="accent-emerald-600"
              onChange={updateField("salary")}
            />
            <Slider
              label="Tenure"
              value={customer.tenure}
              min={0}
              max={10}
              step={1}
              display={`${customer.tenure} yrs`}
              accentClass="accent-violet-600"
              onChange={updateField("tenure")}
            />

            <div className="flex items-center justify-between pt-1">
              <span className="text-xs font-medium text-slate-600">
                Active member
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={customer.active}
                onClick={() => updateField("active")(!customer.active)}
                className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer ${
                  customer.active ? "bg-emerald-600" : "bg-slate-300"
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform ${
                    customer.active ? "translate-x-5" : ""
                  }`}
                />
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-5">
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {derived.map((item) => (
                <div
                  key={item.name}
                  className={`rounded-xl border px-4 py-3 ${item.box}`}
                >
                  <dt className={`font-mono text-[11px] ${item.labelColor}`}>
                    {item.name}
                  </dt>
                  <dd className="text-base font-bold text-slate-900 mt-0.5 tabular-nums">
                    {item.value}
                  </dd>
                </div>
              ))}

              <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-4 py-3 flex items-center justify-between">
                <div>
                  <dt className="text-[11px] text-slate-500">
                    Active risk signals
                  </dt>
                  <dd className="text-base font-bold text-slate-900 tabular-nums">
                    {signals.length} of 4
                  </dd>
                </div>
                <div className="flex gap-1.5" aria-hidden="true">
                  {[
                    "bg-indigo-500",
                    "bg-sky-500",
                    "bg-amber-500",
                    "bg-rose-500",
                  ].map((dotColor, idx) => (
                    <span
                      key={dotColor}
                      className={`w-2.5 h-5 rounded-full ${
                        idx < signals.length ? dotColor : "bg-slate-200"
                      }`}
                    />
                  ))}
                </div>
              </div>
            </dl>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-800">
                Triggered Drivers (click to inspect below)
              </div>
              {signals.length === 0 ? (
                <p className="text-xs text-slate-500 rounded-xl border border-dashed border-slate-300 px-4 py-3">
                  No major churn drivers triggered for this profile. Try raising
                  age or product count.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {signals.map((s) => (
                    <button
                      key={s.name}
                      type="button"
                      onClick={() => {
                        setSelectedFeatureName(s.name);
                        document.getElementById("hiw-drivers")?.scrollIntoView({
                          behavior: "smooth",
                          block: "start",
                        });
                      }}
                      className={`text-left rounded-xl border px-3.5 py-2 transition-colors cursor-pointer ${s.pill}`}
                    >
                      <span className="block font-mono text-xs font-semibold">
                        {s.name}
                      </span>
                      <span className="block text-[11px] opacity-80">
                        {s.why}
                      </span>
                    </button>
                  ))}
                </div>
              )}
              <p className="text-[11px] text-slate-400">
                Sample cutoff shown at {eur(CUTOFF)}; production model uses the
                training set 75th percentile.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section
        id="hiw-drivers"
        className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start scroll-mt-6"
      >
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-slate-900">
                Top Model Feature Drivers
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Click a feature to view details on the right
              </p>
            </div>

            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs shrink-0">
              {[
                ["importance", "Weight"],
                ["name", "A–Z"],
              ].map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setSortMode(mode)}
                  className={`px-2.5 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                    sortMode === mode
                      ? "bg-white text-slate-900 shadow-2xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5">
            {orderedFeatures.map((f) => {
              const chosen = f.name === activeFeature.name;
              return (
                <button
                  key={f.name}
                  type="button"
                  onClick={() => setSelectedFeatureName(f.name)}
                  className={`w-full text-left rounded-xl border px-4 py-3 transition-colors cursor-pointer ${
                    chosen
                      ? `${f.activeCard} text-slate-900`
                      : "bg-slate-50/60 text-slate-900 border-slate-200/80 hover:bg-slate-100/70"
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-7 h-7 rounded-lg text-xs font-bold flex items-center justify-center shrink-0 bg-white text-slate-800 border border-slate-200/90 tabular-nums">
                        #{f.rank}
                      </span>
                      <div className="min-w-0">
                        <div className="font-mono text-xs sm:text-sm font-semibold text-slate-900 truncate">
                          {f.name}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {f.kind}
                        </div>
                      </div>
                    </div>

                    <span className="text-xs sm:text-sm font-bold text-slate-900 tabular-nums shrink-0">
                      {f.pct}%
                    </span>
                  </div>

                  <div className="mt-2.5 h-1.5 rounded-full bg-white/90 border border-slate-200/60 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${f.bar}`}
                      style={{ width: `${(f.pct / MAX_PCT) * 100}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 sm:p-7 space-y-5 lg:sticky lg:top-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200/80">
            <div>
              <div className="font-mono text-lg font-bold text-slate-900">
                {activeFeature.name}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                Rank #{activeFeature.rank} · {activeFeature.kind}
              </div>
            </div>
            <span
              className={`text-xs font-semibold px-3 py-1 rounded-full border tabular-nums ${activeFeature.accentPill}`}
            >
              {activeFeature.pct}% importance
            </span>
          </div>

          <p className="text-sm text-slate-700 leading-relaxed">
            {activeFeature.takeaway}
          </p>

          <div
            className="h-2 rounded-full bg-slate-100 overflow-hidden"
            aria-hidden="true"
          >
            <div
              className={`h-full rounded-full ${activeFeature.bar}`}
              style={{ width: `${(activeFeature.pct / MAX_PCT) * 100}%` }}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-xl bg-slate-50/70 border border-slate-200/80 p-4 space-y-1.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                How Model Uses It
              </div>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                {activeFeature.howModelUses}
              </p>
            </div>

            <div className="rounded-xl bg-slate-50/70 border border-slate-200/80 p-4 space-y-1.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                What To Check
              </div>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
                {activeFeature.whatToCheck}
              </p>
            </div>
          </div>

          <div
            className={`rounded-xl border p-4 text-xs sm:text-sm text-slate-700 leading-relaxed ${activeFeature.activeCard}`}
          >
            <strong className="text-slate-900">Retention Signal:</strong>{" "}
            {activeFeature.retentionAction}
          </div>
        </div>
      </section>
    </div>
  );
}
