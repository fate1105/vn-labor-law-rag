# 📊 Tổng hợp tiến độ — VN Labor Law RAG
**Tác giả:** Trần Tấn Phúc | **GVHD:** ThS. Nguyễn Trung Kiệt  
**Cập nhật:** 15/12/2026

---

## 🟢 Tiến độ tổng quan

| Giai đoạn | Số bước | Hoàn thành | Tỷ lệ |
|---|---|---|---|
| Data Pipeline (Bước 1–5) | 5 | 5 | ✅ **100%** |
| Baseline RAG (Bước 6) | 1 | 1 | ✅ **100%** |
| Effect-Aware RAG (Bước 7–10) | 4 | 4 | ✅ **100%** |
| War Room Multi-Agent & Web UI / API (Bước 11) | 1 | 1 | ✅ **100%** |
| Evaluation / Báo cáo thực nghiệm (Bước 12–14) | 3 | 3 | ✅ **100%** |
| **Tổng cộng** | **14** | **14** | ✅ **100%** |

---

## ✅ Chi tiết từng bước đã hoàn thành

### 📁 Bước 1 — Lọc dữ liệu (`1_filter.py`)

| Chỉ số | Giá trị |
|---|---|
| Tổng văn bản trong dataset gốc (metadata.parquet) | ~171,000 |
| File content.parquet (raw) | ~748 MB trên disk |
| Văn bản sau lọc | **800 văn bản** |
| Chiến lược lọc | 3 tầng: EXACT_TITLE → PRIORITY → KEYWORD |

**Phân bố 800 văn bản theo nhóm:**

| Nhóm | Số văn bản | Mô tả |
|---|---|---|
| `tien_luong` | 350 | Tiền lương, lương tối thiểu, làm thêm giờ |
| `hop_dong_lao_dong` | 200 | Hợp đồng, sa thải, trợ cấp thôi việc |
| `bao_hiem_xa_hoi` | 150 | BHXH, BHYT, thai sản, hưu trí |
| `priority_doc` | 86 | Bộ luật/Luật liên quan lĩnh vực |
| `exact_title` | 14 | Bộ luật Lao động 2019, Luật BHXH 2014... |
| **Tổng** | **800** | |

---

### 📁 Bước 2 — Làm sạch metadata (`2_clean.py`)

| Chỉ số | Giá trị |
|---|---|
| Đầu vào | 800 văn bản |
| Đầu ra (`cleaned_documents.csv`) | **799 văn bản** (loại 1 văn bản lỗi) |
| Xử lý | Chuẩn hóa nhãn, liên kết văn bản-HTML, sửa bug mất cột |

---

### 📁 Bước 3 — Chunk hóa (`3_segment.py`)

| Chỉ số | Giá trị |
|---|---|
| Đầu vào | 799 văn bản |
| Đầu ra (`segmented_chunks.csv`) | **42,592 chunks** |
| Chiến lược parse | Strict regex → Loose regex → Fallback toàn văn |

**Phân bố chunks theo nhóm:**

| Nhóm | Số chunks |
|---|---|
| `hop_dong_lao_dong` | 18,161 |
| `tien_luong` | 12,165 |
| `exact_title` | 5,355 |
| `bao_hiem_xa_hoi` | 4,459 |
| `priority_doc` | 2,452 |
| **Tổng** | **42,592** |

> [!NOTE]  
> Mỗi chunk = 1 Điều hoặc 1 Khoản, kèm metadata đầy đủ: `doc_id`, `doc_title`, `dieu_so`, `khoan_so`, `chuong`, `effect_status_source`, `matched_group`.

---

### 📁 Bước 4 — Embedding (`4_embed.py`)

| Chỉ số | Giá trị |
|---|---|
| Model | `bkai-foundation-models/vietnamese-bi-encoder` |
| Số vectors | **42,592** |
| Chiều vector | **768** |
| File output | `chunk_embeddings.npy` (124.7 MB) |
| Tiền xử lý | PyVi tokenizer trước khi encode |

---

### 📁 Bước 5 — FAISS Index (`5_index.py`)

| Chỉ số | Giá trị |
|---|---|
| Số vectors trong index | **42,592** |
| Chiều | **768** |
| Index type | FAISS IndexFlatIP (cosine similarity) |
| File output | `faiss.index` (124.7 MB) |
| Top-K retrieval | K=5 (baseline) / K=7 (effect-aware) |

---

