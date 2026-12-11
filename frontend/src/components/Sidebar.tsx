"use client";

import { useState } from "react";
import { RefreshCw, Search, Server } from "lucide-react";
import { getDocumentDetail, searchDocuments } from "@/lib/api";
import type {
  AppMode,
  DocDetail,
  DocSearchItem,
  HealthStatus,
  ModelParams,
} from "@/types/rag";

interface SidebarProps {
  mode: AppMode;
  onModeChange: (mode: AppMode) => void;
  params: ModelParams;
  onParamsChange: (next: ModelParams) => void;
  apiUrl: string;
  onApiUrlSave: (url: string) => void;
  onRefreshHealth: () => void;
  backendOnline: boolean | null;
  backendWarmingUp?: boolean;
  health?: HealthStatus;
}

const MODE_OPTIONS: { value: AppMode; label: string; desc: string }[] = [
  {
    value: "comparison",
    label: "⚖️ So sánh song song",
    desc: "Baseline vs Effect-Aware RAG",
  },
  {
    value: "war_room",
    label: "🏛️ War Room Đa tác nhân",
    desc: "5 Chuyên gia AI & xuất NĐ 30",
  },
  {
    value: "benchmark",
    label: "📊 Báo cáo Định lượng",
    desc: "Benchmark 25 câu hỏi chuẩn",
  },
];

const LEVEL_BADGE_MAP: Record<string, { icon: string; cls: string }> = {
  OK: { icon: "🟢", cls: "badge-ok" },
  WARNING: { icon: "🟡", cls: "badge-warning" },
  DANGER: { icon: "🔴", cls: "badge-danger" },
  UNKNOWN: { icon: "⚪", cls: "badge-unknown" },
};

