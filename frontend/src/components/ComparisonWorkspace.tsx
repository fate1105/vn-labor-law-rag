"use client";

import { useState } from "react";
import { RotateCcw, Send } from "lucide-react";
import { compareRag } from "@/lib/api";
import { MarkdownContent } from "@/components/MarkdownContent";
import type { CompareResult, EffectLevel, ModelParams } from "@/types/rag";

const QUICK_PROMPTS: { label: string; query: string }[] = [
  {
    label: "💰 Lương tối thiểu vùng",
    query: "Mức lương tối thiểu vùng hiện tại là bao nhiêu?",
  },
  {
    label: "🇻🇳 Nghỉ lễ Quốc khánh 2/9",
    query: "Ngày nghỉ lễ Quốc khánh 2/9 người lao động được nghỉ bao nhiêu ngày hưởng nguyên lương?",
  },
  {
    label: "📄 Trợ cấp thôi việc",
    query: "Người lao động đơn phương chấm dứt hợp đồng lao động có được trợ cấp thôi việc không?",
  },
  {
    label: "👶 Nghỉ việc thai sản",
    query: "Thời gian nghỉ việc hưởng chế độ thai sản của lao động nữ là bao nhiêu tuần?",
  },
];

function getBadgeClass(level?: EffectLevel): string {
  switch (level) {
    case "OK":
      return "badge-ok";
    case "WARNING":
      return "badge-warning";
    case "DANGER":
      return "badge-danger";
    default:
      return "badge-unknown";
  }
}

function getCitationModifier(level?: EffectLevel): string {
  switch (level) {
    case "OK":
      return "citation-box--ok";
    case "WARNING":
      return "citation-box--warning";
    case "DANGER":
      return "citation-box--danger";
    default:
      return "";
  }
}

interface ComparisonWorkspaceProps {
  apiUrl: string;
  params: ModelParams;
}