### 📁 Bước 6 — Baseline RAG (`6_baseline_rag.py`)

| Thành phần | Chi tiết |
|---|---|
| Retrieval | FAISS semantic search, top-5 chunks |
| LLM | Google Gemini API — `gemini-2.5-flash` (miễn phí) |
| Augmentation | Build context từ 5 chunks có trích dẫn nguồn |
| Generation | temperature=0.2, max_output_tokens=1024 |
| System Prompt | Chỉ trả lời từ context, bắt buộc trích dẫn `(Nguồn: ..., Điều N)` |
| Pipeline | Query → ViTokenizer → FAISS → Build context → Gemini → Answer |

---

### 📁 Bước 7 — Chuẩn hóa Relationships (`7_relationships.py`)

| Chỉ số | Giá trị |
|---|---|
| Tổng quan hệ gốc (`relationships.parquet`) | **1,033,255** |
| Số loại quan hệ gốc | nhiều loại (raw) |
| Sau khi map → 5 nhóm chuẩn hóa | **43,478 quan hệ** |
| File output | `relationships_clean.csv` (2.2 MB) |

**Phân bố 43,478 quan hệ sau chuẩn hóa:**

| Loại | Số lượng | Importance | Ý nghĩa |
|---|---|---|---|
| `DAN_CHIEU` | 39,491 | 1 | Dẫn chiếu, căn cứ |
| `HUONG_DAN` | 1,654 | 2 | Hướng dẫn thi hành |
| `BAI_BO` | 1,324 | 4 | Bãi bỏ, đình chỉ ⚠️ |
| `THAY_THE` | 541 | 5 | Thay thế toàn bộ 🔴 |
| `SUA_DOI` | 468 | 3 | Sửa đổi, bổ sung ⚠️ |

---

### 📁 Bước 8 — Xây đồ thị NetworkX + SQLite (`8_build_graph.py`)

| Chỉ số | Giá trị |
|---|---|
| Nodes (văn bản) trong graph | **36,726** |
| Edges (quan hệ) trong graph | **42,571** |
| Node trong phạm vi đề tài | 800 |
| File pickle | `legal_graph.gpickle` (3.5 MB) |
| SQLite DB | `legal_graph.db` (4.6 MB) |
| DB: bảng `documents` | 800 records |
| DB: bảng `relationships` | 43,478 records |
| Chức năng | `query_affected_by()`, `trace_chain()` (BFS, max_depth=5) |

> [!NOTE]  
> Graph có nhiều node hơn 800 vì các `other_doc_id` từ relationships ngoài phạm vi đề tài cũng được thêm vào (node với `in_scope=False`).

---

### 📁 Bước 9 — Effect Checker (`9_effect_checker.py`)

| Thành phần | Chi tiết |
|---|---|
| Class | `EffectChecker` (singleton, lazy-loaded) |
| Levels | OK / WARNING / DANGER / UNKNOWN |
| Method chính | `check_effect_status(doc_id)` → EffectStatus |
| Method chính | `check_chunks(chunks)` → enriched + reranked list |
| Method chính | `build_context_with_warning(chunks)` → context string |
| Logic phân loại | Đọc `effect_status_source` gốc + tra đồ thị `THAY_THE`/`BAI_BO` kết hợp bộ lọc nhiễu thời gian (`_parse_date` theo `issue_date`) |
| Reranking | Ổn định theo bậc: `OK` → `WARNING` → `UNKNOWN` → `DANGER` (giữ nguyên thứ tự FAISS cùng bậc) |
| Status map | 8 giá trị gốc → `OK` / `WARNING` / `DANGER` / `UNKNOWN` |

**Kết quả kiểm định hiệu lực & tối ưu hiệu năng:**
- **Bộ lọc nhiễu thời gian (`issue_date`):** Bỏ qua các cạnh `THAY_THE`/`BAI_BO` có `source_issue_date < target_issue_date` (tránh gán oan văn bản mới bởi cạnh ngược), giữ suy luận thận trọng khi văn bản nguồn ngoài tập 800 bản thiếu `issue_date`.
- **Ma trận chuyển đổi trên 800 văn bản:** Từ `348` bản gốc `Còn hiệu lực` → `231 OK`, `30 WARNING`, `87 DANGER`; từ `52` bản gốc `Hết hiệu lực một phần` → `21 WARNING`, `31 DANGER`. Tổng cộng đồ thị phát hiện thêm **118 văn bản `DANGER`** (`394 → 512`).
- **Tốc độ tra cứu:** Truy vấn SQLite trực tiếp đạt **0.210 ms/doc**; bảng băm RAM `O(1)` trong `RAGService` đạt **0.26 µs/doc** (`0.00026 ms`).

