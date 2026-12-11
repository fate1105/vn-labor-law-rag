"""
FASTAPI BACKEND — HỆ THỐNG HỎI ĐÁP PHÁP LUẬT LAO ĐỘNG VIỆT NAM (EFFECT-AWARE RAG)
Tác giả: Trần Tấn Phúc | GVHD: ThS. Nguyễn Trung Kiệt
Chạy: uvicorn src.web.api:app --reload --port 8000
"""

import csv
import json
import math
import pathlib
import sys
from typing import Any, Dict, List

from fastapi import FastAPI, HTTPException, Query, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, StreamingResponse
from pydantic import BaseModel, Field

# Đảm bảo đường dẫn import thống nhất theo package gốc
CURRENT_DIR = pathlib.Path(__file__).resolve().parent
PROJECT_ROOT = CURRENT_DIR.parent.parent
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from src.agents.dialogue import create_default_case_dialogue, extract_case_dialogue_updates
from src.agents.war_room import WarRoomOrchestrator
from src.web.docx_exporter import build_nd30_docx_bytes
from src.web.rag_service import DEFAULT_LLM_MODEL, RAGService

EVALUATION_DIR = PROJECT_ROOT / "evaluation"
BENCHMARK_CSV_PATH = EVALUATION_DIR / "results" / "benchmark_summary.csv"
BENCHMARK_REPORT_PATH = EVALUATION_DIR / "bao_cao_thuc_nghiem_dinh_luong.md"
BENCHMARK_FIGURES = {
    "fig1_retrieval_metrics.png",
    "fig2_safety_risk_comparison.png",
    "fig3_mrr_by_category.png",
}

app = FastAPI(
    title="VN Labor Law Effect-Aware RAG API",
    description="API hệ thống hỏi đáp pháp luật lao động Việt Nam tích hợp kiểm tra hiệu lực văn bản & War Room Đa tác nhân",
    version="1.1.0",
)

# CORS middleware (hỗ trợ Next.js Frontend trên Vercel gọi trực tiếp)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


def _to_json_safe(obj: Any) -> Any:
    """Chuyển đệ quy các giá trị numpy/NaN sang kiểu Python thuần để serialize JSON an toàn."""
    if obj is None or isinstance(obj, (str, bool, int)):
        return obj
    if isinstance(obj, float):
        return None if (math.isnan(obj) or math.isinf(obj)) else obj
    if hasattr(obj, "item"):
        return _to_json_safe(obj.item())
    if isinstance(obj, dict):
        return {str(k): _to_json_safe(v) for k, v in obj.items()}
    if isinstance(obj, (list, tuple)):
        return [_to_json_safe(v) for v in obj]
    return str(obj)


# ── Schemas ──────────────────────────────────────────────────────────────────
class ChatRequest(BaseModel):
    query: str = Field(..., description="Câu hỏi pháp luật lao động")
    mode: str = Field("effect_aware", description="Chế độ: 'effect_aware' hoặc 'baseline'")
    top_k_retrieve: int = Field(7, ge=1, le=20, description="Số lượng chunk truy xuất từ FAISS")
    top_k_llm: int = Field(5, ge=1, le=10, description="Số lượng chunk đưa vào LLM sau rerank")
    model_name: str = Field(DEFAULT_LLM_MODEL, description="Mô hình Gemini sử dụng")
    temperature: float = Field(0.2, ge=0.0, le=1.0, description="Độ sáng tạo của LLM")


class CompareRequest(BaseModel):
    query: str = Field(..., description="Câu hỏi đối chứng giữa 2 mô hình")
    top_k_retrieve: int = Field(7, ge=1, le=20)
    top_k_llm: int = Field(5, ge=1, le=10)
    model_name: str = Field(DEFAULT_LLM_MODEL)
    temperature: float = Field(0.2, ge=0.0, le=1.0, description="Độ sáng tạo của LLM")


class WarRoomRequest(BaseModel):
    case_description: str = Field(..., description="Mô tả tình huống tranh chấp hoặc hồ sơ vụ việc")
    model_name: str = Field(DEFAULT_LLM_MODEL, description="Mô hình Gemini sử dụng cho 5 Agent")


class DocxRequest(BaseModel):
    draft_content: str = Field(..., description="Nội dung Markdown dự thảo văn bản NĐ 30 từ Agent 4")
    filename: str = Field("du_thao_van_ban_nd30.docx", description="Tên file Word xuất ra")


