import { useState } from "react";

function NavIcon({ id, className = "w-4 h-4" }) {
  switch (id) {
    case "overview":
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
        >
          <path d="M3 10.5L12 3l9 7.5" />
          <path d="M5 9.5V20h14V9.5" />
        </svg>
      );
    case "new-assessment":
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M12 8v8M8 12h8" />
        </svg>
      );
    case "batch-scoring":
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
        >
          <path d="M12 16V4m0 0l-4 4m4-4l4 4" />
          <path d="M4 17v2a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-2" />
        </svg>
      );
    case "history":
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </svg>
      );
    case "analytics":
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
        >
          <path d="M4 20h16" />
          <path d="M7 20v-7" />
          <path d="M12 20V9" />
          <path d="M17 20V5" />
        </svg>
      );
    case "how-it-works":
    default:
      return (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
        >
          <path d="M12 3l9 9-9 9-9-9 9-9z" />
          <circle cx="12" cy="12" r="2" />
        </svg>
      );
  }
}

export default function Sidebar({ activePage, setActivePage, historyCount }) {
  const [hovered, setHovered] = useState(false);
  const [expanded, setExpanded] = useState(true);
  const [mobileOpen, setMobileOpen] = useState(false);

  const isOpen = expanded || hovered;

  const navItems = [
    {
      id: "overview",
      label: "Overview",
      desc: "Portfolio & samples",
    },
    {
      id: "new-assessment",
      label: "New Assessment",
      desc: "Single score & risk",
    },
    {
      id: "batch-scoring",
      label: "Batch Scoring",
      desc: "CSV cohort scoring",
    },
    {
      id: "history",
      label: "History",
      desc: "Session & saved log",
      badge: historyCount,
    },
    {
      id: "analytics",
      label: "Analytics",
      desc: "Charts & outcomes",
    },
    {
      id: "how-it-works",
      label: "How It Works",
      desc: "Model & features",
    },
  ];

  const handleSelect = (id) => {
    setActivePage(id);
    setMobileOpen(false);
  };

  return (
    <>
      <div className="md:hidden fixed top-0 inset-x-0 z-40 h-14 bg-white border-b border-slate-200 px-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-green-200 text-white font-bold text-xs flex items-center justify-center">
            CCP
          </div>
          <div>
            <div className="font-bold text-green-950 text-sm leading-tight">
              ChurnIQ
            </div>
            <div className="text-[10px] text-green-950/70">
              Retention Intelligence
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation"
          className="px-2.5 py-1.5 rounded-lg border border-green-950/20 bg-green-950/5 text-xs font-bold text-green-950 hover:bg-green-950/10 cursor-pointer"
        >
          {mobileOpen ? "✕ Close" : "☰ Menu"}
        </button>
      </div>

      {mobileOpen && (
        <div
          className="md:hidden fixed inset-0 z-30 bg-green-950/40 pt-14"
          onClick={() => setMobileOpen(false)}
        >
          <div
            className="w-72 max-w-[82vw] h-full bg-white border-r border-slate-200 p-4 flex flex-col justify-between overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <nav className="space-y-1.5">
              {navItems.map((item) => {
                const active = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left transition cursor-pointer ${
                      active
                        ? "bg-green-950/10 text-green-950 border border-green-950/25"
                        : "text-green-950/80 hover:bg-green-950/5 hover:text-green-950"
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                          active
                            ? "bg-green-950 text-white"
                            : "bg-green-950/10 text-green-950"
                        }`}
                      >
                        <NavIcon id={item.id} className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold truncate">
                          {item.label}
                        </div>
                        <div className="text-[11px] text-green-950/65 truncate">
                          {item.desc}
                        </div>
                      </div>
                    </div>
                    {typeof item.badge === "number" && item.badge > 0 && (
                      <span className="ml-2 px-2 py-0.5 text-xs rounded-full bg-green-950 text-white font-bold">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>
      )}

      <aside
        onMouseEnter={() => {
          if (!expanded) setHovered(true);
        }}
        onMouseLeave={() => setHovered(false)}
        className={`hidden md:flex ${
          isOpen ? "w-64" : "w-20"
        } h-screen shrink-0 bg-white border-r border-slate-200 flex-col justify-between p-3.5 transition-all duration-200 ease-out select-none overflow-hidden`}
      >
        <div className="overflow-hidden">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 min-h-[52px]">
            <div className="flex items-center gap-3 overflow-hidden">
              <div className="w-10 h-10 shrink-0 rounded-xl bg-green-950 text-white font-bold flex items-center justify-center shadow-sm">
                CCP
              </div>
              {isOpen && (
                <div className="whitespace-nowrap">
                  <div className="font-bold text-green-950 text-base leading-tight">
                    ChurnIQ
                  </div>
                  <div className="text-xs text-green-950/70">
                    Retention Intelligence
                  </div>
                </div>
              )}
            </div>

            {isOpen && (
              <button
                type="button"
                onClick={() => {
                  setExpanded((prev) => !prev);
                  setHovered(false);
                }}
                title="Toggle sidebar"
                className="px-2 py-1 rounded-lg text-xs font-semibold text-green-950 hover:bg-green-950/10 transition cursor-pointer shrink-0"
              >
                ☰
              </button>
            )}
          </div>

          <nav className="mt-4 space-y-1.5">
            {navItems.map((item) => {
              const active = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActivePage(item.id)}
                  title={!isOpen ? item.label : undefined}
                  className={`w-full flex items-center ${
                    isOpen ? "justify-between px-3" : "justify-center px-0"
                  } py-2.5 rounded-xl text-left transition cursor-pointer ${
                    active
                      ? "bg-green-950/10 text-green-950 border border-green-950/25"
                      : "text-green-950/80 hover:bg-green-950/5 hover:text-green-950"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition ${
                        active
                          ? "bg-green-950 text-white"
                          : "bg-green-950/10 text-green-950"
                      }`}
                    >
                      <NavIcon id={item.id} className="w-4 h-4" />
                    </span>
                    {isOpen && (
                      <div className="min-w-0">
                        <div className="text-sm font-semibold leading-tight truncate">
                          {item.label}
                        </div>
                        <div className="text-[11px] text-green-950/65 truncate">
                          {item.desc}
                        </div>
                      </div>
                    )}
                  </div>

                  {isOpen &&
                    typeof item.badge === "number" &&
                    item.badge > 0 && (
                      <span className="ml-2 px-2 py-0.5 text-xs rounded-full bg-green-950 text-white font-bold shrink-0">
                        {item.badge}
                      </span>
                    )}
                </button>
              );
            })}
          </nav>
        </div>
      </aside>
    </>
  );
}
