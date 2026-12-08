import { useMemo, useState } from "react";

const SAMPLE_CUSTOMERS = [
  {
    title: "Low Risk Profile",
    subtitle: "Claire Moreau · France",
    tierLabel: "Low",
    tierClass: "text-emerald-800 bg-emerald-50 border border-emerald-200/80",
    accentBorder: "hover:border-emerald-300",
    summary: "Active member with 2 products and 7 years tenure.",
    payload: {
      customer_name: "Claire Moreau",
      credit_score: 735,
      country: "France",
      gender: "Female",
      age: 31,
      tenure: 7,
      balance: 0,
      products_number: 2,
      credit_card: 1,
      active_member: 1,
      estimated_salary: 122000,
    },
  },
  {
    title: "Borderline Profile",
    subtitle: "Mateo Silva · Spain",
    tierLabel: "Moderate",
    tierClass: "text-emerald-800 bg-emerald-50 border border-emerald-200/80",
    accentBorder: "hover:border-emerald-300",
    summary: "Inactive member holding $96k across a single product.",
    payload: {
      customer_name: "Mateo Silva",
      credit_score: 740,
      country: "Germany",
      gender: "Female",
      age: 42,
      tenure: 20,
      balance: 96000,
      products_number: 1,
      credit_card: 0,
      active_member: 0,
      estimated_salary: 9999,
    },
  },
  {
    title: "High Risk Profile",
    subtitle: "Lukas Weber · Germany",
    tierLabel: "High",
    tierClass: "text-emerald-800 bg-emerald-50 border border-emerald-200/80",
    accentBorder: "hover:border-emerald-300",
    summary: "Age 55, inactive status, $148.5k balance, and 3 products.",
    payload: {
      customer_name: "Lukas Weber",
      credit_score: 545,
      country: "Germany",
      gender: "Female",
      age: 55,
      tenure: 2,
      balance: 148500,
      products_number: 3,
      credit_card: 0,
      active_member: 0,
      estimated_salary: 58000,
    },
  },
];

const CHURN_DRIVERS = [
  {
    id: "age-activity",
    num: "01",
    title: "Age & Activity",
    detail: "Older or inactive members show noticeably higher churn rates.",
    filterTier: "High",
  },
  {
    id: "product-count",
    num: "02",
    title: "Product Count",
    detail:
      "Customers holding 3+ products often signal friction or rebalancing.",
    filterTier: "Medium",
  },
  {
    id: "balance-ratio",
    num: "03",
    title: "Balance per Product",
    detail: "Large balances with low engagement merit early outreach.",
    filterTier: "ALL",
  },
];