export function Sidebar({
  mode,
  onModeChange,
  params,
  onParamsChange,
  apiUrl,
  onApiUrlSave,
  onRefreshHealth,
  backendOnline,
  backendWarmingUp,
  health,
}: SidebarProps) {
  const [urlDraft, setUrlDraft] = useState<string | null>(null);
  const urlInput = urlDraft ?? apiUrl;
  const [searchKw, setSearchKw] = useState("");
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [foundDocs, setFoundDocs] = useState<DocSearchItem[] | null>(null);
  const [docDetails, setDocDetails] = useState<Record<string, DocDetail>>({});
  const [detailLoadingId, setDetailLoadingId] = useState<string | null>(null);

  async function handleDocSearch(e: React.FormEvent) {
    e.preventDefault();
    const kw = searchKw.trim();
    if (!kw) return;
    setSearchLoading(true);
    setSearchError(null);
    try {
      const items = await searchDocuments(apiUrl, kw, 5);
      setFoundDocs(items);
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : "Lỗi tra cứu văn bản");
    } finally {
      setSearchLoading(false);
    }
  }

  async function handleLoadDocDetail(docId: string) {
    setDetailLoadingId(docId);
    try {
      const detail = await getDocumentDetail(apiUrl, docId);
      setDocDetails((prev) => ({ ...prev, [docId]: detail }));
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : "Không tải được quan hệ văn bản");
    } finally {
      setDetailLoadingId(null);
    }
  }

  const statusPill = (() => {
    if (backendOnline === null) {
      return { text: "⏳ Đang kiểm tra Backend...", cls: "bg-slate-800/60 text-slate-200 border-slate-400/30" };
    }
    if (backendOnline && !backendWarmingUp) {
      const vecCount = health?.faiss_vectors
        ? ` (${health.faiss_vectors.toLocaleString("vi-VN")} vectors)`
        : "";
      return {
        text: `🟢 Graph & FAISS Sẵn sàng${vecCount}`,
        cls: "bg-emerald-950/60 text-emerald-200 border-emerald-400/40",
      };
    }
    if (backendOnline && backendWarmingUp) {
      return {
        text: "🟡 Backend đang nạp mô hình...",
        cls: "bg-amber-950/60 text-amber-200 border-amber-400/40",
      };
    }
    return {
      text: "🔴 Chưa kết nối Backend API",
      cls: "bg-rose-950/60 text-rose-200 border-rose-400/40",
    };
  })();

  return (
    <aside
      aria-label="Bảng điều khiển hệ thống"
      className="flex flex-col gap-4 border-b border-slate-200 bg-gradient-to-b from-white to-slate-50 p-4 lg:w-[21rem] lg:shrink-0 lg:border-b-0 lg:border-r"
    >
      {/* Brand Card */}
      <div className="sidebar-brand-card">
        <div className="mb-1 text-[0.7rem] font-bold tracking-wider text-blue-300 uppercase">
          ⚖️ VN Labor Law AI
        </div>
        <div className="text-base font-extrabold text-white">Trần Tấn Phúc</div>
        <div className="mb-2.5 text-xs text-blue-100">GVHD: ThS. Nguyễn Trung Kiệt</div>
        <div
          className={`inline-flex min-h-6 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.72rem] font-semibold ${statusPill.cls}`}
        >
          {statusPill.text}
        </div>
      </div>

      {/* Mode Switcher */}
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-sm font-bold text-slate-800">
          🧭 Chế độ vận hành
        </legend>
        {MODE_OPTIONS.map((opt) => {
          const checked = mode === opt.value;
          return (
            <label
              key={opt.value}
              className={`flex min-h-12 cursor-pointer items-start gap-2.5 rounded-xl border px-3 py-2.5 transition-colors ${
                checked
                  ? "border-blue-600 bg-blue-50/70 shadow-sm"
                  : "border-slate-200 bg-white hover:border-blue-300 hover:bg-slate-50"
              }`}
            >
              <input
                type="radio"
                name="app-mode"
                value={opt.value}
                checked={checked}
                onChange={() => onModeChange(opt.value)}
                className="mt-1 accent-blue-600"
              />
              <span className="flex flex-col">
                <span className="text-sm font-bold text-slate-900">{opt.label}</span>
                <span className="text-xs text-slate-500">{opt.desc}</span>
              </span>
            </label>
          );
        })}
      </fieldset>

      {/* Model & Retrieval Params */}
      <details className="ui-details">
        <summary>🛠️ Tham số Mô hình &amp; Truy xuất</summary>
        <div className="ui-details-body flex flex-col gap-3 pt-3">
          <div className="flex flex-col gap-1">
            <label htmlFor="llm-model-select" className="text-xs font-semibold text-slate-700">
              Mô hình LLM:
            </label>
            <select
              id="llm-model-select"
              value={params.modelName}
              onChange={(e) => onParamsChange({ ...params, modelName: e.target.value })}
              className="min-h-10 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-sm text-slate-900"
            >
              <option value="gemini-2.5-flash">gemini-2.5-flash</option>
              <option value="gemini-2.5-flash-lite">gemini-2.5-flash-lite</option>
              <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite</option>
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex justify-between text-xs font-semibold text-slate-700">
              <label htmlFor="topk-retrieve-range">Top-K truy xuất FAISS:</label>
              <span className="font-mono text-blue-700">{params.topKRetrieve}</span>
            </div>
            <input
              id="topk-retrieve-range"
              type="range"
              min={3}
              max={12}
              step={1}
              value={params.topKRetrieve}
              onChange={(e) =>
                onParamsChange({ ...params, topKRetrieve: Number(e.target.value) })
              }
              className="accent-blue-600"
            />
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex justify-between text-xs font-semibold text-slate-700">
              <label htmlFor="topk-llm-range">Top-K đưa vào LLM:</label>
              <span className="font-mono text-blue-700">{params.topKLlm}</span>
            </div>
            <input
              id="topk-llm-range"
              type="range"
              min={3}
              max={7}
              step={1}
              value={params.topKLlm}
              onChange={(e) => onParamsChange({ ...params, topKLlm: Number(e.target.value) })}
              className="accent-blue-600"
            />
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex justify-between text-xs font-semibold text-slate-700">
              <label htmlFor="temperature-range">Temperature (Độ sáng tạo):</label>
              <span className="font-mono text-blue-700">{params.temperature.toFixed(2)}</span>
            </div>
            <input
              id="temperature-range"
              type="range"
              min={0}
              max={0.7}
              step={0.05}
              value={params.temperature}
              onChange={(e) =>
                onParamsChange({ ...params, temperature: Number(e.target.value) })
              }
              className="accent-blue-600"
            />
          </div>
        </div>
      </details>

      {/* Genealogy Graph Search */}
      <details className="ui-details">
        <summary>🕸️ Tra cứu phả hệ văn bản</summary>
        <div className="ui-details-body flex flex-col gap-3 pt-3">
          <form onSubmit={handleDocSearch} className="flex flex-col gap-2">
            <label htmlFor="doc-search-input" className="text-xs font-semibold text-slate-700">
              Nhập ID hoặc số hiệu (VD: 45/2019, 122/2015, 38/2022):
            </label>
            <div className="flex gap-1.5">
              <input
                id="doc-search-input"
                type="text"
                value={searchKw}
                onChange={(e) => setSearchKw(e.target.value)}
                placeholder="VD: 45/2019"
                className="min-h-10 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-2.5 text-sm text-slate-900"
              />
              <button
                type="submit"
                disabled={searchLoading}
                aria-label="Tìm kiếm văn bản"
                className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg bg-blue-600 px-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </form>

          {searchError && (
            <p role="alert" className="rounded-lg bg-red-50 p-2 text-xs text-red-700">
              {searchError}
            </p>
          )}

          {foundDocs !== null && foundDocs.length === 0 && (
            <p className="rounded-lg bg-amber-50 p-2 text-xs text-amber-800">
              Không tìm thấy văn bản phù hợp.
            </p>
          )}

          {foundDocs && foundDocs.length > 0 && (
            <ul className="flex flex-col gap-2.5">
              {foundDocs.map((doc) => {
                const detail = docDetails[String(doc.doc_id)];
                const badge = detail ? LEVEL_BADGE_MAP[detail.level] || LEVEL_BADGE_MAP.UNKNOWN : null;
                return (
                  <li
                    key={doc.doc_id}
                    className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs"
                  >
                    <div className="font-bold text-slate-900">{doc.title}</div>
                    <div className="mt-1 text-[0.72rem] text-slate-600">
                      ID: <code>{doc.doc_id}</code> | vbpl.vn: <code>{doc.effect_status}</code>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleLoadDocDetail(String(doc.doc_id))}
                      disabled={detailLoadingId === String(doc.doc_id)}
                      className="mt-2 inline-flex min-h-8 items-center rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:border-blue-500 hover:text-blue-600"
                    >
                      {detailLoadingId === String(doc.doc_id)
                        ? "Đang tra cứu..."
                        : "Xem chi tiết cây quan hệ"}
                    </button>

                    {detail && badge && (
                      <div className="mt-2 rounded-md border border-slate-200 bg-white p-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`badge ${badge.cls}`}>
                            {badge.icon} {detail.level}
                          </span>
                          <span className="font-medium text-slate-800">{detail.message}</span>
                        </div>
                        {detail.relationships.length > 0 ? (
                          <ul className="mt-2 flex flex-col gap-1 text-[0.72rem] text-slate-700">
                            {detail.relationships.slice(0, 6).map((rel, idx) => (
                              <li key={`${rel.doc_id}-${rel.other_doc_id}-${idx}`}>
                                <code>[{rel.rel_type}]</code> ➔ {rel.counterpart_title}
                              </li>
                            ))}
                          </ul>
                        ) : (
                          <p className="mt-1.5 text-[0.72rem] text-slate-500">
                            (Không có quan hệ tác động nào trong DB)
                          </p>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </details>

      {/* Backend Connection Settings */}
      <details className="ui-details">
        <summary>🔌 Kết nối Backend API</summary>
        <div className="ui-details-body flex flex-col gap-2.5 pt-3">
          <label htmlFor="backend-url-input" className="text-xs font-semibold text-slate-700">
            Địa chỉ FastAPI Server:
          </label>
          <input
            id="backend-url-input"
            type="url"
            value={urlInput}
            onChange={(e) => setUrlDraft(e.target.value)}
            placeholder="https://your-backend.trycloudflare.com"
            className="min-h-10 rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900"
          />
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                onApiUrlSave(urlInput);
                setUrlDraft(null);
              }}
              className="inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-slate-800"
            >
              <Server className="h-3.5 w-3.5" aria-hidden="true" />
              Lưu URL
            </button>
            <button
              type="button"
              onClick={onRefreshHealth}
              className="inline-flex min-h-9 items-center justify-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700 hover:border-blue-500 hover:text-blue-600"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Kiểm tra
            </button>
          </div>
          <p className="text-[0.7rem] leading-relaxed text-slate-500">
            Mặc định lấy từ biến môi trường <code>NEXT_PUBLIC_API_URL</code> trên Vercel. Có thể
            dán link Cloudflare Tunnel / Railway / Render tạm thời tại đây để demo bảo vệ.
          </p>
        </div>
      </details>

      {/* Knowledge Base Stats */}
      <section aria-labelledby="kb-stats-heading" className="flex flex-col gap-2">
        <h2 id="kb-stats-heading" className="text-sm font-bold text-slate-800">
          🗄️ Cơ sở tri thức pháp lý
        </h2>
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl border border-slate-200 bg-white p-2.5 shadow-xs">
            <div className="text-lg font-extrabold text-slate-900">800</div>
            <div className="text-xs font-medium text-slate-600">Văn bản quy phạm</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-2.5 shadow-xs">
            <div className="text-lg font-extrabold text-slate-900">42,592</div>
            <div className="text-xs font-medium text-slate-600">Chunks Điều/Khoản</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-2.5 shadow-xs">
            <div className="text-lg font-extrabold text-slate-900">43,478</div>
            <div className="text-xs font-medium text-slate-600">Liên kết hiệu lực</div>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-2.5 shadow-xs">
            <div className="text-lg font-extrabold text-slate-900">768d</div>
            <div className="text-xs font-medium text-slate-600">Bi-Encoder Vector</div>
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs leading-relaxed text-slate-700 shadow-xs">
          🤗 <b>Dataset:</b>{" "}
          <a
            href="https://huggingface.co/datasets/th1nhng0/vietnamese-legal-documents"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-blue-600 underline underline-offset-2"
          >
            th1nhng0/vietnamese-legal-documents
          </a>
          <br />
          🏛️ <b>Nguồn chuẩn:</b> Cổng thông tin vbpl.vn
          <br />
          ⚡ <b>Đồ thị:</b> 36,726 đỉnh • Duyệt &lt; 0.02s
        </div>
      </section>
    </aside>
  );
}
