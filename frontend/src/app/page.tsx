"use client";

import { useCallback, useEffect, useState } from "react";
import { Menu, X } from "lucide-react";
import { checkBackendHealth, DEFAULT_API_URL, normalizeBaseUrl } from "@/lib/api";
import { BenchmarkDashboard } from "@/components/BenchmarkDashboard";
import { ComparisonWorkspace } from "@/components/ComparisonWorkspace";
import { HeroBanner } from "@/components/HeroBanner";
import { Sidebar } from "@/components/Sidebar";
import { WarRoomWorkspace } from "@/components/WarRoomWorkspace";
import type { AppMode, HealthStatus, ModelParams } from "@/types/rag";

const STORAGE_KEY_API_URL = "vn_labor_law_api_url";

export default function HomePage() {
  const [mode, setMode] = useState<AppMode>("comparison");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [apiUrl, setApiUrl] = useState<string>(DEFAULT_API_URL);
  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);
  const [backendWarmingUp, setBackendWarmingUp] = useState(false);
  const [health, setHealth] = useState<HealthStatus | undefined>(undefined);

  const [params, setParams] = useState<ModelParams>({
    modelName: "gemini-2.5-flash",
    topKRetrieve: 7,
    topKLlm: 5,
    temperature: 0.2,
  });

  const runHealthCheck = useCallback(async (targetUrl: string, signal?: AbortSignal) => {
    const res = await checkBackendHealth(targetUrl, signal);
    if (signal?.aborted) return;
    setBackendOnline(res.online);
    setBackendWarmingUp(Boolean(res.warmingUp));
    setHealth(res.health);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let initial = DEFAULT_API_URL;
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY_API_URL);
      if (saved && saved.trim()) {
        initial = normalizeBaseUrl(saved);
      }
    } catch {
      // Ignore storage access errors
    }

    const bootstrap = async () => {
      const res = await checkBackendHealth(initial, controller.signal);
      if (controller.signal.aborted) return;
      setApiUrl(initial);
      setBackendOnline(res.online);
      setBackendWarmingUp(Boolean(res.warmingUp));
      setHealth(res.health);
    };

    void bootstrap();
    return () => controller.abort();
  }, []);

  function handleSaveApiUrl(nextUrl: string) {
    const normalized = normalizeBaseUrl(nextUrl);
    setApiUrl(normalized);
    setBackendOnline(null);
    try {
      window.localStorage.setItem(STORAGE_KEY_API_URL, normalized);
    } catch {
      // Ignore storage access errors
    }
    void runHealthCheck(normalized);
  }

  function handleManualRefresh() {
    setBackendOnline(null);
    void runHealthCheck(apiUrl);
  }

  return (
    <div className="flex min-h-dvh flex-col lg:flex-row">
      {/* Mobile Top Bar */}
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-2.5 lg:hidden">
        <span className="text-sm font-extrabold text-slate-900">⚖️ VN Labor Law AI</span>
        <button
          type="button"
          aria-expanded={sidebarOpen}
          aria-controls="sidebar-panel"
          onClick={() => setSidebarOpen((prev) => !prev)}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-bold text-slate-800"
        >
          {sidebarOpen ? (
            <>
              <X className="h-4 w-4" aria-hidden="true" /> Đóng bảng điều khiển
            </>
          ) : (
            <>
              <Menu className="h-4 w-4" aria-hidden="true" /> Cấu hình &amp; Chế độ
            </>
          )}
        </button>
      </div>

      {/* Sidebar */}
      <div id="sidebar-panel" className={sidebarOpen ? "block lg:block" : "hidden lg:block"}>
        <Sidebar
          mode={mode}
          onModeChange={(next) => {
            setMode(next);
            setSidebarOpen(false);
          }}
          params={params}
          onParamsChange={setParams}
          apiUrl={apiUrl}
          onApiUrlSave={handleSaveApiUrl}
          onRefreshHealth={handleManualRefresh}
          backendOnline={backendOnline}
          backendWarmingUp={backendWarmingUp}
          health={health}
        />
      </div>

      {/* Main Content */}
      <main id="main-content" tabIndex={-1} className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-6xl">
          <HeroBanner mode={mode} />

          <div className={mode === "comparison" ? "block" : "hidden"} aria-hidden={mode !== "comparison"}>
            <ComparisonWorkspace apiUrl={apiUrl} params={params} />
          </div>
          <div className={mode === "war_room" ? "block" : "hidden"} aria-hidden={mode !== "war_room"}>
            <WarRoomWorkspace apiUrl={apiUrl} modelName={params.modelName} />
          </div>
          <div className={mode === "benchmark" ? "block" : "hidden"} aria-hidden={mode !== "benchmark"}>
            <BenchmarkDashboard />
          </div>
        </div>
      </main>
    </div>
  );
}