**Ánh xạ trạng thái hiệu lực:**

| Giá trị gốc (vbpl.vn) | Level |
|---|---|
| Còn hiệu lực | ✅ OK |
| Hết hiệu lực một phần / Ngưng hiệu lực một phần / Chưa có hiệu lực | ⚠️ WARNING |
| Ngưng hiệu lực / Hết hiệu lực toàn bộ / Không còn phù hợp | 🔴 DANGER |
| Chưa xác định | ❓ UNKNOWN |

---

### 📁 Bước 10 — Effect-Aware RAG (`10_effect_aware_rag.py`)

| Thành phần | Chi tiết |
|---|---|
| Top-K retrieval | **7** (nhiều hơn baseline 5 để có buffer rerank) |
| Chunks dùng cho LLM | Top **5** sau rerank |
| System Prompt bổ sung | LLM phải đề cập cảnh báo [WARNING]/[DANGER] trong câu trả lời |
| Context format | Kèm `⚠️ [WARNING/DANGER] message` cho từng chunk |
| Output bổ sung | Bảng tóm tắt hiệu lực (✅/⚠️/🔴/❓) từng chunk |
| Điểm khác vs Baseline | +EffectChecker → +Rerank → +Warning context → +LLM-aware prompt |

---

### 📁 Bước 11 — War Room Đa Tác Nhân, Giao diện Web & Backend API (`src/agents/`, `src/web/`, `frontend/`)

| Thành phần | Chi tiết |
|---|---|
| Multi-Agent War Room | `src/agents/war_room.py`, `prompts.py`, `dialogue.py` — 5 Agent AI phối hợp khép kín, tích hợp `_AGENCY_RULE` chuẩn cơ cấu hành chính sau năm 2025 (loại bỏ `Phòng/Sở LĐ-TB&XH`), xuất dự thảo văn bản A4 chuẩn Nghị định 30/2020/NĐ-CP và ma trận MCDA |
| Xuất Word & Service Layer | `src/web/docx_exporter.py` (xuất `.docx` OOXML thuần Python), `src/web/rag_service.py` (Singleton, `ThreadPoolExecutor(max_workers=2)` chạy song song, cache RAM `O(1)`, `max_output_tokens=16384`, `thinking_budget=1024`, fallback `gemini-2.5-flash` → `gemini-2.5-flash-lite` → `gemini-3.5-flash-lite` khi lỗi `429`) |
| Web UI (Streamlit & Next.js) | Streamlit (`src/web/app.py`, `comparison_ui.py`, `war_room_ui.py`, `benchmark_ui.py`, `ui_styles.py`) và **Next.js `16.5.1` + React `19.3.1` + Tailwind CSS `4.3.3`** (`frontend/`, deploy Vercel: `https://vnlabor-law-rag.vercel.app`) |
| Backend REST API & Docker | `src/web/api.py` (FastAPI `v1.1.0`, **13 endpoints** gồm `/`, `/ping`, `/health`, `/api/chat`, `/api/compare`, `/api/war-room`, `/api/war-room/stream` SSE, `/api/war-room/docx`, `/api/documents/search`, `/api/documents/{doc_id}`, `/api/benchmark`, `/api/benchmark/figures/{filename}`, `/api/benchmark/download/{kind}`) + `Dockerfile` (`python:3.11-slim`, tự động fetch Git LFS `faiss.index`) |
| Cách chạy Web UI | Streamlit: `streamlit run src/web/app.py` \| Next.js: `cd frontend; npm run dev` |
| Cách chạy API | `uvicorn src.web.api:app --reload --port 8000` (Swagger `/docs`) |

---

### 📁 Bước 12–14 — Bộ Kiểm Thử Chuẩn & Đánh Giá Định Lượng (`evaluation/`)

