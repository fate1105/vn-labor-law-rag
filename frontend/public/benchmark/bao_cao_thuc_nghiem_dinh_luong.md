# BÁO CÁO KẾT QUẢ THỬ NGHIỆM ĐỊNH LƯỢNG (QUANTITATIVE BENCHMARK)
## ĐỀ TÀI: HỆ THỐNG HỎI ĐÁP PHÁP LUẬT LAO ĐỘNG VIỆT NAM (EFFECT-AWARE RAG)

> [!NOTE]
> Báo cáo này tổng hợp dữ liệu thực nghiệm phục vụ trực tiếp cho phần **Thực nghiệm và Đánh giá (Evaluation Chapter)** trong Quyển Đồ án tốt nghiệp và slide thuyết trình bảo vệ trước Hội đồng.

---

### 1. Thiết kế Bộ dữ liệu Kiểm thử Chuẩn (Golden Testset)

Bộ dữ liệu kiểm thử được xây dựng tại `evaluation/golden_testset.json` gồm **25 câu hỏi tình huống thực tế**, được phân bổ thành 3 nhóm kịch bản thử nghiệm:

1. **Nhóm 1: Bẫy văn bản hết hiệu lực (`repealed_trap` - 10 câu):**
   * Các câu hỏi tập trung vào những điều khoản đã bị thay thế, sửa đổi hoặc bãi bỏ (ví dụ: rút BHXH 1 lần theo Điều 70 Luật BHXH 2024 vs Luật BHXH 2014/2006, tuổi nghỉ hưu nam 60 nữ 55 của BLLĐ 2012, hợp đồng lao động mùa vụ, mức lương tối thiểu vùng cũ...).
   * *Mục tiêu:* Đo lường mức độ "dính bẫy" của hệ thống tìm kiếm vector thuần túy khi gặp văn bản có độ tương đồng ngữ nghĩa cao nhưng không còn giá trị pháp lý.
2. **Nhóm 2: Quy định pháp luật hiện hành (`active_current` - 10 câu):**
   * Các câu hỏi về quyền lợi cơ bản theo Bộ luật Lao động 2019 và Luật BHXH 2024 (số 41/2024/QH15) còn hiệu lực (thời giờ làm việc, phép năm, thâm niên 5 năm, làm thêm giờ ban đêm, chế độ thai sản nam/nữ, xử lý kỷ luật lao động...).
   * *Mục tiêu:* Đánh giá xem việc can thiệp kiểm tra hiệu lực và tái xếp hạng có bảo toàn độ chính xác và đưa văn bản hiện hành lên vị trí ưu tiên hay không.
3. **Nhóm 3: Dẫn chiếu và Hướng dẫn chi tiết (`guidance_cross_ref` - 5 câu):**
   * Các câu hỏi đòi hỏi thông tin từ văn bản dưới luật (Nghị định 145/2020/NĐ-CP quy định chi tiết thi hành Bộ luật Lao động về điều kiện lao động, quy trình kỷ luật, nội quy lao động...).
   * *Mục tiêu:* Kiểm tra khả năng truy xuất đúng văn bản quy định chi tiết có mối quan hệ pháp lý với luật khung.

---

### 2. Các Chỉ số Đánh giá Khoa học (Evaluation Metrics)

* **$\text{Hit@K}$ ($K=3, 5$):** Tỷ lệ câu hỏi mà ít nhất 1 văn bản chuẩn (ground-truth target) xuất hiện trong top $K$ kết quả trả về.
  $$\text{Hit@K} = \frac{1}{|Q|} \sum_{q=1}^{|Q|} \mathbb{I}(\text{rank}(q) \le K)$$
* **$\text{MRR}$ (Mean Reciprocal Rank):** Điểm xếp hạng nghịch đảo trung bình của văn bản chuẩn đầu tiên được tìm thấy:
  $$\text{MRR} = \frac{1}{|Q|} \sum_{q=1}^{|Q|} \frac{1}{\text{rank}_q}$$
* **$\text{Outdated Chunks in Top-5}$:** Tổng số lượng đoạn trích hết hiệu lực hoặc bị thay thế lọt vào top 5 ngữ cảnh cấp cho mô hình (càng thấp càng an toàn).
* **$\text{Danger / Warning Flagged}$:** Số lượng đoạn trích bị phát hiện và gắn cờ cảnh báo rủi ro pháp lý bởi EffectChecker.

