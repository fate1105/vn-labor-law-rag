"use client";

import { useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";
import { fetchLocalBenchmarkCases, fetchLocalBenchmarkReport } from "@/lib/api";
import { MarkdownContent } from "@/components/MarkdownContent";
import type { BenchmarkCaseRow } from "@/types/rag";

const CHART_TABS = [
  {
    id: "fig1",
    label: "📊 Biểu đồ 1: Năng lực Truy xuất (Hit@K & MRR)",
    src: "/benchmark/fig1_retrieval_metrics.png",
    alt: "Biểu đồ cột so sánh Hit@1, Hit@3, Hit@5 và MRR tổng thể giữa Baseline RAG và Effect-Aware RAG.",
    caption:
      "Hình 1: So sánh tỷ lệ Hit@1, Hit@3, Hit@5 và MRR tổng thể giữa Baseline RAG và Effect-Aware RAG.",
    noteTone: "blue" as const,
    note: "💡 Nhận xét khoa học: Effect-Aware RAG nâng chỉ số xếp hạng nghịch đảo MRR từ 0.667 lên 0.883 (+0.216; thuật toán thuần đạt 0.829 trước đính chính 175027), đưa văn bản mục tiêu lên vị trí Top 1 ở 84.0% số câu hỏi (so với 44.0% của Baseline) và Hit@5 đạt 100.0%.",
  },
  {
    id: "fig2",
    label: "🛡️ Biểu đồ 2: Lá chắn Rủi ro Pháp lý (Safety)",
    src: "/benchmark/fig2_safety_risk_comparison.png",
    alt: "Biểu đồ so sánh số đoạn trích hết hiệu lực lọt vào Top 5 của Baseline RAG so với số cờ cảnh báo DANGER của Effect-Aware RAG.",
    caption:
      "Hình 2: So sánh rủi ro lọt văn bản cũ vào Top 5 (Baseline) vs Cờ cảnh báo DANGER kích hoạt (Effect-Aware).",
    noteTone: "emerald" as const,
    note: "💡 Nhận xét khoa học: Baseline RAG đưa thẳng 68 đoạn văn bản hết hiệu lực (theo metadata CSDL) vào ngữ cảnh LLM mà không hề nhận biết. Effect-Aware RAG giảm số đoạn hết hiệu lực trong Top-5 xuống 44 và gắn cảnh báo tường minh cho toàn bộ 44 đoạn mức DANGER cùng 66 đoạn mức WARNING.",
  },
  {
    id: "fig3",
    label: "🎯 Biểu đồ 3: MRR theo Nhóm kịch bản",
    src: "/benchmark/fig3_mrr_by_category.png",
    alt: "Biểu đồ so sánh chỉ số MRR giữa Baseline RAG và Effect-Aware RAG trên từng nhóm câu hỏi.",
    caption: "Hình 3: So sánh chỉ số MRR cụ thể trên từng phân nhóm câu hỏi.",
    noteTone: "blue" as const,
    note: "💡 Nhận xét khoa học: Đối với nhóm Luật hiện hành (active_current), MRR tăng từ 0.617 lên 1.000 (+0.383) trên bộ kiểm thử này nhờ đẩy lùi sự gây nhiễu của Bộ luật Lao động 2012 và đính chính dữ liệu nguồn Luật BHXH 2024.",
  },
] as const;

type ChartTabId = (typeof CHART_TABS)[number]["id"];

export function BenchmarkDashboard() {
  const [cases, setCases] = useState<BenchmarkCaseRow[]>([]);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [reportMd, setReportMd] = useState("");
  const [activeChart, setActiveChart] = useState<ChartTabId>("fig1");
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  useEffect(() => {
    void fetchLocalBenchmarkCases().then(setCases);
    void fetchLocalBenchmarkReport().then(setReportMd);
  }, []);

  const selectedCase = cases[selectedIdx];

  function handleTabKeyDown(e: React.KeyboardEvent, idx: number) {
    let nextIdx: number | null = null;
    if (e.key === "ArrowRight") nextIdx = (idx + 1) % CHART_TABS.length;
    else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + CHART_TABS.length) % CHART_TABS.length;
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = CHART_TABS.length - 1;

    if (nextIdx !== null) {
      e.preventDefault();
      setActiveChart(CHART_TABS[nextIdx].id);
      tabRefs.current[nextIdx]?.focus();
    }
  }

  return (
    <div className="flex flex-col gap-6">
      {/* KPI Cards */}
      <section aria-label="Các chỉ số hiệu năng tổng quan" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <article className="flex min-h-26 flex-col gap-1.5 rounded-2xl border border-slate-200 border-t-[3px] border-t-blue-600 bg-white p-4 shadow-sm">
          <span className="text-xs font-semibold text-slate-500">🎯 Độ phủ truy xuất (Hit@5)</span>
          <strong className="text-2xl font-extrabold text-slate-900">100.0%</strong>
          <span className="inline-flex self-start rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
            ✓ Hit@1 đạt 84.0% (+40.0%)
          </span>
        </article>
        <article className="flex min-h-26 flex-col gap-1.5 rounded-2xl border border-slate-200 border-t-[3px] border-t-emerald-500 bg-white p-4 shadow-sm">
          <span className="text-xs font-semibold text-slate-500">
            📈 Mean Reciprocal Rank (MRR)
          </span>
          <strong className="text-2xl font-extrabold text-slate-900">0.883</strong>
          <span className="inline-flex self-start rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
            ▲ +0.216 so với Baseline (0.667)
          </span>
        </article>
        <article className="flex min-h-26 flex-col gap-1.5 rounded-2xl border border-slate-200 border-t-[3px] border-t-emerald-500 bg-white p-4 shadow-sm">
          <span className="text-xs font-semibold text-slate-500">
            ⚖️ MRR Nhóm Luật hiện hành
          </span>
          <strong className="text-2xl font-extrabold text-slate-900">1.000</strong>
          <span className="inline-flex self-start rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
            ▲ +0.383 so với Baseline (0.617)
          </span>
        </article>
        <article className="flex min-h-26 flex-col gap-1.5 rounded-2xl border border-slate-200 border-t-[3px] border-t-amber-500 bg-white p-4 shadow-sm">
          <span className="text-xs font-semibold text-slate-500">🛡️ Lá chắn Rủi ro Hiệu lực</span>
          <strong className="text-2xl font-extrabold text-slate-900">44 Cờ DANGER</strong>
          <span className="inline-flex self-start rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
            ✓ Kèm 66 WARNING (giảm cũ: 68 → 44)
          </span>
        </article>
      </section>

      {/* Responsive Semantic Summary Table */}
      <section aria-labelledby="bench-summary-heading" className="flex flex-col gap-3">
        <h2 id="bench-summary-heading" className="text-lg font-extrabold text-slate-900">
          📋 1. Bảng số liệu đối sánh tổng hợp theo phân nhóm kịch bản
        </h2>
        <div
          tabIndex={0}
          role="region"
          aria-labelledby="bench-summary-heading"
          className="bench-table-wrap"
        >
          <table className="bench-table">
            <caption className="visually-hidden">
              Bảng đối sánh chỉ số Hit@3, MRR và mức độ phát hiện văn bản hết hiệu lực theo từng
              nhóm câu hỏi
            </caption>
            <thead>
              <tr>
                <th scope="col">Nhóm câu hỏi</th>
                <th scope="col">Số câu</th>
                <th scope="col">Base Hit@3</th>
                <th scope="col">Eff Hit@3</th>
                <th scope="col">Base MRR</th>
                <th scope="col">Eff MRR</th>
                <th scope="col">Chênh lệch MRR</th>
                <th scope="col">Base Chunks cũ</th>
                <th scope="col">Eff Cờ DANGER</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Bẫy hiệu lực (repealed_trap)</th>
                <td>10</td>
                <td>80.0%</td>
                <td>90.0%</td>
                <td>0.717</td>
                <td>
                  <strong>0.787</strong>
                </td>
                <td className="font-bold text-emerald-700">+0.070</td>
                <td>25</td>
                <td>14</td>
              </tr>
              <tr>
                <th scope="row">Luật hiện hành (active_current)</th>
                <td>10</td>
                <td>100.0%</td>
                <td>100.0%</td>
                <td>0.617</td>
                <td>
                  <strong>1.000</strong>
                </td>
                <td className="font-bold text-emerald-700">+0.383</td>
                <td>30</td>
                <td>21</td>
              </tr>
              <tr>
                <th scope="row">Dẫn chiếu chi tiết (guidance)</th>
                <td>5</td>
                <td>100.0%</td>
                <td>80.0%</td>
                <td>0.667</td>
                <td>
                  <strong>0.840</strong>
                </td>
                <td className="font-bold text-emerald-700">+0.173</td>
                <td>13</td>
                <td>9</td>
              </tr>
              <tr>
                <th scope="row">TỔNG THỂ (OVERALL)</th>
                <td>25</td>
                <td>92.0%</td>
                <td>92.0%</td>
                <td>0.667</td>
                <td>0.883</td>
                <td>+0.216</td>
                <td>68</td>
                <td>44</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* 3 Charts Tabs */}
      <section aria-labelledby="bench-charts-heading" className="flex flex-col gap-3">
        <h2 id="bench-charts-heading" className="text-lg font-extrabold text-slate-900">
          📈 2. Trực quan hóa kết quả thực nghiệm
        </h2>
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div role="tablist" aria-label="Biểu đồ thực nghiệm" className="ui-tablist">
            {CHART_TABS.map((tab, idx) => {
              const selected = activeChart === tab.id;
              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabRefs.current[idx] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`chart-tab-${tab.id}`}
                  aria-selected={selected}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => setActiveChart(tab.id)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  className="ui-tab"
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
          <div className="p-5">
            {CHART_TABS.map((tab) => (
              <div
                key={tab.id}
                role="tabpanel"
                aria-labelledby={`chart-tab-${tab.id}`}
                hidden={activeChart !== tab.id}
              >
                <figure className="flex flex-col items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={tab.src}
                    alt={tab.alt}
                    className="max-h-[34rem] w-full rounded-xl border border-slate-200 bg-white object-contain"
                  />
                  <figcaption className="text-center text-xs text-slate-500">
                    {tab.caption}
                  </figcaption>
                </figure>
                <p
                  className={`mt-4 rounded-xl border p-3.5 text-sm leading-relaxed ${
                    tab.noteTone === "emerald"
                      ? "border-emerald-200 bg-emerald-50 text-emerald-950"
                      : "border-blue-200 bg-blue-50 text-blue-950"
                  }`}
                >
                  {tab.note}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Test Case Inspector */}
      <section aria-labelledby="bench-inspector-heading" className="flex flex-col gap-3">
        <h2 id="bench-inspector-heading" className="text-lg font-extrabold text-slate-900">
          🔍 3. Thanh tra chi tiết từng kịch bản kiểm thử (Test Case Inspector)
        </h2>
        {cases.length > 0 ? (
          <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="bench-case-select" className="text-sm font-bold text-slate-800">
                Chọn kịch bản kiểm thử để đối chiếu chi tiết:
              </label>
              <select
                id="bench-case-select"
                value={selectedIdx}
                onChange={(e) => setSelectedIdx(Number(e.target.value))}
                className="min-h-11 rounded-xl border border-slate-300 bg-slate-50 px-3 text-sm text-slate-900"
              >
                {cases.map((c, idx) => (
                  <option key={c.id} value={idx}>
                    {c.id} — [{c.category.toUpperCase()}] {c.question.slice(0, 72)}
                    {c.question.length > 72 ? "..." : ""}
                  </option>
                ))}
              </select>
            </div>

            {selectedCase && (
              <>
                <div className="rounded-xl border border-slate-200 border-s-4 border-s-blue-600 bg-slate-50 px-4 py-3 text-sm text-slate-900">
                  <strong>📌 Câu hỏi {selectedCase.id}:</strong> {selectedCase.question}
                </div>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <article className="model-header-baseline">
                    <span className="mb-2 inline-block rounded-md bg-slate-200 px-2 py-0.5 text-[0.7rem] font-extrabold text-slate-700 uppercase">
                      KẾT QUẢ BASELINE RAG
                    </span>
                    <ul className="space-y-1 text-sm text-slate-800">
                      <li>
                        • <strong>Hit@3:</strong>{" "}
                        {selectedCase["baseline_hit@3"] === "1"
                          ? "✅ Có trong Top 3"
                          : "❌ Không đạt"}
                      </li>
                      <li>
                        • <strong>Hit@5:</strong>{" "}
                        {selectedCase["baseline_hit@5"] === "1"
                          ? "✅ Có trong Top 5"
                          : "❌ Không đạt"}
                      </li>
                      <li>
                        • <strong>Điểm xếp hạng MRR:</strong>{" "}
                        <code className="rounded bg-slate-100 px-1.5 py-0.5">
                          {selectedCase.baseline_mrr}
                        </code>
                      </li>
                      <li>
                        • <strong>Đoạn luật cũ lọt Top 5:</strong>{" "}
                        <strong className="text-red-600">
                          {selectedCase.baseline_outdated_in_top5} đoạn trích
                        </strong>
                      </li>
                    </ul>
                  </article>

                  <article className="model-header-effect">
                    <span className="mb-2 inline-block rounded-md bg-emerald-100 px-2 py-0.5 text-[0.7rem] font-extrabold text-emerald-800 uppercase">
                      KẾT QUẢ EFFECT-AWARE RAG
                    </span>
                    <ul className="space-y-1 text-sm text-slate-800">
                      <li>
                        • <strong>Hit@3:</strong>{" "}
                        {selectedCase["effect_hit@3"] === "1"
                          ? "✅ Có trong Top 3"
                          : "❌ Không đạt"}
                      </li>
                      <li>
                        • <strong>Hit@5:</strong>{" "}
                        {selectedCase["effect_hit@5"] === "1"
                          ? "✅ Có trong Top 5"
                          : "❌ Không đạt"}
                      </li>
                      <li>
                        • <strong>Điểm xếp hạng MRR:</strong>{" "}
                        <code className="rounded bg-emerald-50 px-1.5 py-0.5">
                          {selectedCase.effect_mrr}
                        </code>
                      </li>
                      <li>
                        • <strong>Cờ hiệu lực kích hoạt:</strong>{" "}
                        <strong className="text-red-600">
                          {selectedCase.effect_danger_in_top5} DANGER
                        </strong>{" "}
                        •{" "}
                        <strong className="text-amber-700">
                          {selectedCase.effect_warning_in_top5} WARNING
                        </strong>
                      </li>
                    </ul>
                  </article>
                </div>
              </>
            )}
          </div>
        ) : (
          <p className="text-sm text-slate-500">Đang tải bảng kịch bản kiểm thử...</p>
        )}
      </section>

      {/* Downloads & Full Report */}
      <section aria-labelledby="bench-dl-heading" className="flex flex-col gap-3">
        <h2 id="bench-dl-heading" className="text-lg font-extrabold text-slate-900">
          📥 4. Xuất dữ liệu phục vụ Thuyết minh &amp; Bảo vệ Đồ án
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <a
            href="/benchmark/benchmark_summary.csv"
            download="benchmark_summary.csv"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-bold text-slate-800 shadow-xs hover:border-blue-500 hover:text-blue-700"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            📥 Tải Bảng Dữ liệu Thực nghiệm (.csv)
          </a>
          <a
            href="/benchmark/bao_cao_thuc_nghiem_dinh_luong.md"
            download="bao_cao_thuc_nghiem_dinh_luong.md"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-bold text-slate-800 shadow-xs hover:border-blue-500 hover:text-blue-700"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            📥 Tải Toàn văn Báo cáo Khoa học (.md)
          </a>
        </div>

        {reportMd && (
          <details className="ui-details">
            <summary>📄 Xem trực tiếp Toàn văn Báo cáo Thực nghiệm Định lượng</summary>
            <div className="ui-details-body pt-3">
              <MarkdownContent content={reportMd} />
            </div>
          </details>
        )}
      </section>
    </div>
  );
}