| Thành phần | Chi tiết |
|---|---|
| Golden Testset | `evaluation/golden_testset.json` — **25 câu hỏi thực tế** chia 3 nhóm (`repealed_trap`: 10, `active_current`: 10, `guidance_cross_ref`: 5), đã rà soát `Q01`, `Q16`, `Q17` theo Luật BHXH 41/2024/QH15 |
| Script Benchmark & Đồ thị | `evaluation/run_benchmark.py`, `evaluation/plot_results.py`, `evaluation/figures/` (`fig1_retrieval_metrics.png`, `fig2_safety_risk_comparison.png`, `fig3_mrr_by_category.png`), `evaluation/results/` (`benchmark_summary.csv`, `benchmark_detailed.json`, `war_room_eval.json`) |
| Kết quả Truy xuất (`n=25` / `n=24` hợp lệ loại Q08) | **MRR đạt 0.823** vs `0.650` (`+0.173`; `n=24`: **0.857** vs `0.677`), **Hit@1 đạt 76.0%** vs `44.0%` (`n=24`: **79.2%** vs `45.8%`), **Hit@3 đạt 88.0%** vs `92.0%` (`n=24`: **91.7%** vs `95.8%`), **Hit@5 đạt 96.0%** (`n=24`: **100.0%**), gắn cờ **54 DANGER + 58 WARNING** (`n=24`: `53 + 58`) |
| Kết quả Sinh câu trả lời (`n=25`) | **Fact Coverage đạt 76.1%** vs `72.9%` (`n=24`: **77.2%** vs `76.0%`; riêng nhóm `repealed_trap` tăng **68.2% → 83.5%**); **Warning Rate đạt 100.0% (25/25)** vs **16.0% (4/25)** |
| Ablation Study (`n=24`, 5 cấu hình) | Chứng minh bộ lọc nhiễu thời gian quyết định độ chính xác (tắt lọc nhiễu khiến `Hit@1` giảm từ `79.2%` xuống `37.5%`, `MRR` giảm xuống `0.610`, `DANGER` tăng lên `112`) |
| Kiểm chứng mẫu `30/118` & War Room | Kiểm tra ngẫu nhiên `30/118` (`seed=42`) nhãn `DANGER` mới: `6/30 (20.0%)` cạnh thuận thời gian hợp lệ, `24/30 (80.0%)` từ văn bản ngoài phạm vi thiếu `issue_date`. Đánh giá War Room (`WR01`–`WR04`): **4/4 (100%)** đúng thể thức NĐ 30, **0/4** dùng tên cơ quan giải thể, trung bình **26.31s/hồ sơ** |
| Báo cáo thực nghiệm | `evaluation/bao_cao_thuc_nghiem_dinh_luong.md` & bản đồng bộ trên frontend tại `frontend/public/benchmark/bao_cao_thuc_nghiem_dinh_luong.md` |

---

## 📦 Tóm tắt file đầu ra (tất cả đã có)

| File | Kích thước | Mô tả |
|---|---|---|
| `data/raw/filtered_documents.csv` | 25.9 MB | 800 văn bản đã lọc |
| `data/processed/cleaned_documents.csv` | 24.8 MB | 799 văn bản đã làm sạch |
| `data/processed/segmented_chunks.csv` | 45.6 MB | 42,592 chunks Điều/Khoản |
| `data/processed/relationships_clean.csv` | 2.2 MB | 43,478 quan hệ chuẩn hóa |
| `data/processed/chunk_embeddings.npy` | 124.7 MB | 42,592 × 768 float32 vectors |
| `data/processed/chunk_metadata.parquet` | 9.4 MB | Metadata của 42,592 chunks |
| `data/index/faiss.index` | 124.7 MB | FAISS index sẵn sàng truy xuất |
| `data/graph/legal_graph.gpickle` | 3.5 MB | NetworkX DiGraph (36,726 nodes) |
| `data/graph/legal_graph.db` | 4.6 MB | SQLite (800 docs, 43,478 rels) |

**Tổng dung lượng data đầu ra (processed + index + graph): ~339 MB**

---

## 🔄 Pipeline hoàn chỉnh (end-to-end đã chạy được)

```
[Câu hỏi]
    ↓ ViTokenizer
[FAISS Search] → top-7 chunks (42,592 vectors, dim=768)
    ↓
[EffectChecker] → lọc nhiễu issue_date + kiểm tra hiệu lực từng chunk (graph + RAM O(1))
    ↓ stable rerank: OK > WARNING > UNKNOWN > DANGER
[Build Context] → ghép top-5, kèm cảnh báo ⚠️/🔴
    ↓
[Gemini 2.5-flash] → sinh câu trả lời + trích dẫn + cảnh báo hiệu lực (thinking_budget=1024)
    ↓
[Output] → Answer + Bảng tóm tắt hiệu lực
```
