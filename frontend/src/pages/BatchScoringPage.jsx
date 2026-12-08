import { useEffect, useMemo, useRef, useState } from "react";

const REQUIRED_CSV_COLUMNS = [
  "credit_score",
  "country",
  "gender",
  "age",
  "tenure",
  "balance",
  "products_number",
  "credit_card",
  "active_member",
  "estimated_salary",
];

const OPTIONAL_CSV_COLUMNS = ["customer_id"];

const COLUMN_DESCRIPTIONS = [
  {
    col: "customer_id",
    badge: "Optional",
    format: "Text / ID",
    about: "Unique customer ID; auto-generated as CUST-001 if omitted.",
  },
  {
    col: "credit_score",
    badge: "Required",
    format: "300 - 850",
    about: "Customer credit rating score.",
  },
  {
    col: "country",
    badge: "Required",
    format: "France / Germany / Spain",
    about: "Customer market region.",
  },
  {
    col: "gender",
    badge: "Required",
    format: "Female / Male",
    about: "Customer gender category.",
  },
  {
    col: "age",
    badge: "Required",
    format: "18 - 100 yrs",
    about: "Customer age; auto-grouped into age brackets.",
  },
  {
    col: "tenure",
    badge: "Required",
    format: "0 - 10 yrs",
    about: "Years with the bank; mapped to tenure stages.",
  },
  {
    col: "balance",
    badge: "Required",
    format: "Numeric ($)",
    about: "Current account balance used for ratio & high-balance flags.",
  },
  {
    col: "products_number",
    badge: "Required",
    format: "1 - 4",
    about: "Total active bank products held by the customer.",
  },
  {
    col: "credit_card",
    badge: "Required",
    format: "1 or 0",
    about: "1 = holds a credit card, 0 = no credit card.",
  },
  {
    col: "active_member",
    badge: "Required",
    format: "1 or 0",
    about: "1 = active account member, 0 = inactive.",
  },
  {
    col: "estimated_salary",
    badge: "Required",
    format: "Numeric ($)",
    about: "Estimated annual salary compared against balance.",
  },
];

const SAMPLE_CSV_CONTENT = [
  "customer_id,credit_score,country,gender,age,tenure,balance,products_number,credit_card,active_member,estimated_salary",
  "20001,535,Germany,Female,56,2,154000.00,3,0,0,58000.00",
  "20002,745,France,Female,30,7,0.00,2,1,1,124000.00",
  "20003,642,Spain,Male,43,4,94500.00,1,1,0,86000.00",
  "20004,518,Germany,Male,59,1,168000.00,3,1,0,49500.00",
  "20005,760,France,Male,28,8,0.00,2,1,1,132000.00",
  "20006,635,France,Female,44,5,108000.00,1,0,0,91000.00",
  "20007,715,Spain,Female,33,6,0.00,2,1,1,115000.00",
  "20008,548,Germany,Female,53,3,139500.00,3,0,0,64000.00",
  "20009,650,Spain,Male,40,4,89000.00,1,1,0,79000.00",
  "20010,770,France,Male,31,9,0.00,2,1,1,141000.00",
  "20011,525,Germany,Male,57,2,161000.00,3,0,0,53000.00",
  "20012,638,France,Male,42,3,102000.00,1,1,0,88000.00",
  "20013,730,Spain,Female,29,6,0.00,2,1,1,119000.00",
  "20014,540,Germany,Female,55,1,149000.00,3,1,0,61000.00",
  "20015,648,France,Female,41,5,95000.00,1,0,0,85000.00",
  "20016,755,France,Male,34,7,0.00,2,1,1,128000.00",
  "20017,512,Germany,Male,60,2,172500.00,3,0,0,47000.00",
  "20018,632,Spain,Male,45,4,111000.00,1,1,0,93000.00",
  "20019,722,France,Female,27,5,0.00,2,1,1,112000.00",
  "20020,552,Germany,Female,52,3,136000.00,3,0,0,66000.00",
  "20021,644,France,Male,39,6,87500.00,1,1,0,82000.00",
  "20022,765,Spain,Male,32,8,0.00,2,1,1,137000.00",
  "20023,529,Germany,Female,58,1,158500.00,3,1,0,54500.00",
  "20024,636,Spain,Female,43,4,104000.00,1,0,0,87500.00",
  "20025,740,France,Male,30,7,0.00,2,1,1,126000.00",
  "20026,612,Germany,Female,46,4,118000.00,2,1,1,96000.00",
  "20027,598,Germany,Male,48,5,124500.00,2,0,1,84000.00",
  "20028,625,France,Female,49,3,131000.00,2,1,0,103000.00",
  "20029,588,Spain,Female,47,6,115000.00,2,1,0,92000.00",
  "20030,605,Germany,Male,45,3,121500.00,1,1,1,89000.00",
].join("\n");