---

### 3. Bảng Kết quả Thực nghiệm Định lượng

Dưới đây là bảng số liệu thu được từ script benchmark tự động trên toàn bộ 25 câu hỏi (cập nhật đáp án chuẩn theo Luật BHXH 41/2024/QH15, backfill `issue_date` cho 35,735 văn bản ngoài phạm vi, sửa chiều 4 nhãn bị động `vbpl.vn` và hiệu chỉnh `175027`):

| Nhóm câu hỏi | Số câu | Base Hit@1 | Eff Hit@1 | Base Hit@3 | Eff Hit@3 | Base MRR | Eff MRR | $\Delta$ MRR | Base Outdated | Eff DANGER | Eff WARNING |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Bẫy hiệu lực (`repealed_trap`)** | 10 | 60.0% | **70.0%** | 80.0% | 80.0% | 0.692 | **0.753** | $+0.062$ | 26 | **16** | 23 |
| **Luật hiện hành (`active_current`)** | 10 | 30.0% | **100.0%** | 100.0% | 100.0% | 0.600 | **1.000** | **$+0.400$** | 30 | **21** | 29 |
| **Dẫn chiếu (`guidance_cross_ref`)** | 5 | 40.0% | **80.0%** | 100.0% | 80.0% | 0.667 | **0.840** | **$+0.173$** | 13 | **9** | 12 |
| **TỔNG THỂ (n = 25)** | **25** | **44.0%** | **84.0%** | **92.0%** | **88.0%** | **0.650** | **0.869** | **$+0.219$** | **69** | **46** | **64** |
| **TỔNG THỂ hợp lệ (n = 24, loại Q08)** | **24** | **45.8%** | **87.5%** | **95.8%** | **91.7%** | **0.677** | **0.906** | **$+0.228$** | **68** | **46** | **64** |

**Đánh giá chất lượng câu trả lời sinh ra (LLM Generation, `n = 25` và `n = 24`):**

| Nhóm câu hỏi | Số câu | Base FactCov | Eff FactCov | Base WarnRate | Eff WarnRate |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **Bẫy hiệu lực (`repealed_trap`)** | 10 | 77.2% | **84.7%** | 10.0% | **100.0%** |
| **Luật hiện hành (`active_current`)** | 10 | **82.5%** | 80.8% | 40.0% | **100.0%** |
| **Dẫn chiếu (`guidance_cross_ref`)** | 5 | 46.7% | **51.7%** | 20.0% | **80.0%** |
| **TỔNG THỂ (n = 25)** | **25** | **73.2%** | **76.5%** | **24.0% (6/25)** | **96.0% (24/25)** |
| **TỔNG THỂ hợp lệ (n = 24, loại Q08)** | **24** | **76.3%** | **77.6%** | **25.0%** | **95.8%** |

#### 3.1. Nghiên cứu cắt bỏ thành phần (Ablation Study, `n = 24` câu hợp lệ)

| Cấu hình thử nghiệm | Hit@1 | Hit@3 | Hit@5 | MRR | DANGER trong Top-5 | Ghi chú cơ chế |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| 1. Baseline (Top-5, không đồ thị) | 45.8% | 95.8% | 100.0% | 0.677 | 0 (trong 68 đoạn cũ) | Truy xuất ngữ nghĩa thuần túy |
| 2. Top-7 + Gắn nhãn (không Rerank) | 45.8% | 95.8% | 100.0% | 0.677 | 68 (có cảnh báo) | Thêm cảnh báo + 47 `WARNING`, chưa đổi thứ hạng |
| 3. Top-5 + Stable Rerank (không mở Top-7) | **87.5%** | **100.0%** | 100.0% | **0.924** | 68 (có cảnh báo) | Tái xếp hạng nội bộ Top-5 + 47 `WARNING` |
| 4. Top-7 + Stable Rerank (**Tắt bộ lọc nhiễu**) | 41.7% | 83.3% | 100.0% | 0.635 | 101 (có cảnh báo) | Gán oan văn bản mới bởi cạnh ngược `THAY_THE`/`BAI_BO` |
| 5. **Effect-Aware Full (Top-7 + Lọc nhiễu + Rerank)** | **87.5%** | 91.7% | 100.0% | **0.906** | **46 (có cảnh báo)** | Cân bằng tốt giữa kéo Top-1 (+41.7% vs Baseline) & giảm 32.4% `DANGER` (kèm 64 `WARNING`) |

