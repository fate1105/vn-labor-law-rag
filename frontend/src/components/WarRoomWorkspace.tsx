"use client";

import { useMemo, useRef, useState } from "react";
import { Download, FileText, Play, Printer, RotateCcw, Square } from "lucide-react";
import { downloadWarRoomDocx, streamWarRoom } from "@/lib/api";
import {
  buildWarRoomSceneHtml,
  DEFAULT_AGENT_STATES,
  DEFAULT_CASE_DIALOGUE,
  type AgentVisualState,
  type WarRoomSceneName,
} from "@/lib/warRoomScene";
import { A4DocumentSheet } from "@/components/A4DocumentSheet";
import { MarkdownContent } from "@/components/MarkdownContent";
import type { CaseDialogue, WarRoomResult } from "@/types/rag";

const SAMPLE_CASES: { label: string; text: string }[] = [
  {
    label: "🤰 Sa thải lao động mang thai",
    text: "Bà Lê Thị Hương, công nhân may tại Công ty TNHH May mặc Hưng Thịnh, đang mang thai tháng thứ 5. Do ốm sốt thai kỳ, bà nghỉ việc 03 ngày có giấy xác nhận của Trạm Y tế xã. Giám đốc công ty ban hành quyết định sa thải ngay lập tức và giữ 15 ngày lương tháng gần nhất. Bà Hương gửi đơn khiếu nại đến UBND xã yêu cầu can thiệp bảo vệ quyền lợi.",
  },
  {
    label: "⏰ Ép tăng ca vượt trần 300h",
    text: "Công ty Cơ khí Đại Phát bắt công nhân làm thêm 65 giờ trong tháng và đã tích lũy 340 giờ trong năm. Doanh nghiệp đe dọa trừ điểm thi đua và không tái ký hợp đồng nếu ai từ chối làm thêm. Tập thể công nhân làm đơn kiến nghị UBND xã can thiệp.",
  },
  {
    label: "🎓 Giữ bằng gốc & trừ cọc",
    text: "Công ty Bảo vệ Tân Bình giữ bản chính bằng đại học và thu tiền đặt cọc 5 triệu đồng của nhân viên khi ký hợp đồng. Khi nhân viên xin nghỉ việc đúng thời hạn báo trước, công ty từ chối trả lại bằng và không thanh toán lương tháng cuối. Người lao động khiếu nại lên cơ quan chức năng.",
  },
  {
    label: "🏥 Cắt HĐLĐ vì cách ly y tế",
    text: "Người lao động phải nghỉ việc 07 ngày để cách ly y tế do dịch bệnh truyền nhiễm. Công ty đơn phương chấm dứt hợp đồng lao động vì lý do tự ý bỏ việc trên 05 ngày cộng dồn và không trả trợ cấp thôi việc. Người lao động gửi đơn đề nghị giải quyết tranh chấp.",
  },
];

const SCENE_BY_STEP: Record<number, WarRoomSceneName> = {
  1: "search",
  2: "consult2",
  3: "debate3",
  4: "consult4",
  5: "report",
};

const RUNNING_SPEECH: Record<number, { speech: string; title: string }> = {
  1: {
    speech: "Đang tra cứu cơ sở dữ liệu pháp luật và loại bỏ điều luật [DANGER]...",
    title: "AGENT 1 đang rà soát căn cứ pháp luật hiện hành...",
  },
  2: {
    speech: "Đang khoanh vùng vi phạm & thiết kế 2 phương án xử lý...",
    title: "AGENT 2 đang thuyết trình các phương án xử lý vụ việc...",
  },
  3: {
    speech: "Đang phản biện các lỗ hổng của phương án Agent 2...",
    title: "AGENT 3 đang tranh luận & phân tích rủi ro...",
  },
  4: {
    speech: "Đang lập dự thảo văn bản công vụ chuẩn Nghị định 30/2020/NĐ-CP...",
    title: "AGENT 4 đang soạn thảo văn bản hành chính NĐ 30...",
  },
  5: {
    speech: "Đang chấm điểm ma trận so sánh đa tiêu chí và chốt giải pháp...",
    title: "AGENT 5 đang chủ trì ma trận đánh giá & ra quyết định...",
  },
};

