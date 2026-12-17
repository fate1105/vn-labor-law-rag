# Xây Dựng Hệ Thống Hỏi Đáp Pháp Luật Lao Động Việt Nam Sử Dụng RAG Kết Hợp Đồ Thị Quan Hệ Văn Bản Để Kiểm Tra Hiệu Lực
### Effect-Aware Knowledge Graph RAG & War Room Multi-Agent Extension

[![Next.js App](https://img.shields.io/badge/Frontend-Next.js%20Vercel-000000.svg)](https://vnlabor-law-rag.vercel.app)
[![FastAPI](https://img.shields.io/badge/API-FastAPI%201.1-009688.svg)](src/web/api.py)
[![Python 3.10+](https://img.shields.io/badge/python-3.10+-blue.svg)](https://www.python.org/downloads/)
[![FAISS](https://img.shields.io/badge/Index-FAISS%20768d-orange.svg)](https://github.com/facebookresearch/faiss)
[![License](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

Hệ thống tra cứu, tham mưu và hỗ trợ giải quyết tranh chấp pháp luật lao động Việt Nam theo Bộ luật Lao động 2019 và hệ thống văn bản hướng dẫn thi hành (đồng bộ từ vbpl.vn). Hệ thống giảm thiểu hiện tượng mô hình ngôn ngữ lớn (LLM) trích dẫn nhầm hoặc bỏ sót cảnh báo đối với các điều luật đã hết hiệu lực thông qua **Đồ thị tri thức nhận thức hiệu lực (Effect-Aware Knowledge Graph RAG)** kết hợp **Phòng tác chiến Đa tác nhân (War Room Multi-Agent System)** 5 bước.

- **Tác giả:** Trần Tấn Phúc
- **Giảng viên hướng dẫn:** ThS. Nguyễn Trung Kiệt
- **Giao diện Next.js (Vercel):** [https://vnlabor-law-rag.vercel.app](https://vnlabor-law-rag.vercel.app)
- **Giao diện Streamlit:** `streamlit run src/web/app.py` (Backend FastAPI Dockerized qua `Dockerfile`, 13 REST/SSE endpoints)

---

## 📌 Tính Năng Nổi Bật

### 1. 🛡️ Cơ Chế Effect-Aware RAG (Nhận Thức Vòng Đời Hiệu Lực)
- **Vấn đề của RAG truyền thống:** Khi người dùng hỏi về quy định lao động, tìm kiếm ngữ nghĩa thông thường (Cosine Similarity) thường ưu tiên các văn bản cũ có độ tương đồng từ vựng cao (như Nghị định 05/2015/NĐ-CP, Nghị định 44/2013/NĐ-CP) dù các văn bản này **đã hết hiệu lực toàn bộ**, dẫn đến việc LLM tư vấn sai luật.
- **Giải pháp Effect-Aware:** 
  - Tích hợp Đồ thị tri thức pháp lý gồm **36,726 đỉnh** và **42,569 cạnh quan hệ** (CSDL SQLite `legal_graph.db` lưu `36,535` văn bản gồm `800` lõi + `35,735` nút ngoại vi và `43,476` quan hệ), đã **backfill `issue_date` cho 35,730/35,926 nút ngoại vi** (còn `196` nút thiếu ngày), sửa chiều 4 nhãn bị động từ `vbpl.vn` và kết hợp bộ lọc nhiễu thời gian, qua đó nâng thêm **15 văn bản `DANGER`** (`393 → 408`, 15/15 thuận chiều thời gian, **12/15 = 80.0%** đúng nhãn hết hiệu lực toàn bộ).
  - Tự động thẩm định trạng thái qua 4 cấp độ: `OK` (Còn hiệu lực), `WARNING` (Sửa đổi/Cảnh báo), `DANGER` (Bị thay thế/Hết hiệu lực), `UNKNOWN`.
  - Thuật toán Stable Reranking tự động hạ bậc ưu tiên các đoạn trích dẫn mang nhãn `DANGER` xuống cuối, đẩy văn bản hiện hành lên đầu và gắn cảnh báo tường minh đến người dùng với độ trễ tra cứu cực nhỏ (**0.452 ms/doc** trên SQLite cold lookup và **0.27 µs/doc** trên bảng băm RAM `O(1)`).

### 2. 🏛️ Phòng Tác Chiến War Room Đa Tác Nhân (Multi-Agent System)
Mô hình hóa quy trình xử lý công vụ tại cơ quan quản lý lao động qua 5 Agent AI chuyên môn hóa, phối hợp tuần tự và trực quan hóa sinh động:
1. **Agent 1 — Rà soát Căn cứ Pháp lý:** Truy xuất cơ sở dữ liệu, ưu tiên văn bản hiện hành và gắn cờ cảnh báo điều luật lỗi thời.
2. **Agent 2 — Đề xuất Phương án Xử lý:** Lập 02 phương án giải quyết (Phương án 1: Hòa giải, thương lượng cơ sở; Phương án 2: Chế tài hành chính & Khởi kiện).
3. **Agent 3 — Phản biện Rủi ro & Bịt kẽ hở:** Đóng vai trò đối lập, soi chiếu rủi ro về thời hiệu khiếu nại (180 ngày), trình tự thủ tục và yêu cầu bổ sung chứng cứ.
4. **Agent 4 — Soạn thảo Văn bản Hành chính:** Tự động thiết kế biểu mẫu công vụ (Giấy mời làm việc, Biên bản hòa giải, Công văn kiến nghị) chuẩn thể thức **Nghị định 30/2020/NĐ-CP** trên khổ giấy A4.
5. **Agent 5 — Tổng hợp & Đánh giá Quyết định:** Áp dụng ma trận chấm điểm đa tiêu chí (MCDA), đưa ra khuyến nghị tối ưu trình Cán bộ phê duyệt.
- **Tuân thủ sau sáp nhập hành chính 2025 & Xuất `.docx`:** Quy tắc `_AGENCY_RULE` đảm bảo 4/4 hồ sơ thử nghiệm (`WR01`–`WR04`, trung bình **26.31 giây/hồ sơ**) không viện dẫn cơ quan đã giải thể (`Phòng/Sở LĐ-TB&XH`), đồng thời `docx_exporter.py` xuất trực tiếp file Word OOXML khổ A4 chuẩn Nghị định 30/2020/NĐ-CP.

### 3. 📊 Kết Quả Thực Nghiệm Định Lượng (Benchmark Suite)
Đánh giá so sánh trực diện giữa **Baseline RAG** và **Effect-Aware RAG** trên bộ dữ liệu kiểm thử chuẩn (Golden Testset 25 câu hỏi đã được GVHD CNTT đối chiếu đạt đồng thuận `19/25 = 76.0%` và hiệu chỉnh Q01, Q02, Q04, Q08, Q10, Q14, Q16, Q17, Q22):
- **Chỉ số MRR (Mean Reciprocal Rank) & Đóng góp thuật toán thuần:** Thuật toán thuần (trước khi đính chính tay 2 bản ghi nguồn của Luật BHXH 41/2024/QH15) đã nâng `Hit@1` từ **44.0% → 76.0%** và MRR từ **0.667 → 0.829 (+0.162)**. Sau đính chính 2 bản ghi nguồn của `175027`, MRR đạt **0.883 (+0.216)**; nhóm *Luật hiện hành* đạt **1.000** (tăng từ **0.617**) trên bộ kiểm thử này, nhóm *Bẫy hiệu lực* cải thiện từ **0.717 → 0.787**, và `Hit@3` giữ ở **92.0%**.
- **Độ chính xác Top-1 (`Hit@1`) & Độ phủ (`Hit@5`):** `Hit@1` đạt **84.0%** (so với **44.0%** của Baseline), `Hit@5` đạt **100.0%** trên toàn bộ 25 câu hỏi.
- **Lá chắn an toàn pháp lý & Đánh giá LLM (lặp 3 lần ở `temperature = 0.0`):** Baseline RAG đưa thẳng **68 đoạn trích dẫn hết hiệu lực theo metadata** (tổng **72 đoạn** thực tế khi tính thêm 4 đoạn TT 15/2003 chưa cập nhật nhãn) vào Top-5 ngữ cảnh mà không có cảnh báo; Effect-Aware RAG giảm xuống **44 đoạn `DANGER`** trong Top-5 (`-35.3%`) và gắn cảnh báo tường minh cho toàn bộ **44 cờ `DANGER`** cùng **66 cờ `WARNING`** (tác giả tự đối chiếu 125 đoạn Top-5 đạt độ chính xác cấp văn bản **117/125 = 93.6%**, `0` `DANGER` giả). Khi chạy LLM 3 lần ở `temp=0.0`, tỷ lệ câu trả lời có cảnh báo hiệu lực đạt ổn định **96.0% (24/25 ở cả 3/3 lượt)** so với **18.7% (16.0–20.0%)** của Baseline; độ phủ ý chính (**Fact Coverage**) trung bình đạt **74.4% (72.4–77.5%)** so với **70.7% (69.8–71.9%)** của Baseline.
- **Ablation Study (`n = 25`):** So sánh giữa thuật toán thuần trước đính chính tay (`Hit@1 = 76.0%, MRR = 0.829`) và bản đầy đủ sau đính chính 2 bản ghi nguồn `175027` (`Hit@1 = 84.0%, MRR = 0.883`) tách bạch rõ phần đóng góp của thuật toán và dữ liệu.

---

## 🗄️ Cơ Sở Dữ Liệu & Mô Hình

- **Dataset gốc:** [`th1nhng0/vietnamese-legal-documents`](https://huggingface.co/datasets/th1nhng0/vietnamese-legal-documents) trên Hugging Face (đồng bộ từ Cổng thông tin vbpl.vn - Bộ Tư pháp).
- **Phạm vi lọc hạt nhân:** **800 văn bản quy phạm pháp luật** thuộc 3 nhóm quan trọng nhất: Hợp đồng lao động, Tiền lương & Chế độ, Bảo hiểm xã hội. Dữ liệu cập nhật tính đến **hết năm 2024**.
- **Chỉ mục vector:** **42,592 chunks** văn bản pháp lý được phân đoạn theo cấu trúc Chương / Điều / Khoản.
- **Mô hình Embedding:** [`bkai-foundation-models/vietnamese-bi-encoder`](https://huggingface.co/bkai-foundation-models/vietnamese-bi-encoder) (768 chiều, tối ưu cho tiếng Việt).
- **Chỉ mục tìm kiếm:** FAISS (Facebook AI Similarity Search) chỉ số `IndexFlatIP` (Cosine Similarity chuẩn hóa L2).
- **Đồ thị quan hệ:** NetworkX DiGraph (`36,726` nút, `42,569` cạnh) + SQLite cache lưu trữ `800` văn bản phạm vi + `35,735` văn bản ngoài phạm vi đã backfill `issue_date` và `43,476` liên kết phả hệ văn bản.

---

## 📁 Cấu Trúc Dự Án

```text
vn-labor-law-rag/
├── data/
│   ├── raw/                 # Metadata và nội dung văn bản thô
│   ├── processed/           # 42,592 chunks, embeddings và bảng quan hệ sạch
│   ├── graph/               # Đồ thị tri thức pháp lý (legal_graph.db & gpickle)
│   └── index/               # FAISS vector index (faiss.index)
├── evaluation/              # Bộ dữ liệu kiểm thử chuẩn (25 câu hỏi) & Báo cáo benchmark
│   ├── figures/             # Biểu đồ thực nghiệm (fig1..fig3 .png)
│   ├── results/             # benchmark_summary.csv, benchmark_detailed.json, war_room_eval.json
│   ├── golden_testset.json
│   ├── run_benchmark.py
│   ├── plot_results.py
│   └── bao_cao_thuc_nghiem_dinh_luong.md
├── frontend/                # Web App Next.js 16.5.1 + React 19 + Tailwind CSS (Vercel)
│   └── public/benchmark/    # Bản đồng bộ báo cáo & biểu đồ cho frontend
├── src/
│   ├── 1_filter.py ... 10_effect_aware_rag.py   # Pipeline xử lý dữ liệu & RAG 10 bước
│   ├── agents/              # Mô-đun War Room Orchestrator & 5 Agent AI
│   │   ├── war_room.py
│   │   ├── dialogue.py      # Điều phối hội thoại & ngữ cảnh từng vòng Agent
│   │   └── prompts.py       # Prompts chuẩn NĐ 30 & quy tắc _AGENCY_RULE sau 2025
│   └── web/                 # Giao diện Streamlit & FastAPI Service (13 endpoints)
│       ├── app.py           # Streamlit Web App chính (Controller & Router)
│       ├── comparison_ui.py # Giao diện đối chứng song song 2 cột RAG
│       ├── war_room_ui.py   # Không gian phòng War Room 2D SVG & định dạng A4
│       ├── docx_exporter.py # Bộ xuất file Microsoft Word (.docx) OOXML chuẩn NĐ 30
│       ├── ui_styles.py     # Hệ thống CSS giao diện hiện đại
│       ├── benchmark_ui.py  # Dashboard hiển thị báo cáo thực nghiệm
│       ├── rag_service.py   # Service layer điều phối FAISS, Graph RAM cache & LLM
│       └── api.py           # Backend REST API & SSE (FastAPI v1.1.0)
├── Dockerfile               # Đóng gói FastAPI Backend (Python 3.11 + Git LFS fallback)
├── test_api.py              # Kiểm thử REST API
├── test_pipeline.py         # Kiểm thử pipeline truy xuất & EffectChecker
├── test_war_room.py         # Kiểm thử luồng 5-Agent War Room
├── tong_hop_tien_do.md      # Nhật ký tổng hợp tiến độ dự án 14 bước
├── LICENSE                  # Giấy phép mã nguồn mở MIT
├── requirements.txt         # Danh mục thư viện phụ thuộc
└── README.md
```

---

## 🚀 Hướng Dẫn Cài Đặt & Khởi Chạy

### 1. Yêu cầu môi trường
- Python 3.10 trở lên.
- RAM khuyến nghị: 8GB trở lên.

### 2. Cài đặt các thư viện phụ thuộc
```bash
git clone https://github.com/fate1105/vn-labor-law-rag.git
cd vn-labor-law-rag
pip install -r requirements.txt
```

### 3. Cấu hình khóa API (Google AI Studio)
Tạo file `.env` tại thư mục gốc của dự án:
```env
GEMINI_API_KEY="your-gemini-api-key"
```
*(Khóa API có thể đăng ký miễn phí tại [Google AI Studio](https://aistudio.google.com/apikey)).*

### 4. Khởi chạy Ứng dụng Web Chatbot (Streamlit)
```bash
streamlit run src/web/app.py
```
Sau khi khởi chạy, truy cập trình duyệt tại `http://localhost:8501`. Ứng dụng cung cấp 3 chế độ:
- **⚖️ So sánh song song (Side-by-Side — Mặc định):** Đối chứng trực tiếp kết quả và trạng thái hiệu lực giữa Baseline RAG và Effect-Aware RAG.
- **🏛️ War Room Đa tác nhân (Mở rộng ứng dụng):** Mô phỏng phòng tác chiến 5 Agent giải quyết vụ việc thực tế và xuất văn bản Word `.docx` chuẩn Nghị định 30/2020/NĐ-CP.
- **📊 Báo cáo Đánh giá Định lượng:** Xem đầy đủ biểu đồ KPI, bảng chỉ số MRR và danh sách 25 câu hỏi kiểm thử chuẩn.

### 5. Khởi chạy Backend REST API (FastAPI)
```bash
uvicorn src.web.api:app --reload --port 8000
```
Tài liệu Swagger UI tương tác trực tiếp tại: `http://localhost:8000/docs`.

### 6. Giao diện Web Next.js & Deploy lên Vercel
```bash
cd frontend
npm install
npm run dev
```
Truy cập `http://localhost:3000` (mặc định kết nối Backend tại `http://localhost:8000`).
- **Deploy lên Vercel:** Import repo trên Vercel, chọn **Root Directory** là `frontend`, **Framework Preset** là `Next.js`, đặt biến môi trường `NEXT_PUBLIC_API_URL` trỏ tới URL FastAPI Backend (qua [Dockerfile](Dockerfile) trên Railway/Render/VPS hoặc `cloudflared tunnel --url http://localhost:8000`).
