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

Dưới đây là bảng số liệu thu được từ script benchmark tự động trên toàn bộ 25 câu hỏi (đã cập nhật đáp án chuẩn theo Luật BHXH 41/2024/QH15):

| Nhóm câu hỏi | Số câu | Base Hit@1 | Eff Hit@1 | Base Hit@3 | Eff Hit@3 | Base MRR | Eff MRR | $\Delta$ MRR | Base Outdated | Eff DANGER | Eff WARNING |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Bẫy hiệu lực (`repealed_trap`)** | 10 | 60.0% | 60.0% | 80.0% | 80.0% | 0.692 | **0.703** | $+0.012$ | 27 | **20** | 21 |
| **Luật hiện hành (`active_current`)** | 10 | 30.0% | **90.0%** | 100.0% | 100.0% | 0.600 | **0.933** | **$+0.333$** | 33 | **25** | 25 |
| **Dẫn chiếu (`guidance_cross_ref`)** | 5 | 40.0% | **80.0%** | 100.0% | 80.0% | 0.667 | **0.840** | **$+0.173$** | 13 | **9** | 12 |
| **TỔNG THỂ (n = 25)** | **25** | **44.0%** | **76.0%** | **92.0%** | **88.0%** | **0.650** | **0.823** | **$+0.173$** | **73** | **54** | **58** |
| **TỔNG THỂ hợp lệ (n = 24, loại Q08)** | **24** | **45.8%** | **79.2%** | **95.8%** | **91.7%** | **0.677** | **0.857** | **$+0.180$** | **72** | **53** | **58** |

**Đánh giá chất lượng câu trả lời sinh ra (LLM Generation, n = 25):**
* **Độ phủ ý chính (Fact Coverage):** Tổng thể đạt **76.1%** ở Effect-Aware RAG so với **72.9%** ở Baseline RAG (riêng nhóm *Bẫy hiệu lực* tăng từ **68.2%** lên **83.5%**).
* **Tỷ lệ câu trả lời có cảnh báo hiệu lực (Warning Rate):** Effect-Aware RAG đạt **100.0% (25/25 câu)** so với **16.0% (4/25 câu)** của Baseline RAG.

---

### 4. Phân tích Chi tiết Kết quả Thực nghiệm

#### 4.1. Năng lực Tái xếp hạng (Ranking Improvement — MRR tăng từ 0.650 lên 0.823)
* Ở hệ thống Baseline RAG, khi người dùng hỏi các câu hỏi hiện hành (ví dụ: *Q12 về số ngày phép năm*, *Q13 về thâm niên tăng phép*, *Q15 về lương làm việc ban đêm*, *Q18 về kỷ luật lao động*), tìm kiếm FAISS thuần túy bị nhiễu bởi các điều khoản của Bộ luật Lao động 2012 cũ có độ tương đồng từ ngữ cao, đẩy văn bản hiện hành (BLLĐ 2019) xuống vị trí rank 2 hoặc rank 3 (khiến MRR nhóm này chỉ đạt **0.600**, Hit@1 đạt **30.0%**).
* Khi qua mô-đun **Effect-Aware RAG**, cơ chế xếp hạng ưu tiên (`OK` > `WARNING` > `UNKNOWN` > `DANGER`) đã đẩy các đoạn của BLLĐ 2012 xuống cuối khi có đoạn thay thế và nâng BLLĐ 2019 lên vị trí Top 1. Do đó, chỉ số **MRR của nhóm Luật hiện hành tăng từ 0.600 lên 0.933 (+0.333)** và Hit@1 tăng lên **90.0%**.
* Tuy nhiên, nhóm *Bẫy hiệu lực* mới chỉ cải thiện nhẹ (MRR 0.692 → 0.703) và Hit@3 tổng thể giảm nhẹ từ 92.0% xuống 88.0% do quy tắc xếp hạng cứng `OK > WARNING` đẩy Thông tư 15/2003/TT-BLĐTBXH (gắn nhãn OK trên dữ liệu gốc) lên trước BLLĐ 2019 (nhãn WARNING) ở Q07 và Q22.

![Biểu đồ MRR](figures/fig3_mrr_by_category.png)

#### 4.2. "Lá chắn an toàn pháp lý" (Legal Safety Shield)
* **Baseline RAG gặp rủi ro nghiêm trọng:** Trong 25 câu hỏi (125 đoạn Top-5), có tới **73 đoạn văn bản hết hiệu lực (58.4%)** được đưa thẳng vào context của LLM mà không có bất kỳ nhãn nhận diện nào.
* **Effect-Aware RAG gắn cảnh báo tường minh:** Hệ thống giảm số đoạn hết hiệu lực trong Top-5 từ **73 xuống 54 (-26.0%)** nhờ đẩy xuống hạng #6–#7 khi có đoạn an toàn thay thế, đồng thời gắn nhãn cảnh báo tường minh cho toàn bộ **54 đoạn mức DANGER** cùng **58 đoạn mức WARNING**, đưa số đoạn hết hiệu lực *không cảnh báo* từ **73 xuống còn 0**.

![Biểu đồ Rủi ro Pháp lý](figures/fig2_safety_risk_comparison.png)

#### 4.3. Tổng quan Năng lực Truy xuất (Retrieval Performance)
* Trên 25 câu hỏi, Hit@1 tăng từ **44.0%** lên **76.0%** (+32.0 điểm phần trăm), MRR tăng từ **0.650** lên **0.823** (+0.173), Hit@5 giữ ở mức **96.0%** (đạt **100.0%** trên 24 câu hỏi hợp lệ khi loại Q08).

![Biểu đồ Tổng quan Retrieval](figures/fig1_retrieval_metrics.png)

---

### 5. Kết luận Thực nghiệm cho Đồ án Tốt nghiệp

1. **Tính cấp thiết khoa học:** Vector similarity đơn thuần không phân biệt được văn bản còn hiệu lực hay đã hết hiệu lực khi chúng có cùng ngữ nghĩa chuyên môn.
2. **Hiệu quả và giới hạn của giải pháp đề xuất:** Việc tích hợp Đồ thị quan hệ pháp luật (Legal Knowledge Graph) kết hợp bộ quy tắc lọc nhiễu thời gian và tái xếp hạng ổn định (`EffectChecker`) giúp **tăng MRR tổng thể từ 0.650 lên 0.823** (0.857 với $n=24$), **tăng Hit@1 từ 44.0% lên 76.0%** và **đưa tỷ lệ câu trả lời có cảnh báo hiệu lực lên 100.0%**, đồng thời chỉ ra cần nâng cấp sang hàm xếp hạng trọng số lai để khắc phục các trường hợp ngoại lệ do xếp hạng cứng `OK > WARNING`.