# ── Dependency / Service Loader ──────────────────────────────────────────────
def get_service() -> RAGService:
    return RAGService.get_instance()


# ── Endpoints ────────────────────────────────────────────────────────────────
@app.get("/")
def root():
    return {
        "project": "VN Labor Law RAG — Effect-Aware System",
        "author": "Trần Tấn Phúc",
        "supervisor": "ThS. Nguyễn Trung Kiệt",
        "version": "1.1.0",
        "docs_url": "/docs",
    }


@app.get("/ping")
def ping():
    """Healthcheck nhẹ không load mô hình ML để tránh timeout khi khởi động container."""
    return {"status": "ok"}


@app.get("/health")
def health_check():
    srv = get_service()
    return {
        "status": "healthy",
        "faiss_vectors": int(srv.index.ntotal),
        "metadata_rows": int(len(srv.meta)),
        "db_connected": srv.db_conn is not None,
        "war_room_ready": True,
        "version": "1.1.0",
    }


@app.post("/api/chat")
def chat(req: ChatRequest):
    """Gửi câu hỏi tới hệ thống RAG (hỗ trợ cả effect_aware và baseline)."""
    if not req.query.strip():
        raise HTTPException(status_code=400, detail="Câu hỏi không được để trống")

    srv = get_service()
    if req.mode == "baseline":
        result = srv.run_baseline(
            query=req.query,
            top_k=req.top_k_llm,
            model_name=req.model_name,
            temperature=req.temperature,
        )
    else:
        result = srv.run_effect_aware(
            query=req.query,
            top_k_retrieve=req.top_k_retrieve,
            top_k_llm=req.top_k_llm,
            model_name=req.model_name,
            temperature=req.temperature,
        )

    return _to_json_safe(result)


@app.post("/api/compare")
def compare_models(req: CompareRequest):
    """Chạy so sánh đối chứng song song giữa Baseline RAG và Effect-Aware RAG."""
    if not req.query.strip():
        raise HTTPException(status_code=400, detail="Câu hỏi không được để trống")

    srv = get_service()
    result = srv.compare(
        query=req.query,
        top_k_retrieve=req.top_k_retrieve,
        top_k_llm=req.top_k_llm,
        model_name=req.model_name,
        temperature=req.temperature,
    )
    return _to_json_safe(result)


@app.post("/api/war-room")
def run_war_room(req: WarRoomRequest):
    """Chạy đồng bộ quy trình War Room 5 Agent và trả về hồ sơ tổng hợp."""
    if not req.case_description.strip():
        raise HTTPException(status_code=400, detail="Nội dung tình huống không được để trống")

    srv = get_service()
    orchestrator = WarRoomOrchestrator(rag_service=srv, model_name=req.model_name)
    case_dialogue = create_default_case_dialogue()
    final_res = None

    for event in orchestrator.execute_stream(req.case_description, delay_between_agents=0.0):
        status = event.get("status")
        step = event.get("step")
        if status == "completed" and isinstance(step, int):
            case_dialogue = extract_case_dialogue_updates(step, event["output"], case_dialogue)
        elif status == "finished":
            final_res = event.get("result")

    if final_res is None:
        raise HTTPException(status_code=500, detail="Không thu được kết quả từ War Room Orchestrator")

    payload = final_res.to_dict()
    payload["case_dialogue"] = case_dialogue
    return _to_json_safe(payload)


@app.post("/api/war-room/stream")
def stream_war_room(req: WarRoomRequest):
    """Stream tiến trình từng bước của War Room 5 Agent qua Server-Sent Events (SSE)."""
    if not req.case_description.strip():
        raise HTTPException(status_code=400, detail="Nội dung tình huống không được để trống")

    def event_generator():
        try:
            srv = get_service()
            orchestrator = WarRoomOrchestrator(rag_service=srv, model_name=req.model_name)
            case_dialogue = create_default_case_dialogue()

            for event in orchestrator.execute_stream(req.case_description, delay_between_agents=0.0):
                status = event.get("status")
                step = event.get("step")

                if status == "running" and isinstance(step, int):
                    payload = {
                        "type": "running",
                        "step": step,
                        "agent": event.get("agent", ""),
                        "msg": event.get("msg", ""),
                    }
                elif status == "completed" and isinstance(step, int):
                    out = event["output"]
                    case_dialogue = extract_case_dialogue_updates(step, out, case_dialogue)
                    payload = {
                        "type": "completed",
                        "step": step,
                        "agent": out.agent_name,
                        "output": {
                            "agent_id": out.agent_id,
                            "name": out.agent_name,
                            "title": out.title,
                            "content": out.content,
                            "latency": round(float(out.latency), 2),
                            "metadata": out.metadata,
                        },
                        "case_dialogue": case_dialogue,
                    }
                elif status == "finished":
                    res = event["result"]
                    payload = {
                        "type": "finished",
                        "result": res.to_dict(),
                        "case_dialogue": case_dialogue,
                    }
                else:
                    continue

                yield f"data: {json.dumps(_to_json_safe(payload), ensure_ascii=False)}\n\n"
        except Exception as exc:
            err_payload = {"type": "error", "detail": str(exc)}
            yield f"data: {json.dumps(err_payload, ensure_ascii=False)}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