export default function OverviewPage({
  history,
  onNavigate,
  onRunSample,
  loading,
}) {
  const [selectedTier, setSelectedTier] = useState("ALL");
  const [activeDriver, setActiveDriver] = useState(null);
  const [runningTitle, setRunningTitle] = useState("");

  const total = history.length;
  const highRisk = history.filter((item) => item.risk_level === "High").length;
  const mediumRisk = history.filter(
    (item) => item.risk_level === "Medium",
  ).length;
  const lowRisk = history.filter((item) => item.risk_level === "Low").length;

  const avgProb =
    total > 0
      ? (
          history.reduce((sum, item) => sum + item.churn_percentage, 0) / total
        ).toFixed(1)
      : "0.0";

  const lowPct = total > 0 ? Math.round((lowRisk / total) * 100) : 0;
  const medPct = total > 0 ? Math.round((mediumRisk / total) * 100) : 0;
  const highPct = total > 0 ? Math.max(0, 100 - lowPct - medPct) : 0;

  const recentList = useMemo(() => {
    const items =
      selectedTier === "ALL"
        ? history
        : history.filter((item) => item.risk_level === selectedTier);
    return items.slice(0, 5);
  }, [history, selectedTier]);

  const triggerSample = async (sample) => {
    setRunningTitle(sample.title);
    try {
      await onRunSample(sample.payload);
    } finally {
      setRunningTitle("");
    }
  };

  const handleDriverClick = (driver) => {
    if (activeDriver === driver.id) {
      setActiveDriver(null);
      setSelectedTier("ALL");
      return;
    }
    setActiveDriver(driver.id);
    setSelectedTier(driver.filterTier);
  };

  return (
    <div className="space-y-9">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-6 pb-6 border-b border-slate-200">
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
            Customer Churn Overview
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Overview
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl leading-relaxed">
            Monitor churn risk across evaluated customers, test sample profiles,
            and jump into single or batch scoring.
          </p>
        </div>

        <div className="flex items-center gap-3.5">
          <button
            type="button"
            onClick={() => onNavigate("batch-scoring")}
            className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-sm font-medium transition cursor-pointer"
          >
            Batch CSV
          </button>
          <button
            type="button"
            onClick={() => onNavigate("new-assessment")}
            className="px-5 py-2.5 rounded-xl bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium transition cursor-pointer"
          >
            + New Assessment
          </button>
        </div>
      </div>

      {/* 4 Key Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-7">
          <div className="text-xs font-semibold text-blue-700">
            Total Assessments
          </div>
          <div className="text-3xl font-bold text-slate-900 mt-3">{total}</div>
          <div className="text-xs text-slate-500 mt-2.5">
            Evaluated customer records
          </div>
        </div>

        <div className="bg-white rounded-2xl p-7">
          <div className="text-xs font-semibold text-emerald-700">Low Risk</div>
          <div className="text-3xl font-bold text-emerald-700 mt-3">
            {lowRisk}
          </div>
          <div className="text-xs text-slate-500 mt-2.5">
            {lowPct}% below 35% churn probability
          </div>
        </div>

        <div className="bg-white rounded-2xl p-7">
          <div className="text-xs font-semibold text-rose-700">High Risk</div>
          <div className="text-3xl font-bold text-rose-700 mt-3">
            {highRisk}
          </div>
          <div className="text-xs text-slate-500 mt-2.5">
            {highPct}% at 60%+ churn probability
          </div>
        </div>

        <div className="bg-white rounded-2xl p-7">
          <div className="text-xs font-semibold text-amber-700">
            Average Churn Risk
          </div>
          <div className="text-3xl font-bold text-amber-700 mt-3">
            {avgProb}%
          </div>
          <div className="text-xs text-slate-500 mt-2.5">
            Mean probability across cohort
          </div>
        </div>
      </div>

      {/* Split Section: Risk Breakdown (Centered) & Retention Notes */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-7 items-stretch">
        <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-8 flex flex-col justify-center">
          <div className="w-full max-w-3xl mx-auto space-y-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Risk Distribution
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Share of Low, Medium, and High risk customers in your log
                </p>
              </div>
              <span className="text-xs font-semibold text-blue-800 bg-blue-50 border border-blue-200/70 px-3 py-1 rounded-lg">
                {total} total
              </span>
            </div>

            <div className="h-3.5 w-full rounded-full bg-slate-100 overflow-hidden flex">
              <div
                style={{ width: `${lowPct}%` }}
                className="bg-emerald-600 transition-all duration-300"
              />
              <div
                style={{ width: `${medPct}%` }}
                className="bg-amber-500 transition-all duration-300"
              />
              <div
                style={{ width: `${highPct}%` }}
                className="bg-rose-600 transition-all duration-300"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
              <div className="rounded-xl bg-emerald-50/50 border border-emerald-200/80 p-4 text-center">
                <div className="flex items-center justify-center gap-2 text-xs font-medium text-emerald-900">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                  Low Risk (&lt;35%)
                </div>
                <div className="text-xl font-bold text-emerald-950 mt-2">
                  {lowRisk}{" "}
                  <span className="text-xs font-normal text-emerald-700">
                    ({lowPct}%)
                  </span>
                </div>
              </div>

              <div className="rounded-xl bg-amber-50/50 border border-amber-200/80 p-4 text-center">
                <div className="flex items-center justify-center gap-2 text-xs font-medium text-amber-900">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                  Medium Risk (35–59%)
                </div>
                <div className="text-xl font-bold text-amber-950 mt-2">
                  {mediumRisk}{" "}
                  <span className="text-xs font-normal text-amber-700">
                    ({medPct}%)
                  </span>
                </div>
              </div>

              <div className="rounded-xl bg-rose-50/50 border border-rose-200/80 p-4 text-center">
                <div className="flex items-center justify-center gap-2 text-xs font-medium text-rose-900">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-600" />
                  High Risk (60%+)
                </div>
                <div className="text-xl font-bold text-rose-950 mt-2">
                  {highRisk}{" "}
                  <span className="text-xs font-normal text-rose-700">
                    ({highPct}%)
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
              <span>
                Elevated exposure (Medium + High):{" "}
                <strong className="text-slate-900">{medPct + highPct}%</strong>
              </span>
              <span className="text-emerald-700 font-medium">
                Retained baseline (Low): {lowPct}%
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-8 flex flex-col justify-between gap-6">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              What Drives Churn Here
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Click a signal to filter matching recent assessments
            </p>

            <div className="mt-5 space-y-3 text-xs text-slate-600 leading-relaxed">
              {CHURN_DRIVERS.map((driver) => {
                const isSelected = activeDriver === driver.id;
                return (
                  <button
                    key={driver.id}
                    type="button"
                    onClick={() => handleDriverClick(driver)}
                    className={`w-full text-left rounded-xl p-3 border transition cursor-pointer flex items-start gap-3 ${
                      isSelected
                        ? "bg-blue-50/80 border-blue-300 text-slate-900"
                        : "bg-slate-50/70 border-slate-200/80 hover:border-blue-200"
                    }`}
                  >
                    <span className="font-bold text-blue-700 shrink-0">
                      {driver.num}
                    </span>
                    <span>
                      <strong className="text-slate-900">
                        {driver.title}:
                      </strong>{" "}
                      {driver.detail}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate("how-it-works")}
            className="text-left text-xs font-semibold text-blue-700 hover:text-blue-900 hover:underline cursor-pointer"
          >
            Inspect model metrics &amp; features →
          </button>
        </div>
      </div>

      {/* Sample Customer Profiles */}
      <div className="bg-white rounded-2xl border border-slate-200 p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-green-800">
              Sample Customer Profiles
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Click any card to run a live prediction and open the assessment
              form with its values.
            </p>
          </div>
          <span className="text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200/70 px-3 py-1 rounded-lg">
            Click to test live API
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {SAMPLE_CUSTOMERS.map((sample) => {
            const isBusy = loading && runningTitle === sample.title;
            return (
              <button
                key={sample.title}
                type="button"
                disabled={loading}
                onClick={() => triggerSample(sample)}
                className={`text-left rounded-2xl border border-slate-200 ${sample.accentBorder} text-amber-50 hover:bg-slate-50/80 p-6 transition cursor-pointer disabled:opacity-60 flex flex-col justify-between gap-5`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="text-sm font-semibold text-red-900">
                        {sample.title}
                      </div>
                      <div className="text-xs text-emerald-950 mt-0.5">
                        {sample.subtitle}
                      </div>
                    </div>
                    <span
                      className={`text-xs font-semibold text-amber-400 px-2.5 py-0.5 rounded-md shrink-0 ${sample.tierClass}`}
                    >
                      {sample.tierLabel}
                    </span>
                  </div>

                  <p className="text-xs text-cyan-800 mt-3.5 leading-relaxed">
                    {sample.summary}
                  </p>

                  <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-2 gap-y-2 text-xs">
                    <span className="text-red-500">Credit Score</span>
                    <span className="text-right font-semibold text-slate-800">
                      {sample.payload.credit_score}
                    </span>

                    <span className="text-red-500">Balance</span>
                    <span className="text-right font-semibold text-slate-800">
                      ${sample.payload.balance.toLocaleString()}
                    </span>

                    <span className="text-red-500">Salary</span>
                    <span className="text-right font-semibold text-slate-800">
                      ${sample.payload.estimated_salary.toLocaleString()}
                    </span>
                  </div>
                </div>

                <div className="pt-3.5 border-t border-slate-100 text-xs font-semibold text-blue-700">
                  {isBusy ? "Scoring profile..." : "Score profile →"}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Recent Assessments */}
      {history.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-teal-600">
                Recent Assessments
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                Latest predictions from your active log
              </p>
            </div>

            <div className="flex items-center gap-2">
              {["ALL", "Low", "Medium", "High"].map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => {
                    setActiveDriver(null);
                    setSelectedTier(tier);
                  }}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition cursor-pointer ${
                    selectedTier === tier
                      ? "bg-blue-700 text-white"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {tier === "ALL" ? "All" : tier}
                </button>
              ))}
              <button
                type="button"
                onClick={() => onNavigate("history")}
                className="ml-2 text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
              >
                All ({history.length})
              </button>
            </div>
          </div>

          {recentList.length === 0 ? (
            <p className="text-xs text-slate-500 py-3">
              No recent assessments in this risk tier.
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {recentList.map((item) => (
                <div
                  key={item.id}
                  className="py-4 flex flex-wrap items-center justify-between gap-4 text-sm"
                >
                  <div>
                    <span className="font-semibold text-blue-950">
                      {item.customer_name}
                    </span>
                    <span className="text-xs text-fuchsia-800/60 ml-3">
                      {item.country} · Age {item.age} · {item.timestamp}
                    </span>
                  </div>
                  <div className="flex items-center gap-3.5">
                    <span className="font-bold text-slate-900">
                      {item.churn_percentage}%
                    </span>
                    <span
                      className={`text-xs font-semibold px-2.5 py-0.5 rounded-md ${
                        item.risk_level === "High"
                          ? "bg-rose-50 text-rose-600 border border-rose-200/80"
                          : item.risk_level === "Medium"
                            ? "bg-amber-50 text-amber-800 border border-amber-200/80"
                            : "bg-emerald-50 text-emerald-800 border border-emerald-200/80"
                      }`}
                    >
                      {item.risk_level}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