#### 3.2. Kiểm định đồ thị & Bộ lọc nhiễu thời gian (`15/15` văn bản mới & hiệu năng)
* **Ma trận chuyển đổi trên 800 văn bản:** Từ `349` văn bản gốc `Còn hiệu lực` → `321 OK`, `20 WARNING`, `8 DANGER`; từ `52` văn bản `Hết hiệu lực một phần` → `45 WARNING`, `7 DANGER`; `390` `Hết hiệu lực toàn bộ` → `390 DANGER`; `3` `Không còn phù hợp` → `3 DANGER`; `1` `Chưa có hiệu lực` → `1 WARNING`; `5` `Chưa xác định` → `5 UNKNOWN`. Tổng cộng đồ thị phát hiện thêm **15 văn bản `DANGER`** (`393 → 408`).
* **Kiểm tra toàn bộ `15/15` văn bản `DANGER` mới:** **15/15 (100.0%)** đều xuất phát từ cạnh thuận thời gian (`source_issue_date >= target_issue_date`), gồm `12/15` bị bãi bỏ/thay thế toàn bộ và `3/15` thông tư sửa đổi thiếu nhãn `"1 phần"`. Sau khi backfill `issue_date` cho `35,735` văn bản ngoài phạm vi, không còn cạnh khuyết ngày nào leo thang sai sang `DANGER`.
* **Độ trễ kiểm tra hiệu lực (đo trên 100 văn bản):** SQLite cold lookup đạt **0.452 ms/doc**; bộ nhớ đệm RAM `O(1)` đạt **0.27 µs/doc**.

#### 3.3. Đánh giá Phòng tác chiến Đa tác nhân (War Room Evaluation, `war_room_eval.json`)

| Mã hồ sơ | Tổng thời gian | Phân rã 5 Agent (A1..A5) | Văn bản đầu ra (NĐ 30/2020/NĐ-CP) | Tên cơ quan cũ (trước 2025) |
| :--- | :---: | :--- | :--- | :---: |
| `WR01_ThaiSan` | **26.51s** | 3.36s / 4.64s / 5.71s / 4.62s / 6.18s | Công văn hướng dẫn (`.../CV-UBND`) | Không (`False`) |
| `WR02_TangCa` | **26.45s** | 3.44s / 4.66s / 6.48s / 3.88s / 5.99s | Công văn phúc đáp (`.../CV-UBND`) | Không (`False`) |
| `WR03_GiuBang` | **27.17s** | 3.14s / 4.99s / 6.84s / 5.38s / 4.83s | Công văn hướng dẫn (`.../CV-VHXH`) | Không (`False`) |
| `WR04_CachLy` | **25.10s** | 3.38s / 4.43s / 4.89s / 3.42s / 6.99s | Giấy mời làm việc (`.../GM-VHXH`) | Không (`False`) |
| **Trung bình / Tổng hợp** | **26.31s/hồ sơ** | **4/4 (100%)** hoàn tất 5 Agent & MCDA | Đạt chuẩn thể thức NĐ 30/2020/NĐ-CP | **0/4 (tuân thủ sau 2025)** |

---

### 4. Phân tích Chi tiết Kết quả Thực nghiệm

#### 4.1. Năng lực Tái xếp hạng (Ranking Improvement — MRR tăng từ 0.650 lên 0.869)
* Ở hệ thống Baseline RAG, khi người dùng hỏi các câu hỏi hiện hành (ví dụ: *Q12 về số ngày phép năm*, *Q13 về thâm niên tăng phép*, *Q15 về lương làm việc ban đêm*, *Q18 về kỷ luật lao động*), tìm kiếm FAISS thuần túy bị nhiễu bởi các điều khoản của Bộ luật Lao động 2012 cũ có độ tương đồng từ ngữ cao, đẩy văn bản hiện hành (BLLĐ 2019) xuống vị trí rank 2 hoặc rank 3 (khiến MRR nhóm này chỉ đạt **0.600**, Hit@1 đạt **30.0%**).
* Khi qua mô-đun **Effect-Aware RAG**, cơ chế xếp hạng ưu tiên (`OK` > `WARNING` > `UNKNOWN` > `DANGER`) đã đẩy các đoạn của BLLĐ 2012 xuống cuối khi có đoạn thay thế và nâng văn bản hiện hành lên vị trí Top 1 ở **10/10 câu hỏi**. Do đó, chỉ số **MRR của nhóm Luật hiện hành tăng từ 0.600 lên 1.000 (+0.400)** và Hit@1 đạt **100.0%**.
* Nhóm *Bẫy hiệu lực* cải thiện từ MRR **0.692 → 0.753 (+0.062)** (Hit@1 từ **60.0% → 70.0%**), tuy nhiên Hit@3 tổng thể giảm nhẹ từ **92.0% → 88.0%** do quy tắc xếp hạng cứng `OK > WARNING` đẩy Thông tư 15/2003/TT-BLĐTBXH (gắn nhãn OK trên dữ liệu gốc) lên trước BLLĐ 2019 (nhãn WARNING) ở Q07 và Q22.