@app.post("/api/war-room/docx")
def export_war_room_docx(req: DocxRequest):
    """Chuyển dự thảo văn bản Agent 4 thành file Word (.docx) chuẩn A4 Nghị định 30/2020/NĐ-CP."""
    if not req.draft_content.strip():
        raise HTTPException(status_code=400, detail="Nội dung dự thảo không được để trống")

    docx_bytes = build_nd30_docx_bytes(req.draft_content)
    safe_name = "".join(c for c in req.filename if c.isalnum() or c in ("-", "_", ".")) or "du_thao_van_ban_nd30.docx"
    if not safe_name.lower().endswith(".docx"):
        safe_name += ".docx"

    return Response(
        content=docx_bytes,
        media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        headers={"Content-Disposition": f'attachment; filename="{safe_name}"'},
    )


@app.get("/api/documents/search")
def search_documents(
    q: str = Query(..., description="Từ khóa hoặc doc_id tìm kiếm"),
    limit: int = Query(10, ge=1, le=50),
):
    """Tìm kiếm văn bản trong phạm vi đề tài."""
    srv = get_service()
    return _to_json_safe(srv.search_docs(keyword=q, limit=limit))


@app.get("/api/documents/{doc_id}")
def document_detail(doc_id: str):
    """Tra cứu chi tiết hiệu lực và cây quan hệ của một văn bản."""
    srv = get_service()
    return _to_json_safe(srv.get_doc_relations(doc_id=doc_id))


@app.get("/api/benchmark")
def get_benchmark_data():
    """Trả về toàn bộ dữ liệu bảng kiểm thử Golden Testset 25 câu hỏi và báo cáo khoa học."""
    cases: List[Dict[str, Any]] = []
    if BENCHMARK_CSV_PATH.exists():
        with BENCHMARK_CSV_PATH.open("r", encoding="utf-8-sig") as f:
            reader = csv.DictReader(f)
            for row in reader:
                cases.append(dict(row))

    report_md = BENCHMARK_REPORT_PATH.read_text(encoding="utf-8") if BENCHMARK_REPORT_PATH.exists() else ""
    available_figs = sorted(
        f for f in BENCHMARK_FIGURES if (EVALUATION_DIR / "figures" / f).exists()
    )

    return {
        "cases": cases,
        "report_markdown": report_md,
        "figures": available_figs,
    }


@app.get("/api/benchmark/figures/{filename}")
def get_benchmark_figure(filename: str):
    """Phục vụ các ảnh biểu đồ thực nghiệm từ evaluation/figures."""
    if filename not in BENCHMARK_FIGURES:
        raise HTTPException(status_code=404, detail="Không tìm thấy biểu đồ")
    path = EVALUATION_DIR / "figures" / filename
    if not path.exists():
        raise HTTPException(status_code=404, detail="Tệp biểu đồ chưa tồn tại")
    return FileResponse(path, media_type="image/png")


@app.get("/api/benchmark/download/{kind}")
def download_benchmark_asset(kind: str):
    """Tải file CSV hoặc Markdown báo cáo thực nghiệm."""
    if kind == "csv" and BENCHMARK_CSV_PATH.exists():
        return FileResponse(
            BENCHMARK_CSV_PATH,
            media_type="text/csv",
            filename="benchmark_summary.csv",
        )
    if kind == "md" and BENCHMARK_REPORT_PATH.exists():
        return FileResponse(
            BENCHMARK_REPORT_PATH,
            media_type="text/markdown",
            filename="bao_cao_thuc_nghiem_dinh_luong.md",
        )
    raise HTTPException(status_code=404, detail="Không tìm thấy tài liệu yêu cầu")