export function ComparisonWorkspace({ apiUrl, params }: ComparisonWorkspaceProps) {
  const [queryInput, setQueryInput] = useState("");
  const [activeQuery, setActiveQuery] = useState<string | null>(null);
  const [result, setResult] = useState<CompareResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function runCompare(queryText: string) {
    const trimmed = queryText.trim();
    if (!trimmed) return;
    setActiveQuery(trimmed);
    setQueryInput(trimmed);
    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const data = await compareRag(apiUrl, trimmed, params);
      setResult(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Không thể gọi API đối chứng. Hãy kiểm tra Backend FastAPI đang chạy.",
      );
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    void runCompare(queryInput);
  }

  function handleReset() {
    setActiveQuery(null);
    setResult(null);
    setError(null);
    setQueryInput("");
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Quick Prompts */}
      <section aria-labelledby="quick-prompts-heading">
        <h2 id="quick-prompts-heading" className="mb-2.5 text-sm font-bold text-slate-600">
          🔍 Câu hỏi kiểm thử điển hình (Nhấp để chạy đối chứng song song):
        </h2>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
          {QUICK_PROMPTS.map((item) => (
            <button
              key={item.label}
              type="button"
              disabled={loading}
              onClick={() => void runCompare(item.query)}
              className="min-h-11 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-start text-sm font-semibold text-slate-900 shadow-xs transition hover:border-blue-500 hover:bg-blue-50/70 hover:text-blue-700 disabled:opacity-60"
            >
              {item.label}
            </button>
          ))}
        </div>
      </section>

      {/* Query Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
      >
        <label
          htmlFor="compare-query-input"
          className="mb-2 block text-sm font-bold text-slate-800"
        >
          Nhập câu hỏi tra cứu pháp luật lao động:
        </label>
        <div className="flex flex-col gap-2.5 sm:flex-row">
          <input
            id="compare-query-input"
            type="text"
            value={queryInput}
            onChange={(e) => setQueryInput(e.target.value)}
            placeholder="VD: tiền lương tối thiểu vùng, thử việc, kỷ luật sa thải, BHXH..."
            className="min-h-11 flex-1 rounded-xl border border-slate-300 bg-slate-50 px-3.5 py-2 text-sm text-slate-900 focus:bg-white"
            required
          />
          <button
            type="submit"
            disabled={loading || !queryInput.trim()}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-bold text-white shadow-xs transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            {loading ? "Đang đối chứng..." : "Tra cứu đối chứng"}
          </button>
        </div>
      </form>

      {/* Active Query Header */}
      {activeQuery && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 border-s-4 border-s-blue-600 bg-white px-4 py-3 shadow-xs">
          <div className="text-sm text-slate-900">
            <strong className="font-bold">📌 Nội dung yêu cầu:</strong> {activeQuery}
          </div>
          {!loading && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:border-blue-500 hover:text-blue-600"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Câu hỏi mới
            </button>
          )}
        </div>
      )}

      {/* Loading Indicator */}
      {loading && (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3.5 text-sm font-semibold text-blue-900"
        >
          <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
          ⏳ Đang chạy song song đồng thời Baseline RAG và Effect-Aware RAG...
        </div>
      )}

      {/* Error */}
      {error && (
        <div role="alert" className="danger-callout">
          <strong>⚠️ Không thể thực thi truy vấn:</strong> {error}
          <div className="mt-1 text-xs">
            Kiểm tra lại FastAPI server (<code>{apiUrl}</code>) đã chạy lệnh{" "}
            <code>uvicorn src.web.api:app --port 8000</code> hoặc thiết lập đúng URL trong mục{" "}
            <b>Kết nối Backend API</b> ở thanh bên trái.
          </div>
        </div>
      )}

      {/* Side-by-side Comparison Results */}
      {result && (
        <section aria-labelledby="compare-result-heading" className="flex flex-col gap-5">
          <h2 id="compare-result-heading" className="text-lg font-extrabold text-slate-900">
            ⚖️ Kết quả đối chứng song song giữa hai mô hình RAG
          </h2>

          {/* Summary Strip */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
              <div className="text-xs font-medium text-slate-600">⏱️ Thời gian chạy song song</div>
              <strong className="mt-1 block text-base font-extrabold text-slate-900">
                {result.total_latency.toFixed(2)} giây
              </strong>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
              <div className="text-xs font-medium text-slate-600">🔍 Rủi ro ở Baseline RAG</div>
              <strong
                className={`mt-1 block text-base font-extrabold ${
                  result.baseline_risky_chunks > 0 ? "text-red-600" : "text-green-600"
                }`}
              >
                {result.baseline_risky_chunks > 0
                  ? `⚠️ ${result.baseline_risky_chunks} đoạn luật cũ/sửa đổi`
                  : "✅ 0 đoạn rủi ro"}
              </strong>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
              <div className="text-xs font-medium text-slate-600">
                🛡️ Kiểm soát bởi Effect-Aware
              </div>
              <strong className="mt-1 block text-base font-extrabold text-emerald-700">
                {result.effect_aware.stats_llm.OK} OK • {result.effect_aware.stats_llm.WARNING} WARN
                {" • "}
                {result.effect_aware.stats_llm.DANGER} DANGER
              </strong>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
              <div className="text-xs font-medium text-slate-600">
                🕸️ Tốc độ thẩm định Đồ thị
              </div>
              <strong className="mt-1 block text-base font-extrabold text-slate-900">
                &lt; 0.02 giây (O(1) Cache)
              </strong>
            </div>
          </div>

          {/* 2 Columns */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {/* Baseline Column */}
            <article className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <div className="model-header-baseline">
                <span className="mb-1.5 inline-block rounded-md bg-slate-200 px-2 py-0.5 text-[0.7rem] font-extrabold tracking-wider text-slate-700 uppercase">
                  MÔ HÌNH ĐỐI CHỨNG (BASELINE)
                </span>
                <h3 className="text-base font-bold text-slate-800">
                  🔍 Baseline RAG (RAG truyền thống)
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                  Truy xuất thuần túy theo điểm tương đồng ngữ nghĩa Cosine (FAISS). Không nhận biết
                  vòng đời hiệu lực pháp lý.
                </p>
              </div>

              {result.baseline_risky_chunks > 0 && (
                <div className="danger-callout">
                  ⚠️ <strong>CẢNH BÁO RỦI RO PHÁP LÝ NGHIÊM TRỌNG:</strong>
                  <br />
                  Phát hiện <strong>{result.baseline_risky_chunks} đoạn trích dẫn</strong> trong ngữ
                  cảnh Baseline thuộc văn bản{" "}
                  <strong>ĐÃ HẾT HIỆU LỰC HOẶC ĐÃ SỬA ĐỔI</strong> nhưng vẫn đưa thẳng vào mô hình
                  sinh câu trả lời!
                </div>
              )}

              <MarkdownContent content={result.baseline.answer} />

              <p className="text-xs text-slate-500">
                ⏱️ Thời gian nhánh Baseline:{" "}
                <code className="rounded bg-slate-100 px-1.5 py-0.5">
                  {result.baseline.latency.toFixed(2)}s
                </code>
              </p>

              <details className="ui-details">
                <summary>
                  📋 Căn cứ Baseline đã nạp ({result.baseline.chunks.length} đoạn trích)
                </summary>
                <div className="ui-details-body flex flex-col gap-3 pt-3">
                  {result.baseline.chunks.map((c, idx) => {
                    const khoan = c.khoan_so ? `, Khoản ${c.khoan_so}` : "";
                    return (
                      <div key={`${c.doc_id}-${idx}`}>
                        <div className="text-sm font-bold text-slate-900">
                          {idx + 1}. {c.doc_title}{" "}
                          <span className="font-normal italic text-slate-600">
                            (Điều {c.dieu_so}
                            {khoan})
                          </span>
                        </div>
                        <div className="mt-1 flex flex-wrap gap-1.5">
                          <span className="rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono text-[0.72rem] text-slate-700">
                            Cosine: {c.score.toFixed(3)}
                          </span>
                          <span className="rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono text-[0.72rem] text-slate-700">
                            vbpl.vn: {c.effect_status_source || "Chưa xác định"}
                          </span>
                        </div>
                        <div className="citation-box mt-2">{c.text.trim()}</div>
                      </div>
                    );
                  })}
                </div>
              </details>
            </article>

            {/* Effect-Aware Column */}
            <article className="flex flex-col gap-3 rounded-2xl border border-emerald-200 bg-white p-4 shadow-sm">
              <div className="model-header-effect">
                <span className="mb-1.5 inline-block rounded-md bg-emerald-100 px-2 py-0.5 text-[0.7rem] font-extrabold tracking-wider text-emerald-800 uppercase">
                  MÔ HÌNH ĐỀ TÀI ĐỀ XUẤT
                </span>
                <h3 className="text-base font-bold text-emerald-950">
                  🛡️ Effect-Aware Knowledge Graph RAG
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-emerald-700">
                  Thẩm định qua Đồ thị Tri thức (36,726 đỉnh), tự động tái xếp hạng ưu tiên luật
                  hiện hành và gắn nhãn cảnh báo.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <span className="badge badge-ok">
                  🟢 Còn hiệu lực: {result.effect_aware.stats_llm.OK}
                </span>
                <span className="badge badge-warning">
                  🟡 Sửa đổi/Cảnh báo: {result.effect_aware.stats_llm.WARNING}
                </span>
                <span className="badge badge-danger">
                  🔴 Hết hiệu lực/Thay thế: {result.effect_aware.stats_llm.DANGER}
                </span>
              </div>

              <MarkdownContent content={result.effect_aware.answer} />

              <p className="text-xs text-slate-500">
                ⏱️ Thời gian nhánh Effect-Aware:{" "}
                <code className="rounded bg-slate-100 px-1.5 py-0.5">
                  {result.effect_aware.latency.toFixed(2)}s
                </code>{" "}
                (Duyệt đồ thị: <code className="rounded bg-slate-100 px-1.5 py-0.5">&lt; 0.02s</code>)
              </p>

              <details className="ui-details">
                <summary>
                  📋 Căn cứ Effect-Aware sau Rerank &amp; Thẩm định (
                  {result.effect_aware.llm_chunks.length} đoạn)
                </summary>
                <div className="ui-details-body flex flex-col gap-3 pt-3">
                  {result.effect_aware.llm_chunks.map((c, idx) => {
                    const lvl = c.effect_level || "UNKNOWN";
                    const khoan = c.khoan_so ? `, Khoản ${c.khoan_so}` : "";
                    return (
                      <div key={`${c.doc_id}-${idx}`}>
                        <div className="flex flex-wrap items-center gap-1.5 text-sm font-bold text-slate-900">
                          <span className={`badge ${getBadgeClass(lvl)}`}>{lvl}</span>
                          <span>
                            {idx + 1}. {c.doc_title}{" "}
                            <span className="font-normal italic text-slate-600">
                              (Điều {c.dieu_so}
                              {khoan})
                            </span>
                          </span>
                        </div>
                        {(lvl === "WARNING" || lvl === "DANGER") && c.effect_message && (
                          <p className="mt-1 text-xs font-medium text-amber-800">
                            ⚠️ {c.effect_message}
                          </p>
                        )}
                        <div className="mt-1 flex flex-wrap gap-1.5">
                          <span className="rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono text-[0.72rem] text-slate-700">
                            Cosine gốc: {c.score.toFixed(3)}
                          </span>
                          <span className="rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono text-[0.72rem] text-slate-700">
                            vbpl.vn: {c.effect_status_source || "Chưa xác định"}
                          </span>
                        </div>
                        <div className={`citation-box mt-2 ${getCitationModifier(lvl)}`}>
                          {c.text.trim()}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </details>
            </article>
          </div>

          {/* Expert Safety Verdict */}
          <article className="analysis-card">
            <strong>💡 NHẬN ĐỊNH CHUYÊN MÔN VỀ ĐỘ AN TOÀN PHÁP LÝ:</strong>
            <br />
            {result.has_diff ? (
              <>
                ✅ <strong>Hiệu quả kiểm soát của Effect-Aware RAG:</strong> Hệ thống đã kích hoạt
                thuật toán duyệt đồ thị phả hệ văn bản và phát hiện sự thay đổi trạng thái hiệu
                lực. Khác với Baseline RAG bị đánh lừa bởi độ tương đồng từ vựng của văn bản cũ,
                Effect-Aware RAG tự động đẩy lùi điều luật hết hiệu lực và phát cảnh báo tường minh,
                bảo vệ an toàn pháp lý cho người tra cứu.
              </>
            ) : (
              <>
                ℹ️ <strong>Trạng thái quy phạm ổn định:</strong> Đối với truy vấn này, toàn bộ các
                điều khoản có độ tương đồng cao nhất đều đang còn nguyên hiệu lực thi hành. Cả hai
                mô hình cùng hội tụ về các căn cứ pháp luật hiện hành.
              </>
            )}
          </article>
        </section>
      )}
    </div>
  );
}