const AGENT_TABS = [
  { id: "agent1", label: "⚖️ Agent 1: Căn cứ Pháp lý" },
  { id: "agent2", label: "💡 Agent 2: Đề xuất Phương án" },
  { id: "agent3", label: "🛡️ Agent 3: Phản biện Rủi ro" },
  { id: "agent4", label: "📜 Agent 4: Dự thảo NĐ 30 (A4)" },
  { id: "agent5", label: "🎖️ Agent 5: Ma trận Quyết định" },
] as const;

type AgentTabId = (typeof AGENT_TABS)[number]["id"];

interface WarRoomWorkspaceProps {
  apiUrl: string;
  modelName: string;
}

export function WarRoomWorkspace({ apiUrl, modelName }: WarRoomWorkspaceProps) {
  const [caseInput, setCaseInput] = useState("");
  const [activeCase, setActiveCase] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [logs, setLogs] = useState<string[]>([]);
  const [result, setResult] = useState<WarRoomResult | null>(null);
  const [activeTab, setActiveTab] = useState<AgentTabId>("agent1");
  const [docxBusy, setDocxBusy] = useState(false);

  const [agentStates, setAgentStates] =
    useState<Record<number, AgentVisualState>>(DEFAULT_AGENT_STATES);
  const [prevStates, setPrevStates] =
    useState<Record<number, AgentVisualState>>(DEFAULT_AGENT_STATES);
  const [sceneName, setSceneName] = useState<WarRoomSceneName>(null);
  const [actionMsg, setActionMsg] = useState(
    "Phòng tác chiến đang ở trạng thái trực ban — Nhấp chọn một hồ sơ mẫu phía trên hoặc nhập vụ việc bên dưới để bắt đầu hội chẩn.",
  );
  const [caseDialogue, setCaseDialogue] = useState<CaseDialogue>(DEFAULT_CASE_DIALOGUE);

  const abortRef = useRef<AbortController | null>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const sceneHtml = useMemo(
    () =>
      buildWarRoomSceneHtml({
        agentStates,
        prevStates,
        actionMsg,
        scene: sceneName,
        caseDialogue,
      }),
    [agentStates, prevStates, actionMsg, sceneName, caseDialogue],
  );

  async function executeCase(text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setCaseInput(trimmed);
    setActiveCase(trimmed);
    setRunning(true);
    setError(null);
    setResult(null);
    setLogs(["🚀 Khởi tạo phiên họp tác chiến 5 Chuyên gia AI..."]);
    setAgentStates({ ...DEFAULT_AGENT_STATES });
    setPrevStates({ ...DEFAULT_AGENT_STATES });
    setCaseDialogue(DEFAULT_CASE_DIALOGUE);
    setSceneName(null);
    setActionMsg("Đang kết nối 5 chuyên gia vào phòng làm việc...");
    setActiveTab("agent1");

    try {
      let currentStates: Record<number, AgentVisualState> = { ...DEFAULT_AGENT_STATES };
      let currentDialogue: CaseDialogue = DEFAULT_CASE_DIALOGUE;

      await streamWarRoom(
        apiUrl,
        trimmed,
        modelName,
        (evt) => {
          if (evt.type === "running") {
            const step = evt.step;
            const info = RUNNING_SPEECH[step] || {
              speech: evt.msg,
              title: `${evt.agent} đang xử lý...`,
            };
            const nextStates: Record<number, AgentVisualState> = {
              ...currentStates,
              [step]: { status: "active", speech: info.speech },
            };
            setPrevStates(currentStates);
            currentStates = nextStates;
            setAgentStates(nextStates);
            setSceneName(SCENE_BY_STEP[step] ?? null);
            setActionMsg(info.title);
            setLogs((prev) => [...prev, `⏳ [${evt.agent}]: ${evt.msg}`]);
          } else if (evt.type === "completed") {
            const step = evt.step;
            currentDialogue = evt.case_dialogue;
            setCaseDialogue(currentDialogue);
            const dynSpeech =
              currentDialogue.finale?.[step - 1] ||
              `Hoàn thành (${evt.output.latency.toFixed(1)}s)`;
            const nextStates: Record<number, AgentVisualState> = {
              ...currentStates,
              [step]: { status: "done", speech: dynSpeech },
            };
            setPrevStates(currentStates);
            currentStates = nextStates;
            setAgentStates(nextStates);
            setSceneName(null);
            setActionMsg(
              step < 5
                ? `🚶 ${evt.output.name} hoàn tất (${evt.output.latency.toFixed(1)}s) — chuyển hồ sơ sang bàn kế tiếp...`
                : `✅ ${evt.output.name} đã duyệt xong.`,
            );
            setLogs((prev) => [
              ...prev,
              `✅ [${evt.output.name}] hoàn tất (${evt.output.latency.toFixed(2)}s) — ${evt.output.title || ""}`,
            ]);
          } else if (evt.type === "finished") {
            setCaseDialogue(evt.case_dialogue);
            setSceneName("finale");
            setActionMsg("🏆 PHIÊN LÀM VIỆC HOÀN TẤT — ĐANG HỌP CHỐT HỒ SƠ...");
            setResult(evt.result);
            setLogs((prev) => [
              ...prev,
              `🎉 Toàn bộ 5 Agent đã hoàn tất (${evt.result.total_latency.toFixed(1)}s tổng cộng)!`,
            ]);
          } else if (evt.type === "error") {
            setError(evt.detail);
          }
        },
        controller.signal,
      );
    } catch (err) {
      if ((err as Error).name !== "AbortError") {
        setError(
          err instanceof Error
            ? err.message
            : "Lỗi kết nối khi điều phối War Room.",
        );
      }
    } finally {
      setRunning(false);
    }
  }

  function handleStop() {
    abortRef.current?.abort();
    setRunning(false);
    setLogs((prev) => [...prev, "⏹️ Đã dừng phiên họp theo yêu cầu người dùng."]);
  }

  function handleReset() {
    abortRef.current?.abort();
    setRunning(false);
    setActiveCase(null);
    setCaseInput("");
    setResult(null);
    setError(null);
    setLogs([]);
    setAgentStates({ ...DEFAULT_AGENT_STATES });
    setPrevStates({ ...DEFAULT_AGENT_STATES });
    setSceneName(null);
    setActionMsg(
      "Phòng tác chiến đang ở trạng thái trực ban — Nhấp chọn một hồ sơ mẫu phía trên hoặc nhập vụ việc bên dưới để bắt đầu hội chẩn.",
    );
  }

  async function handleDownloadDocx() {
    if (!result) return;
    setDocxBusy(true);
    try {
      await downloadWarRoomDocx(apiUrl, result.agents.agent4_draft.content);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Không thể xuất file .docx");
    } finally {
      setDocxBusy(false);
    }
  }

  function handleDownloadFullMarkdown() {
    if (!result) return;
    const fullDoc = [
      "# HỒ SƠ TƯ VẤN & THAM MƯU XỬ LÝ VỤ VIỆC PHÁP LÝ",
      "**Hệ thống AI Đa tác nhân (War Room Multi-Agent System)**",
      "",
      `## I. TÌNH HUỐNG / VỤ VIỆC ĐẦU VÀO\n${result.case_description}`,
      "",
      `## II. CĂN CỨ PHÁP LÝ HIỆN HÀNH (AGENT 1)\n${result.agents.agent1_retrieval.content}`,
      "",
      `## III. PHÂN TÍCH & CÁC PHƯƠNG ÁN XỬ LÝ (AGENT 2)\n${result.agents.agent2_solutions.content}`,
      "",
      `## IV. BÁO CÁO PHẢN BIỆN RỦI RO & KHẮC PHỤC (AGENT 3)\n${result.agents.agent3_critique.content}`,
      "",
      `## V. DỰ THẢO VĂN BẢN CÔNG VỤ (AGENT 4)\n${result.agents.agent4_draft.content}`,
      "",
      `## VI. MA TRẬN ĐÁNH GIÁ & KHUYẾN NGHỊ RA QUYẾT ĐỊNH (AGENT 5)\n${result.agents.agent5_evaluation.content}`,
    ].join("\n");

    const blob = new Blob([fullDoc], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "ho_so_tham_muu_war_room.md";
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function handleTabKeyDown(e: React.KeyboardEvent, idx: number) {
    let nextIdx: number | null = null;
    if (e.key === "ArrowRight") nextIdx = (idx + 1) % AGENT_TABS.length;
    else if (e.key === "ArrowLeft") nextIdx = (idx - 1 + AGENT_TABS.length) % AGENT_TABS.length;
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = AGENT_TABS.length - 1;

    if (nextIdx !== null) {
      e.preventDefault();
      setActiveTab(AGENT_TABS[nextIdx].id);
      tabRefs.current[nextIdx]?.focus();
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Sample Case Presets */}
      <section aria-labelledby="wr-samples-heading">
        <h2 id="wr-samples-heading" className="mb-2.5 text-sm font-bold text-slate-600">
          📋 Hồ sơ tình huống tranh chấp điển hình (Nhấp để nạp nhanh vào phòng tác chiến):
        </h2>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
          {SAMPLE_CASES.map((item) => (
            <button
              key={item.label}
              type="button"
              disabled={running}
              onClick={() => void executeCase(item.text)}
              className="min-h-11 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-start text-sm font-semibold text-slate-900 shadow-xs transition hover:border-blue-500 hover:bg-blue-50/70 hover:text-blue-700 disabled:opacity-60"
            >
              {item.label}
            </button>
          ))}
        </div>
      </section>

      {/* Case Input Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void executeCase(caseInput);
        }}
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
      >
        <label htmlFor="war-room-case-input" className="mb-2 block text-sm font-bold text-slate-800">
          Mô tả tình huống tranh chấp, khiếu nại hoặc công văn cần tham mưu xử lý:
        </label>
        <textarea
          id="war-room-case-input"
          rows={3}
          value={caseInput}
          onChange={(e) => setCaseInput(e.target.value)}
          placeholder="Nhập chi tiết vụ việc (thông tin người lao động, doanh nghiệp, hành vi vi phạm, yêu cầu xử lý)..."
          className="w-full rounded-xl border border-slate-300 bg-slate-50 p-3 text-sm text-slate-900 focus:bg-white"
          required
        />
        <div className="mt-3 flex flex-wrap items-center gap-2.5">
          <button
            type="submit"
            disabled={running || !caseInput.trim()}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-bold text-white shadow-xs transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            {running ? "Đang hội chẩn 5 Agents..." : "Kích hoạt War Room 5 Agents"}
          </button>
          {running && (
            <button
              type="button"
              onClick={handleStop}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-red-300 bg-red-50 px-4 text-sm font-bold text-red-700 hover:bg-red-100"
            >
              <Square className="h-4 w-4" aria-hidden="true" />
              Dừng phiên họp
            </button>
          )}
          {activeCase && !running && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-700 hover:border-blue-500 hover:text-blue-600"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              Vụ việc mới
            </button>
          )}
        </div>
      </form>

      {activeCase && (
        <div className="rounded-xl border border-slate-200 border-s-4 border-s-blue-600 bg-white px-4 py-3 text-sm text-slate-900 shadow-xs">
          <strong className="font-bold">📋 Hồ sơ vụ việc đang xử lý:</strong> {activeCase}
        </div>
      )}

      {/* 2D Interactive SVG Office Scene */}
      <section aria-labelledby="wr-scene-heading" className="flex flex-col gap-3">
        <h2 id="wr-scene-heading" className="text-lg font-extrabold text-slate-900">
          🏛️ Phòng Tác Chiến War Room — Phối hợp 5 Chuyên gia AI
        </h2>
        <div className="overflow-hidden rounded-2xl">
          <iframe
            title="Phòng tác chiến War Room mô phỏng 5 chuyên gia AI làm việc trực tuyến"
            srcDoc={sceneHtml}
            className="block w-full border-0"
            style={{ height: "540px" }}
          />
        </div>
      </section>

      {/* Live Progress Log */}
      {logs.length > 0 && (
        <details className="ui-details" open={running}>
          <summary>
            {running
              ? "⏳ Đang điều phối phiên họp tác chiến..."
              : "📋 Nhật ký điều phối 5 Chuyên gia AI"}
          </summary>
          <div className="ui-details-body pt-3">
            <ul aria-live="polite" className="flex flex-col gap-1.5 text-xs text-slate-700">
              {logs.map((entry, idx) => (
                <li key={idx}>{entry}</li>
              ))}
            </ul>
          </div>
        </details>
      )}

      {error && (
        <div role="alert" className="danger-callout">
          <strong>⚠️ Lỗi điều phối War Room:</strong> {error}
        </div>
      )}

      {/* Completed Dossier */}
      {result && (
        <section aria-labelledby="wr-dossier-heading" className="flex flex-col gap-4">
          <article className="rounded-xl border border-emerald-300 border-s-4 border-s-emerald-600 bg-gradient-to-r from-emerald-50 to-slate-50 p-4 shadow-xs">
            <h2 id="wr-dossier-heading" className="text-sm font-semibold text-emerald-950">
              🏛️ <strong>HỒ SƠ HỘI CHẨN ĐA TÁC NHÂN HOÀN TẤT:</strong> Quy trình tham mưu 5 bước
              khép kín thực thi trong <strong>{result.total_latency.toFixed(2)} giây</strong>.
            </h2>
            <div className="mt-2.5 flex flex-wrap gap-2">
              <span className="rounded-full border border-slate-300 bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-800">
                ⚖️ Agent 1 (Rà soát luật): {result.agents.agent1_retrieval.latency.toFixed(1)}s
              </span>
              <span className="rounded-full border border-slate-300 bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-800">
                💡 Agent 2 (Phương án): {result.agents.agent2_solutions.latency.toFixed(1)}s
              </span>
              <span className="rounded-full border border-slate-300 bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-800">
                🛡️ Agent 3 (Phản biện): {result.agents.agent3_critique.latency.toFixed(1)}s
              </span>
              <span className="rounded-full border border-slate-300 bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-800">
                🖋️ Agent 4 (Dự thảo NĐ 30): {result.agents.agent4_draft.latency.toFixed(1)}s
              </span>
              <span className="rounded-full border border-slate-300 bg-white px-2.5 py-0.5 text-xs font-semibold text-slate-800">
                🎖️ Agent 5 (Ma trận MCDA): {result.agents.agent5_evaluation.latency.toFixed(1)}s
              </span>
            </div>
          </article>

          {/* 5 Accessible Tabs */}
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div
              role="tablist"
              aria-label="Kết quả chi tiết từng Agent trong War Room"
              className="ui-tablist"
            >
              {AGENT_TABS.map((tab, idx) => {
                const selected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    ref={(el) => {
                      tabRefs.current[idx] = el;
                    }}
                    type="button"
                    role="tab"
                    id={`tab-${tab.id}`}
                    aria-selected={selected}
                    tabIndex={selected ? 0 : -1}
                    onClick={() => setActiveTab(tab.id)}
                    onKeyDown={(e) => handleTabKeyDown(e, idx)}
                    className="ui-tab"
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="p-5">
              {/* Tab 1 */}
              <div
                role="tabpanel"
                aria-labelledby="tab-agent1"
                hidden={activeTab !== "agent1"}
              >
                <h3 className="text-base font-bold text-slate-900">
                  {result.agents.agent1_retrieval.title ||
                    "Căn cứ Pháp lý & Tình trạng Hiệu lực Văn bản"}
                </h3>
                <p className="mt-1 mb-3 text-xs text-slate-500">
                  ⏱️ Thời gian: <code>{result.agents.agent1_retrieval.latency.toFixed(2)}s</code> •
                  Đã thẩm định qua Đồ thị Tri thức &amp; đẩy lùi văn bản [DANGER]
                </p>
                <MarkdownContent content={result.agents.agent1_retrieval.content} />
              </div>

              {/* Tab 2 */}
              <div
                role="tabpanel"
                aria-labelledby="tab-agent2"
                hidden={activeTab !== "agent2"}
              >
                <h3 className="text-base font-bold text-slate-900">
                  {result.agents.agent2_solutions.title ||
                    "Phân tích Bản chất & Đề xuất Phương án Xử lý"}
                </h3>
                <p className="mt-1 mb-3 text-xs text-slate-500">
                  ⏱️ Thời gian: <code>{result.agents.agent2_solutions.latency.toFixed(2)}s</code> •
                  Đối sánh Phương án Hòa giải cơ sở &amp; Phương án Chế tài hành chính
                </p>
                <MarkdownContent content={result.agents.agent2_solutions.content} />
              </div>

              {/* Tab 3 */}
              <div
                role="tabpanel"
                aria-labelledby="tab-agent3"
                hidden={activeTab !== "agent3"}
              >
                <h3 className="text-base font-bold text-slate-900">
                  {result.agents.agent3_critique.title ||
                    "Báo cáo Phản biện Rủi ro & Biện pháp Khắc phục"}
                </h3>
                <p className="mt-1 mb-3 text-xs text-slate-500">
                  ⏱️ Thời gian: <code>{result.agents.agent3_critique.latency.toFixed(2)}s</code> •
                  Rà soát thời hiệu (180 ngày / 06 tháng / 01 năm), chứng cứ &amp; nguy cơ khiếu kiện
                  ngược
                </p>
                <MarkdownContent content={result.agents.agent3_critique.content} />
              </div>

              {/* Tab 4: A4 NĐ 30 */}
              <div
                role="tabpanel"
                aria-labelledby="tab-agent4"
                hidden={activeTab !== "agent4"}
              >
                <h3 className="text-base font-bold text-slate-900">
                  {result.agents.agent4_draft.title ||
                    "Dự thảo Văn bản Hành chính (Chuẩn NĐ 30/2020/NĐ-CP)"}
                </h3>
                <p className="mt-1 mb-3 text-xs text-slate-500">
                  ⏱️ Thời gian: <code>{result.agents.agent4_draft.latency.toFixed(2)}s</code> •
                  Định dạng trang in A4 theo chuẩn Nghị định 30/2020/NĐ-CP (Times New Roman 13pt)
                </p>

                <div className="mb-4 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    disabled={docxBusy}
                    onClick={() => void handleDownloadDocx()}
                    className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    {docxBusy
                      ? "Đang tạo file Word..."
                      : "📥 Tải file Word (.docx) chuẩn NĐ 30"}
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:border-blue-500 hover:text-blue-600"
                  >
                    <Printer className="h-4 w-4" aria-hidden="true" />
                    In / Xuất PDF trang A4
                  </button>
                </div>

                <A4DocumentSheet markdown={result.agents.agent4_draft.content} />
              </div>

              {/* Tab 5 */}
              <div
                role="tabpanel"
                aria-labelledby="tab-agent5"
                hidden={activeTab !== "agent5"}
              >
                <h3 className="text-base font-bold text-slate-900">
                  {result.agents.agent5_evaluation.title ||
                    "Báo cáo Tham mưu & Ma trận Ra Quyết định Tối ưu"}
                </h3>
                <p className="mt-1 mb-3 text-xs text-slate-500">
                  ⏱️ Thời gian: <code>{result.agents.agent5_evaluation.latency.toFixed(2)}s</code> •
                  Chấm điểm đa tiêu chí (MCDA) &amp; Lộ trình hành động trình Cán bộ phê duyệt
                </p>
                <MarkdownContent content={result.agents.agent5_evaluation.content} />
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleDownloadFullMarkdown}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-bold text-slate-800 shadow-xs hover:border-blue-500 hover:text-blue-700"
          >
            <FileText className="h-4 w-4" aria-hidden="true" />
            📥 Tải toàn bộ Hồ sơ Tham mưu Tư vấn (.md)
          </button>
        </section>
      )}
    </div>
  );
}
