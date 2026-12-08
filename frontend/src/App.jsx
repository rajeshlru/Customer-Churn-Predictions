import { useEffect, useState } from "react";
import Sidebar from "./components/Sidebar";
import OverviewPage from "./pages/OverviewPage";
import NewAssessmentPage from "./pages/NewAssessmentPage";
import BatchScoringPage from "./pages/BatchScoringPage";
import HistoryPage from "./pages/HistoryPage";
import AnalyticsPage from "./pages/AnalyticsPage";
import HowItWorksPage from "./pages/HowItWorksPage";

const API_BASE = (
  import.meta.env.VITE_API_BASE || "http://127.0.0.1:8000"
).replace(/\/+$/, "");
const GLOBAL_HISTORY_KEY =
  import.meta.env.VITE_GLOBAL_HISTORY_KEY || "churniq_global_history_v1";
const GLOBAL_LATEST_KEY =
  import.meta.env.VITE_GLOBAL_LATEST_KEY || "churniq_global_latest_v1";

function loadGlobalHistory() {
  try {
    const raw = localStorage.getItem(GLOBAL_HISTORY_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadGlobalLatest() {
  try {
    const raw = localStorage.getItem(GLOBAL_LATEST_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function App() {
  const [activePage, setActivePage] = useState("overview");
  const [history, setHistory] = useState(loadGlobalHistory);
  const [latestResult, setLatestResult] = useState(loadGlobalLatest);
  const [formSeed, setFormSeed] = useState(null);
  const [batchData, setBatchData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem(GLOBAL_HISTORY_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage errors
    }
  }, [history]);

  useEffect(() => {
    try {
      if (latestResult) {
        localStorage.setItem(GLOBAL_LATEST_KEY, JSON.stringify(latestResult));
      } else {
        localStorage.removeItem(GLOBAL_LATEST_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, [latestResult]);

  useEffect(() => {
    let mounted = true;
    const syncGlobalPredictions = async () => {
      try {
        const res = await fetch(`${API_BASE}/predictions`);
        if (!res.ok || !mounted) return;
        const data = await res.json();
        if (Array.isArray(data.predictions)) {
          setHistory(data.predictions);
          if (data.predictions.length > 0) {
            setLatestResult((prev) => prev || data.predictions[0]);
          }
        }
      } catch {
        // Keep local cache if backend isn't reachable yet
      }
    };
    syncGlobalPredictions();
    return () => {
      mounted = false;
    };
  }, []);

  const runPrediction = async (payload, navigateToNew = false) => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE}/predict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...payload,
          customer_name: payload.customer_name?.trim() || "Customer Profile",
        }),
      });
      if (!res.ok) {
        throw new Error(
          `Prediction API failed. Ensure FastAPI is reachable at ${API_BASE}.`,
        );
      }
      const data = await res.json();
      const record = {
        ...data,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        timestamp: new Date().toLocaleTimeString(),
        country: payload.country,
        age: payload.age,
      };

      const saveRes = await fetch(`${API_BASE}/predictions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(record),
      });
      const persistedRecord = saveRes.ok ? await saveRes.json() : record;

      setLatestResult(persistedRecord);
      setHistory((prev) => [persistedRecord, ...prev]);
      if (navigateToNew) {
        setActivePage("new-assessment");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRunSample = async (samplePayload) => {
    setFormSeed(samplePayload);
    await runPrediction(samplePayload, true);
  };

  const handleClearBatch = () => {
    setBatchData(null);
    setError("");
  };

  const handleUploadCsv = async (file) => {
    if (!file) {
      handleClearBatch();
      return;
    }
    setLoading(true);
    setError("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch(`${API_BASE}/predict-batch`, {
        method: "POST",
        body: formData,
      });
      if (!res.ok) {
        throw new Error(
          "Batch CSV scoring failed. Verify CSV columns and backend status.",
        );
      }
      const data = await res.json();
      setBatchData(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleClearHistory = async () => {
    setHistory([]);
    setLatestResult(null);
    try {
      localStorage.removeItem(GLOBAL_HISTORY_KEY);
      localStorage.removeItem(GLOBAL_LATEST_KEY);
      await fetch(`${API_BASE}/predictions`, { method: "DELETE" });
    } catch {
      // Ignore storage or network errors
    }
  };

  const handleRemoveItem = async (item) => {
    const targetId = String(item.id);
    setHistory((prev) => prev.filter((row) => String(row.id) !== targetId));
    setLatestResult((prev) =>
      prev && String(prev.id) === targetId ? null : prev,
    );
    try {
      await fetch(`${API_BASE}/predictions/${encodeURIComponent(targetId)}`, {
        method: "DELETE",
      });
    } catch {
      // Keep local removal if backend is unreachable
    }
  };

  const handleLoadItem = (item) => {
    const seededValues = {
      customer_name: item.customer_name || "Customer Profile",
      credit_score: Number(item.credit_score ?? 650),
      country: item.country || "France",
      gender: item.gender || "Female",
      age: Number(item.age ?? 35),
      tenure: Number(item.tenure ?? 5),
      balance: Number(item.balance ?? 0),
      products_number: Number(item.products_number ?? 1),
      credit_card: Number(item.credit_card ?? 1),
      active_member: Number(item.active_member ?? 1),
      estimated_salary: Number(item.estimated_salary ?? 100000),
    };
    setFormSeed(seededValues);
    setLatestResult(item);
    setActivePage("new-assessment");
  };

  return (
    <div className="h-screen w-screen overflow-hidden bg-slate-50 text-slate-900 flex">
      <Sidebar
        activePage={activePage}
        setActivePage={(page) => {
          setError("");
          setActivePage(page);
        }}
        historyCount={history.length}
      />

      <main className="flex-1 h-screen overflow-y-auto pt-20 px-4 pb-6 md:p-8">
        <div className="max-w-6xl mx-auto">
          {error && (
            <div className="mb-6 rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm text-rose-700">
              {error}
            </div>
          )}

          {activePage === "overview" && (
            <OverviewPage
              history={history}
              onNavigate={setActivePage}
              onRunSample={handleRunSample}
              loading={loading}
            />
          )}

          {activePage === "new-assessment" && (
            <NewAssessmentPage
              key={
                formSeed
                  ? `${formSeed.customer_name}-${formSeed.credit_score}-${formSeed.age}-${formSeed.balance}`
                  : "default"
              }
              initialValues={formSeed}
              latestResult={latestResult}
              onPredict={(payload) => runPrediction(payload, false)}
              loading={loading}
            />
          )}

          {activePage === "batch-scoring" && (
            <BatchScoringPage
              batchData={batchData}
              onUploadCsv={handleUploadCsv}
              onClearBatch={handleClearBatch}
              loading={loading}
            />
          )}

          {activePage === "history" && (
            <HistoryPage
              history={history}
              onClearHistory={handleClearHistory}
              onRemoveItem={handleRemoveItem}
              onLoadItem={handleLoadItem}
              onNavigate={setActivePage}
            />
          )}

          {activePage === "analytics" && <AnalyticsPage history={history} />}

          {activePage === "how-it-works" && <HowItWorksPage />}
        </div>
      </main>
    </div>
  );
}