![Biểu đồ MRR](figures/fig3_mrr_by_category.png)

#### 4.2. "Lá chắn an toàn pháp lý" (Legal Safety Shield)
* **Baseline RAG gặp rủi ro nghiêm trọng:** Trong 25 câu hỏi (125 đoạn Top-5), có **69 đoạn văn bản hết hiệu lực theo metadata CSDL** (tương đương 55.2%, và **73 đoạn** nếu tính thêm 4 đoạn của Thông tư 15/2003/TT-BLĐTBXH chưa cập nhật nhãn) được đưa thẳng vào context của LLM mà không có bất kỳ nhãn nhận diện nào.
* **Effect-Aware RAG gắn nhãn cảnh báo tường minh & kiểm định thủ công 125 đoạn:** Hệ thống giảm số đoạn `DANGER` trong Top-5 từ **69 xuống 46 (-33.3%)** nhờ đẩy xuống hạng #6–#7 khi có đoạn an toàn thay thế, đồng thời gắn nhãn tường minh cho toàn bộ **46 đoạn mức `DANGER`** cùng **64 đoạn mức `WARNING`**. Kết quả kiểm định thủ công toàn bộ 125 đoạn Top-5 đạt độ chính xác cấp văn bản **117/125 (93.6%)**, trong đó **46/46 `DANGER`** đúng thực tế (`0` báo động giả), riêng **8/125 (6.4%)** đoạn sót cảnh báo đều thuộc Thông tư 15/2003/TT-BLĐTBXH (`19840`) ở Q07 và Q22.

![Biểu đồ Rủi ro Pháp lý](figures/fig2_safety_risk_comparison.png)

#### 4.3. Tổng quan Năng lực Truy xuất (Retrieval Performance)
* Trên 25 câu hỏi, Hit@1 tăng từ **44.0%** lên **84.0%** (+40.0 điểm phần trăm), MRR tăng từ **0.650** lên **0.869** (+0.219), Hit@5 giữ ở mức **96.0%** (đạt **100.0%** trên 24 câu hỏi hợp lệ khi loại Q08).

![Biểu đồ Tổng quan Retrieval](figures/fig1_retrieval_metrics.png)

---

### 5. Kết luận Thực nghiệm cho Đồ án Tốt nghiệp

1. **Tính cấp thiết khoa học:** Vector similarity đơn thuần không phân biệt được văn bản còn hiệu lực hay đã hết hiệu lực khi chúng có cùng ngữ nghĩa chuyên môn.
2. **Hiệu quả và giới hạn của giải pháp đề xuất:** Việc tích hợp Đồ thị quan hệ pháp luật (Legal Knowledge Graph) kết hợp bộ quy tắc lọc nhiễu thời gian và tái xếp hạng ổn định (`EffectChecker`) giúp **tăng MRR tổng thể từ 0.650 lên 0.869** (**0.906** với $n=24$), **tăng Hit@1 từ 44.0% lên 84.0%**, **tăng tỷ lệ câu trả lời có cảnh báo hiệu lực lên 96.0% (24/25)** và giữ độ chính xác cấp văn bản trên 125 đoạn Top-5 ở mức **93.6%**, đồng thời chỉ ra cần nâng cấp sang hàm xếp hạng trọng số lai để khắc phục các trường hợp ngoại lệ do xếp hạng cứng `OK > WARNING` và bổ sung nhãn cho thông tư hết hiệu lực ngầm.