const PAGE_SIZE = 10;

const DATA_CELL_CLASS = "text-cyan-900 font-semibold";

const CUSTOMER_ID_CELL_CLASS = "text-red-700 font-bold";

const HEADER_STRIP_CLASS =
  "bg-blue-50/80 text-blue-800 border-b border-blue-100";

const FEATURE_DETAILS = [
  {
    name: "balance_per_product",
    formula: "balance / products_number",
    desc: "Detects high deposits concentrated in a single product (returns 0 if products_number is 0).",
  },
  {
    name: "salary_balance_ratio",
    formula: "estimated_salary / balance",
    desc: "Measures income relative to account balance to highlight under-utilized or at-risk balances.",
  },
  {
    name: "age_group & tenure_bucket",
    formula: "Age brackets + Tenure stages",
    desc: "Segments age (<25, 25-34, 35-44, 45-54, 55-64, 65+) and tenure (0, 1-2, 3-5, 6-10, 10+) to capture lifecycle churn spikes.",
  },
  {
    name: "high_balance",
    formula: "balance > 127,644.24",
    desc: "Binary flag highlighting high-deposit accounts, which show stronger churn sensitivity when inactive.",
  },
];

const SCORING_STAGES = [
  {
    title: "Validating CSV Schema",
    sub: "Checking required customer columns and data types...",
  },
  {
    title: "Engineering Derived Features",
    sub: "Computing balance ratios, age brackets, and tenure buckets...",
  },
  {
    title: "Running GradientBoosting Inference",
    sub: "Predicting churn probabilities via FastAPI engine...",
  },
  {
    title: "Assigning Risk Tiers",
    sub: "Classifying records into Low, Medium, and High risk...",
  },
];

function validateCsvHeader(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || "").replace(/^\uFEFF/, "");
      const firstLine = text
        .split(/\r?\n/)
        .map((line) => line.trim())
        .find((line) => line.length > 0);

      if (!firstLine) {
        resolve({ valid: false, reason: "The CSV file has no header row." });
        return;
      }

      const headers = firstLine
        .split(",")
        .map((col) => col.trim().toLowerCase());
      const missing = REQUIRED_CSV_COLUMNS.filter(
        (req) => !headers.includes(req),
      );

      if (missing.length > 0) {
        resolve({
          valid: false,
          reason: `Missing required columns: ${missing.join(", ")}`,
        });
        return;
      }

      resolve({ valid: true, reason: "" });
    };
    reader.onerror = () => {
      resolve({ valid: false, reason: "Could not read the selected file." });
    };
    reader.readAsText(file.slice(0, 8192));
  });
}

