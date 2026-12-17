"use client";

import type { AppMode } from "@/types/rag";

interface HeroBannerProps {
  mode: AppMode;
}

export function HeroBanner({ mode }: HeroBannerProps) {
  if (mode === "benchmark") {
    return (
      <header className="hero-banner mb-5">
        <div className="mb-2 inline-flex min-h-6 items-center gap-1.5 rounded-full border border-white/20 bg-white/15 px-3 py-1 text-xs font-bold tracking-wide text-blue-200">
          📊 BÁO CÁO THỰC NGHIỆM ĐỊNH LƯỢNG • QUANTITATIVE BENCHMARK
        </div>
        <h1 className="hero-title mb-2 text-white">
          Đánh Giá Hiệu Năng: Baseline RAG vs Effect-Aware RAG
        </h1>
        <p className="hero-subtitle">
          Kiểm chứng thực nghiệm trên bộ dữ liệu chuẩn{" "}
          <strong className="font-bold text-blue-300">
            Golden Testset (25 kịch bản pháp lý thực tế)
          </strong>{" "}
          — đo lường độ chính xác truy xuất, thứ hạng nghịch đảo trung bình (MRR) và lá chắn an
          toàn hiệu lực văn bản.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <span className="inline-flex min-h-7 items-center gap-1.5 rounded-lg border border-white/15 bg-slate-900/40 px-3 py-1 text-xs font-medium text-slate-100">
            📋 Bộ kiểm thử: <b className="text-sky-300">25 câu hỏi chuẩn</b>
          </span>
          <span className="inline-flex min-h-7 items-center gap-1.5 rounded-lg border border-white/15 bg-slate-900/40 px-3 py-1 text-xs font-medium text-slate-100">
            📈 Tăng trưởng MRR: <b className="text-sky-300">+0.216 (0.667 → 0.883)</b>
          </span>
          <span className="inline-flex min-h-7 items-center gap-1.5 rounded-lg border border-white/15 bg-slate-900/40 px-3 py-1 text-xs font-medium text-slate-100">
            🏆 Hit@1: <b className="text-sky-300">84.0% (vs 44.0% Baseline)</b>
          </span>
          <span className="inline-flex min-h-7 items-center gap-1.5 rounded-lg border border-white/15 bg-slate-900/40 px-3 py-1 text-xs font-medium text-slate-100">
            ⚡ Duyệt đồ thị: <b className="text-sky-300">&lt; 0.02s</b>
          </span>
        </div>
      </header>
    );
  }

  const isWarRoom = mode === "war_room";

  return (
    <header className="hero-banner mb-5">
      <div className="mb-2 inline-flex min-h-6 items-center gap-1.5 rounded-full border border-white/20 bg-white/15 px-3 py-1 text-xs font-bold tracking-wide text-blue-200">
        {isWarRoom
          ? "🏛️ PHÒNG TÁC CHIẾN ĐA TÁC NHÂN • MULTI-AGENT LEGAL WORKFLOW"
          : "⚖️ ĐỐI CHỨNG HIỆU LỰC SONG SONG • EFFECT-AWARE KNOWLEDGE GRAPH RAG"}
      </div>
      <h1 className="hero-title mb-2 text-white">
        Hệ Thống Hỏi Đáp &amp; Tham Mưu Pháp Luật Lao Động Việt Nam
      </h1>
      <p className="hero-subtitle">
        {isWarRoom ? (
          <>
            Điều phối khép kín{" "}
            <strong className="font-bold text-blue-300">5 Chuyên gia AI</strong>: Rà soát điều
            luật hiện hành, thiết kế phương án xử lý, phản biện rủi ro thời hiệu, soạn thảo công
            văn chuẩn <strong className="font-bold text-blue-300">Nghị định 30/2020/NĐ-CP</strong>{" "}
            và chấm điểm ma trận MCDA.
          </>
        ) : (
          <>
            Đối chứng trực tiếp giữa{" "}
            <strong className="font-bold text-blue-300">Baseline RAG</strong> và{" "}
            <strong className="font-bold text-blue-300">Effect-Aware RAG</strong> theo{" "}
            <strong className="font-bold text-blue-300">Bộ luật Lao động 2019</strong> (cập nhật
            hết năm <strong className="font-bold text-blue-300">2024</strong>) — tự động phát hiện
            và ngăn chặn dẫn chiếu văn bản hết hiệu lực.
          </>
        )}
      </p>
      <div className="mt-4 flex flex-wrap gap-2">
        <span className="inline-flex min-h-7 items-center gap-1.5 rounded-lg border border-white/15 bg-slate-900/40 px-3 py-1 text-xs font-medium text-slate-100">
          📚 Phạm vi: <b className="text-sky-300">Bộ luật Lao động 2019 &amp; BHXH</b>
        </span>
        <span className="inline-flex min-h-7 items-center gap-1.5 rounded-lg border border-white/15 bg-slate-900/40 px-3 py-1 text-xs font-medium text-slate-100">
          🕸️ Đồ thị tri thức: <b className="text-sky-300">36,726 đỉnh / 42,569 cạnh</b>
        </span>
        <span className="inline-flex min-h-7 items-center gap-1.5 rounded-lg border border-white/15 bg-slate-900/40 px-3 py-1 text-xs font-medium text-slate-100">
          🛡️ Lá chắn hiệu lực: <b className="text-sky-300">OK • WARNING • DANGER</b>
        </span>
      </div>
    </header>
  );
}