export default function BatchScoringPage({
  batchData,
  onUploadCsv,
  onClearBatch,
  loading,
}) {
  const fileInputRef = useRef(null);
  const [selectedFileName, setSelectedFileName] = useState("");
  const [fileError, setFileError] = useState("");
  const [riskFilter, setRiskFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [isDragging, setIsDragging] = useState(false);

  const [activePopup, setActivePopup] = useState(null);
  const [formatPopupReason, setFormatPopupReason] = useState("");
  const [exploreTab, setExploreTab] = useState("columns");

  const [stageIndex, setStageIndex] = useState(0);

  useEffect(() => {
    if (!loading) {
      return;
    }
    const timer = setInterval(() => {
      setStageIndex((prev) => (prev + 1) % SCORING_STAGES.length);
    }, 900);
    return () => {
      clearInterval(timer);
      setStageIndex(0);
    };
  }, [loading]);

  const activeStageIndex = loading ? stageIndex : 0;

  const openFormatPopup = (message, reasonText = "") => {
    setFileError(message);
    setFormatPopupReason(reasonText);
    setActivePopup("format-error");
  };

  const processSelectedFile = async (file) => {
    if (!file) return;
    setSelectedFileName(file.name);

    if (!file.name.toLowerCase().endsWith(".csv")) {
      openFormatPopup(
        "Please upload in that mentioned format (.csv file).",
        `Selected file "${file.name}" is not a .csv file.`,
      );
      return;
    }

    if (file.size === 0) {
      openFormatPopup(
        "Please upload in that mentioned format (non-empty .csv).",
        "The selected CSV file is empty (0 bytes).",
      );
      return;
    }

    const check = await validateCsvHeader(file);
    if (!check.valid) {
      openFormatPopup("Please upload in that mentioned format.", check.reason);
      return;
    }

    setFileError("");
    setFormatPopupReason("");
    setPage(1);
    onUploadCsv(file);
  };

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    await processSelectedFile(file);
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer?.files?.[0];
    await processSelectedFile(file);
  };

  const handleChooseAnotherFile = () => {
    setSelectedFileName("");
    setFileError("");
    setFormatPopupReason("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
      fileInputRef.current.click();
    }
  };

  const handleDeleteCsv = () => {
    setSelectedFileName("");
    setFileError("");
    setFormatPopupReason("");
    setRiskFilter("ALL");
    setSearch("");
    setPage(1);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    if (typeof onClearBatch === "function") {
      onClearBatch();
    } else if (typeof onUploadCsv === "function") {
      onUploadCsv(null);
    }
  };

  const handleDownloadSample = () => {
    const blob = new Blob([SAMPLE_CSV_CONTENT], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "sample_customers_30_rows.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleExportResults = () => {
    if (!batchData?.records?.length) return;
    const headers = [
      "id",
      "country",
      "age",
      "balance",
      "churn_prediction",
      "churn_probability",
      "churn_percentage",
      "risk_level",
    ];
    const rows = batchData.records.map((r) =>
      headers.map((h) => JSON.stringify(r[h] ?? "")).join(","),
    );
    const csv = [headers.join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", "churn_batch_predictions.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const filteredRecords = useMemo(() => {
    if (!batchData?.records) return [];
    return batchData.records.filter((row) => {
      const matchesRisk = riskFilter === "ALL" || row.risk_level === riskFilter;
      const q = search.trim().toLowerCase();
      const matchesQuery =
        !q ||
        String(row.id).toLowerCase().includes(q) ||
        String(row.country).toLowerCase().includes(q);
      return matchesRisk && matchesQuery;
    });
  }, [batchData, riskFilter, search]);

  const totalFiltered = filteredRecords.length;
  const totalPages = Math.max(1, Math.ceil(totalFiltered / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const startIndex = (safePage - 1) * PAGE_SIZE;
  const paginatedRows = filteredRecords.slice(
    startIndex,
    startIndex + PAGE_SIZE,
  );
  const showingFrom = totalFiltered === 0 ? 0 : startIndex + 1;
  const showingTo = Math.min(startIndex + PAGE_SIZE, totalFiltered);

  const canDeleteCsv = Boolean(selectedFileName) && !loading;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Batch Scoring
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Score multiple customers at once from a CSV file, filter risk tiers,
            and export predictions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleDownloadSample}
            className="px-4 py-3 rounded-xl border border-slate-200 bg-red-100 hover:bg-slate-200 text-green-950 text-[14px] font-semibold transition-all duration-200 hover:-translate-y-0.5 cursor-pointer "
          >
            ↓ Download Sample CSV (30 Rows)
          </button>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/90 p-5 md:p-6 shadow-2xs space-y-4">
        <label
          htmlFor="batchCsvInput"
          className="block text-xs font-bold uppercase tracking-wider text-slate-800"
        >
          Upload Customer CSV (.csv)
        </label>

        <input
          ref={fileInputRef}
          id="batchCsvInput"
          type="file"
          accept=".csv"
          onChange={handleFileChange}
          className="hidden"
        />

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`rounded-xl border-2 border-dashed p-4 transition-all duration-200 flex flex-wrap items-center justify-between gap-3 ${
            isDragging
              ? "border-emerald-500 bg-emerald-50/70 scale-[1.005]"
              : "border-slate-300 bg-slate-50/70 hover:border-slate-400"
          }`}
        >
          <div className="flex flex-wrap items-center gap-3 min-w-0">
            <button
              type="button"
              disabled={loading}
              onClick={handleChooseAnotherFile}
              className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition-all duration-200 active:scale-95 cursor-pointer shrink-0 disabled:opacity-50"
            >
              {selectedFileName ? "Choose Another File" : "Choose File"}
            </button>

            <span className="text-sm font-medium text-slate-700 truncate">
              {selectedFileName || "No file chosen (or drag & drop .csv here)"}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            {selectedFileName && !fileError && !loading && (
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                CSV Scored
              </span>
            )}

            {canDeleteCsv && (
              <button
                type="button"
                onClick={handleDeleteCsv}
                className="px-3.5 py-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition-all duration-150 active:scale-95 cursor-pointer"
              >
                Delete CSV
              </button>
            )}
          </div>
        </div>

        {fileError && (
          <p className="text-xs font-bold text-rose-700">{fileError}</p>
        )}

        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs text-red-900">
          <div>
            <strong className="text-green-900">Required CSV Columns:</strong>{" "}
            {REQUIRED_CSV_COLUMNS.join(", ")} (optional:{" "}
            {OPTIONAL_CSV_COLUMNS.join(", ")})
          </div>
          <button
            type="button"
            onClick={() => {
              setExploreTab("columns");
              setActivePopup("explore-more");
            }}
            className="font-bold text-blue-900 hover:underline cursor-pointer shrink-0"
          >
            Explore More About Columns &amp; Features →
          </button>
        </div>
      </div>

      {batchData && (
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 md:p-6 shadow-2xs space-y-5 transition-all duration-300">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70 transition-transform duration-200 hover:-translate-y-0.5">
              <div className="text-xs font-semibold text-slate-600">
                Total Scored
              </div>
              <div className="text-2xl font-bold text-slate-950 mt-1">
                {batchData.total}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200/70 transition-transform duration-200 hover:-translate-y-0.5">
              <div className="text-xs font-semibold text-emerald-800">
                Low Risk
              </div>
              <div className="text-2xl font-bold text-emerald-900 mt-1">
                {batchData.low_risk_count}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200/70 transition-transform duration-200 hover:-translate-y-0.5">
              <div className="text-xs font-semibold text-rose-800">
                High Risk
              </div>
              <div className="text-2xl font-bold text-rose-900 mt-1">
                {batchData.high_risk_count}
              </div>
            </div>
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200/70 transition-transform duration-200 hover:-translate-y-0.5">
              <div className="text-xs font-semibold text-amber-800">
                Avg Churn %
              </div>
              <div className="text-2xl font-bold text-amber-900 mt-1">
                {batchData.avg_churn_percentage}%
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-1.5">
              {["ALL", "High", "Medium", "Low"].map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => {
                    setRiskFilter(tier);
                    setPage(1);
                  }}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all duration-150 cursor-pointer ${
                    riskFilter === tier
                      ? "bg-emerald-700 text-white shadow-2xs"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  {tier === "ALL" ? "All Tiers" : `${tier} Risk`}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search ID or country..."
                className="rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-emerald-500 transition"
              />
              <button
                type="button"
                onClick={handleExportResults}
                className="px-3.5 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition cursor-pointer"
              >
                Export CSV
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-100">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr
                  className={`text-xs font-bold tracking-wide ${HEADER_STRIP_CLASS}`}
                >
                  <th className="py-3 px-4">Customer ID</th>
                  <th className="py-3 px-4">Country</th>
                  <th className="py-3 px-4">Age</th>
                  <th className="py-3 px-4">Balance</th>
                  <th className="py-3 px-4">Churn %</th>
                  <th className="py-3 px-4">Risk Level</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className={`py-8 text-center text-xs ${DATA_CELL_CLASS}`}
                    >
                      No matching rows for the current filter.
                    </td>
                  </tr>
                ) : (
                  paginatedRows.map((row, idx) => (
                    <tr
                      key={`${row.id}-${idx}`}
                      className="hover:bg-slate-50/90 transition-colors"
                    >
                      <td
                        className={`py-3 px-4 whitespace-nowrap ${CUSTOMER_ID_CELL_CLASS}`}
                      >
                        {row.id}
                      </td>
                      <td
                        className={`py-3 px-4 whitespace-nowrap ${DATA_CELL_CLASS}`}
                      >
                        {row.country}
                      </td>
                      <td
                        className={`py-3 px-4 whitespace-nowrap ${DATA_CELL_CLASS}`}
                      >
                        {row.age}
                      </td>
                      <td
                        className={`py-3 px-4 whitespace-nowrap ${DATA_CELL_CLASS}`}
                      >
                        ${Number(row.balance).toLocaleString()}
                      </td>
                      <td
                        className={`py-3 px-4 whitespace-nowrap ${DATA_CELL_CLASS}`}
                      >
                        {row.churn_percentage}%
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${
                            row.risk_level === "High"
                              ? "bg-rose-50 text-rose-700 border border-rose-200/80"
                              : row.risk_level === "Medium"
                                ? "bg-amber-50 text-amber-700 border border-amber-200/80"
                                : "bg-emerald-50 text-emerald-700 border border-emerald-200/80"
                          }`}
                        >
                          {row.risk_level}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="font-semibold text-slate-700">
              Showing {showingFrom} to {showingTo} of {totalFiltered} filtered
              rows
            </span>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 font-bold text-slate-800 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Prev
              </button>
              <span className="font-bold text-slate-900 px-1">
                Page {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 font-bold text-slate-800 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
          </div>
        </div>
      )}

      {loading && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-3xl bg-white border border-slate-200 shadow-2xl p-7 text-center space-y-5">
            <div className="relative mx-auto w-20 h-20 flex items-center justify-center">
              <span className="absolute inset-0 rounded-full border-4 border-emerald-200/70 animate-ping" />
              <span className="absolute inset-1 rounded-full border-4 border-t-emerald-600 border-r-cyan-600 border-b-transparent border-l-transparent animate-spin" />
              <span className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-sm font-extrabold text-emerald-800">
                ML
              </span>
            </div>

            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-800 bg-emerald-100 px-3 py-0.5 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-bounce" />
                Batch Scoring In Progress
              </span>
              <h3 className="text-lg font-bold text-slate-950 mt-2.5">
                {SCORING_STAGES[activeStageIndex].title}
              </h3>
              <p className="text-xs text-slate-600 mt-1">
                {SCORING_STAGES[activeStageIndex].sub}
              </p>
            </div>

            <div className="grid grid-cols-4 gap-1.5 pt-1">
              {SCORING_STAGES.map((st, idx) => (
                <div
                  key={st.title}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    idx <= activeStageIndex
                      ? "bg-emerald-600 scale-x-100"
                      : "bg-slate-200"
                  }`}
                />
              ))}
            </div>

            {selectedFileName && (
              <div className="text-[11px] font-semibold text-slate-500 truncate">
                Processing:{" "}
                <span className="text-slate-800">{selectedFileName}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {activePopup === "format-error" && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-4"
          onClick={() => setActivePopup(null)}
        >
          <div
            className="w-full max-w-xl rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 md:p-7 text-slate-900 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-rose-700 bg-rose-100 px-3 py-1 rounded-full">
                  Invalid CSV Format
                </span>
                <h2 className="text-xl font-bold text-slate-950 mt-2.5">
                  Please upload in that mentioned format
                </h2>
                {formatPopupReason && (
                  <p className="text-xs font-semibold text-rose-700 mt-1.5 leading-relaxed">
                    {formatPopupReason}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setActivePopup(null)}
                className="px-2.5 py-1 rounded-lg border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="rounded-xl bg-slate-50 border border-slate-200/90 p-4 space-y-2.5">
              <div className="text-xs font-bold text-slate-900">
                Required Column Names:
              </div>
              <div className="flex flex-wrap gap-1.5">
                {REQUIRED_CSV_COLUMNS.map((col) => (
                  <span
                    key={col}
                    className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-xs font-bold text-cyan-900"
                  >
                    {col}
                  </span>
                ))}
              </div>
              <div className="text-xs text-slate-600 pt-1">
                Optional column:{" "}
                <strong className="text-amber-900 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
                  customer_id
                </strong>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => {
                  setExploreTab("columns");
                  setActivePopup("explore-more");
                }}
                className="px-4 py-2 rounded-xl border border-cyan-200 bg-cyan-50/80 hover:bg-cyan-100 text-cyan-900 text-xs font-bold transition cursor-pointer"
              >
                Explore More
              </button>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setActivePopup(null);
                    handleChooseAnotherFile();
                  }}
                  className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-xs font-bold text-slate-900 transition cursor-pointer"
                >
                  Choose Another File
                </button>
                <button
                  type="button"
                  onClick={() => setActivePopup(null)}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs font-bold text-white transition cursor-pointer"
                >
                  Got It
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {activePopup === "explore-more" && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-[2px] p-4"
          onClick={() => setActivePopup(null)}
        >
          <div
            className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-3xl bg-white border border-slate-200 shadow-2xl text-slate-900 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 md:px-8 pt-6 pb-4 bg-gradient-to-r from-cyan-50/90 via-blue-50/60 to-emerald-50/70 border-b border-slate-200/80">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-cyan-900 bg-white border border-cyan-200 px-3 py-0.5 rounded-full">
                    Batch Scoring Guide
                  </span>
                  <h2 className="text-xl font-bold text-slate-950 mt-2">
                    Understand CSV Schema &amp; Prediction Features
                  </h2>
                  <p className="text-xs text-slate-600 mt-1">
                    Switch between tabs below to explore input columns,
                    engineered model features, and risk tiers.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setActivePopup(null)}
                  className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
                >
                  ✕
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 mt-4">
                {[
                  { id: "columns", label: "1. CSV Columns (11)" },
                  { id: "features", label: "2. Engineered Features (5)" },
                  { id: "tiers", label: "3. Risk Tiers & Sample" },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setExploreTab(tab.id)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition-all duration-150 cursor-pointer ${
                      exploreTab === tab.id
                        ? "bg-slate-900 text-white shadow-2xs"
                        : "bg-white/90 text-slate-700 border border-slate-200/80 hover:bg-white"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="p-6 md:p-8 overflow-y-auto flex-1">
              {exploreTab === "columns" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-900">
                      Expected CSV Header Columns
                    </span>
                    <span className="text-slate-500">
                      10 Required · 1 Optional
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {COLUMN_DESCRIPTIONS.map((item) => (
                      <div
                        key={item.col}
                        className="rounded-2xl border border-slate-200/90 bg-slate-50/50 p-3.5 hover:bg-white hover:border-cyan-300 transition"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-cyan-900">
                            {item.col}
                          </span>
                          <span
                            className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                              item.badge === "Optional"
                                ? "bg-amber-100/80 text-amber-900"
                                : "bg-blue-100/80 text-blue-900"
                            }`}
                          >
                            {item.format}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                          {item.about}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {exploreTab === "features" && (
                <div className="space-y-3.5">
                  <p className="text-xs text-slate-600">
                    Before scoring, the FastAPI backend automatically computes
                    these domain signals from your raw CSV columns:
                  </p>

                  {FEATURE_DETAILS.map((feat) => (
                    <div
                      key={feat.name}
                      className="rounded-2xl border border-slate-200/90 bg-slate-50/50 p-4 space-y-1.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-bold text-cyan-900">
                          {feat.name}
                        </span>
                        <span className="px-2.5 py-0.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-800">
                          {feat.formula}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {feat.desc}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {exploreTab === "tiers" && (
                <div className="space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <div className="rounded-2xl bg-emerald-50/80 border border-emerald-200 p-4">
                      <div className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                        Low Risk
                      </div>
                      <div className="text-2xl font-bold text-emerald-950 mt-1">
                        &lt; 35%
                      </div>
                      <p className="text-xs text-emerald-800/90 mt-1.5 leading-relaxed">
                        Stable engagement and low churn likelihood. Standard
                        retention monitoring applies.
                      </p>
                    </div>

                    <div className="rounded-2xl bg-amber-50/80 border border-amber-200 p-4">
                      <div className="text-xs font-bold uppercase tracking-wider text-amber-800">
                        Medium Risk
                      </div>
                      <div className="text-2xl font-bold text-amber-950 mt-1">
                        35% - 59%
                      </div>
                      <p className="text-xs text-amber-800/90 mt-1.5 leading-relaxed">
                        Moderate churn signals detected. Candidate for proactive
                        product or engagement outreach.
                      </p>
                    </div>

                    <div className="rounded-2xl bg-rose-50/80 border border-rose-200 p-4">
                      <div className="text-xs font-bold uppercase tracking-wider text-rose-800">
                        High Risk
                      </div>
                      <div className="text-2xl font-bold text-rose-950 mt-1">
                        60%+
                      </div>
                      <p className="text-xs text-rose-800/90 mt-1.5 leading-relaxed">
                        Strong churn indicators (e.g., high balance with
                        inactive membership). Priority retention action.
                      </p>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <div className="text-xs font-bold text-slate-900">
                        Ready-to-Test Sample Dataset
                      </div>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Includes 30 shuffled customers spanning Low, Medium, and
                        High risk profiles.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleDownloadSample}
                      className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold transition cursor-pointer"
                    >
                      ↓ Download Sample CSV
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="px-6 md:px-8 py-4 bg-slate-50 border-t border-slate-200/80 flex items-center justify-between gap-3">
              <span className="text-xs text-slate-500">
                Model: GradientBoostingClassifier
              </span>
              <button
                type="button"
                onClick={() => setActivePopup(null)}
                className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-xs font-bold text-white transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
