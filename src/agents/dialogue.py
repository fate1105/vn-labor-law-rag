"""Pure-Python dialogue state helpers for the 5-agent War Room workflow."""

import copy
import re
from typing import Any, Dict


DEFAULT_CASE_DIALOGUE: Dict[str, Any] = {
    "handoff": [
        ["Em gửi căn cứ pháp lý nhé!", "Đã nhận, em lập phương án ngay 👀"],
        ["Đây là các phương án xử lý.", "Nhận rồi, để em soi kẽ hở 🔎"],
        ["Phản biện xong, nhờ soạn văn bản.", "OK, em soạn theo mẫu NĐ 30 ✍️"],
        ["Dự thảo xong, trình Trưởng ban.", "Đã nhận. Tôi sẽ chấm ma trận ⚖️"],
    ],
    "consult2": [
        [1, "Căn cứ này áp dụng được cho vụ việc chứ?"],
        [0, "Được, còn hiệu lực. Điều khoản cũ đã bị loại."],
        [1, "Tuyệt! Em lập 2 phương án theo căn cứ đó."],
    ],
    "debate3": [
        [2, "Phương án 1 chưa tính tới thời hiệu khiếu nại!"],
        [1, "Em đã nêu thời hạn xử lý ở bước 2 rồi mà."],
        [2, "Vẫn hở: thiếu chứng cứ xác nhận y tế!"],
        [1, "Ok, em bổ sung vào phương án."],
        [2, "Tốt. Ký nháy nhé ✍️"],
    ],
    "consult4": [
        [3, "Rủi ro nào bắt buộc nêu trong công văn?"],
        [2, "Thời hiệu và chứng cứ. Ghi rõ nhé."],
        [3, "Rõ. Em soạn theo mẫu NĐ 30."],
    ],
    "finale": [
        "Căn cứ pháp lý: đã loại điều luật hết hiệu lực ✔",
        "2 phương án xử lý đã sẵn sàng ✔",
        "Rủi ro tố tụng đã được bịt kẽ hở ✔",
        "Dự thảo công văn chuẩn NĐ 30 đã xong ✔",
        "Tôi phê duyệt! Chốt phương án tối ưu 🎖️",
    ],
}


def create_default_case_dialogue() -> Dict[str, Any]:
    """Return a fresh copy of the default War Room 2D scene dialogue script."""
    return copy.deepcopy(DEFAULT_CASE_DIALOGUE)


def _clean_solution_name(text: str, default_val: str) -> str:
    if not text:
        return default_val
    lower = text.lower()
    if "hòa giải" in lower or "thương lượng" in lower:
        if "cơ sở" in lower:
            return "Hòa giải cơ sở & Thương lượng"
        return "Hòa giải & Thương lượng"
    if "chế tài" in lower or "xử phạt" in lower or "thanh tra" in lower:
        return "Chế tài & Xử lý vi phạm"
    if "khởi kiện" in lower or "tòa án" in lower:
        return "Khởi kiện ra Tòa án"
    if "khiếu nại" in lower:
        return "Khiếu nại hành chính"

    t = re.sub(r"[\*\#\:\(\)]", " ", text).strip()
    t = re.sub(r"^(Phương án \d+|PA \d+)\s*", "", t, flags=re.IGNORECASE).strip()
    parts = re.split(r"[,;/\n–—]", t)
    first_part = parts[0].strip()
    if 4 <= len(first_part) <= 28:
        return first_part
    words = first_part.split()
    res = []
    for w in words:
        if sum(len(x) + 1 for x in res) + len(w) > 26:
            break
        res.append(w)
    return " ".join(res) if res else default_val


def _clean_risk_phrase(text: str) -> str:
    lower = text.lower()
    if "thời hiệu" in lower:
        if "180" in lower or "khiếu nại" in lower:
            return "Thời hiệu khiếu nại 180 ngày"
        return "Thời hiệu & Trình tự thủ tục"
    if "chứng cứ" in lower or "y tế" in lower or "thai" in lower:
        return "Chứng cứ thai kỳ & Hồ sơ y tế"
    if "khiếu kiện" in lower:
        return "Nguy cơ bị khiếu kiện ngược"
    if "kỷ luật" in lower or "sa thải" in lower:
        return "Trình tự họp xử lý kỷ luật"
    m = re.search(
        r"(?:thời hiệu[^\n,;]{3,24}|chứng cứ[^\n,;]{3,24}|khiếu kiện[^\n,;]{3,24})",
        text,
        re.IGNORECASE,
    )
    if m:
        return m.group(0).strip(" -*#:")
    return "Thời hiệu & Chứng cứ pháp lý"


def _clean_doc_title(text: str) -> str:
    upper = text.upper()
    if "GIẤY MỜI" in upper:
        return "Giấy mời làm việc (chuẩn NĐ 30)"
    if "BIÊN BẢN" in upper:
        return "Biên bản hòa giải (chuẩn NĐ 30)"
    if "KIẾN NGHỊ" in upper or "XỬ PHẠT" in upper:
        return "Công văn kiến nghị xử lý (NĐ 30)"
    if "CÔNG VĂN" in upper or "PHÚC ĐÁP" in upper:
        return "Công văn phúc đáp (chuẩn NĐ 30)"
    return "Dự thảo văn bản công vụ chuẩn NĐ 30"


def _clean_recommendation(text: str) -> str:
    lower = text.lower()
    if "phương án 1" in lower or "hòa giải" in lower or "thương lượng" in lower:
        return "Phương án 1 (Hòa giải thương lượng)"
    if "phương án 2" in lower or "chế tài" in lower or "thanh tra" in lower:
        return "Phương án 2 (Chế tài xử phạt)"
    return "Phương án tối ưu theo MCDA"


def extract_case_dialogue_updates(step: int, output: Any, case_dialogue: Dict[str, Any]) -> Dict[str, Any]:
    """Update War Room 2D dialogue script incrementally based on each agent's output."""
    content = getattr(output, "content", "") or ""
    metadata = getattr(output, "metadata", {}) or {}

    if step == 1:
        chunks = metadata.get("chunks", [])
        found_articles = []
        if isinstance(chunks, list):
            for c in chunks[:5]:
                dieu = c.get("dieu_so")
                doc_t = c.get("doc_title", "")
                if dieu:
                    if "Bộ luật Lao động" in doc_t or "BLLĐ" in doc_t:
                        label = f"Điều {dieu} BLLĐ"
                    elif "12/2022" in doc_t:
                        label = "NĐ 12/2022"
                    elif "145/2020" in doc_t:
                        label = "NĐ 145/2020"
                    elif "Bảo hiểm xã hội" in doc_t:
                        label = f"Điều {dieu} Luật BHXH"
                    else:
                        label = f"Điều {dieu}"
                    if label not in found_articles:
                        found_articles.append(label)
        if not found_articles:
            raw_matches = re.findall(r"(?:Điều\s+\d+|Nghị định\s+\d+/\d+|Bộ luật Lao động)", content)
            found_articles = list(dict.fromkeys(raw_matches))[:2]

        art_str = " & ".join(found_articles[:2]) if found_articles else "BLLĐ 2019"

        case_dialogue["handoff"][0] = [
            f"Gửi căn cứ {art_str} đã rà soát nhé!",
            f"Đã nhận căn cứ {art_str}, lập phương án ngay!",
        ]
        case_dialogue["consult2"] = [
            [1, f"Căn cứ {art_str} có đủ cơ sở xử lý vụ này chứ?"],
            [0, f"Rất vững, {art_str} đang còn hiệu lực và cấm sa thải!"],
            [1, "Tuyệt vời, bắt tay thiết kế 2 phương án xử lý ngay."],
        ]
        case_dialogue["finale"][0] = f"Căn cứ: {art_str} (100% còn hiệu lực) ✔"

    elif step == 2:
        m1 = re.search(r"Phương án 1\s*[\(\:]*\s*([^\n\:\*]{5,60})", content, re.IGNORECASE)
        m2 = re.search(r"Phương án 2\s*[\(\:]*\s*([^\n\:\*]{5,60})", content, re.IGNORECASE)
        pa1 = _clean_solution_name(m1.group(1) if m1 else "", "Hòa giải thương lượng")
        pa2 = _clean_solution_name(m2.group(1) if m2 else "", "Chế tài & Khởi kiện")

        case_dialogue["handoff"][1] = [
            f"Đã lập xong: {pa1} & {pa2}.",
            "Nhận rồi, để soi kẽ hở & rủi ro 🔎",
        ]
        case_dialogue["debate3"] = [
            [2, f"Phương án '{pa1}' có rủi ro về thời hiệu hoặc chứng cứ!"],
            [1, f"Bên tôi đã dự trù cả '{pa2}' nếu doanh nghiệp bất hợp tác."],
            [2, "Cần bổ sung chứng cứ y tế & cam kết bồi thường rõ ràng!"],
            [1, "Nhất trí, tôi siết chặt quy trình trong phương án."],
            [2, "Tốt, hồ sơ đã chặt chẽ. Ký nháy chuyển sang soạn thảo ✍️"],
        ]
        case_dialogue["finale"][1] = f"2 Phương án: {pa1} | {pa2} ✔"

    elif step == 3:
        risk = _clean_risk_phrase(content)

        case_dialogue["handoff"][2] = [
            f"Đã phản biện xong rủi ro: {risk}.",
            "OK, đưa vào dự thảo chuẩn NĐ 30 ✍️",
        ]
        case_dialogue["consult4"] = [
            [3, f"Rủi ro '{risk}' cần đưa vào công văn thế nào?"],
            [2, "Ghi rõ thời hạn giải quyết và yêu cầu cung cấp chứng cứ nhé."],
            [3, "Rõ, lập dự thảo văn bản chuẩn mẫu NĐ 30 ngay."],
        ]
        case_dialogue["finale"][2] = f"Đã bịt kín rủi ro: {risk} ✔"

    elif step == 4:
        doc_title = _clean_doc_title(content)

        case_dialogue["handoff"][3] = [
            f"Đã soạn xong {doc_title}, kính trình Trưởng ban.",
            "Đã nhận dự thảo! Tôi sẽ chấm ma trận MCDA ⚖️",
        ]
        case_dialogue["finale"][3] = f"Hoàn tất: {doc_title} ✔"

    elif step == 5:
        rec = _clean_recommendation(content)
        case_dialogue["finale"][4] = f"Quyết định: Phê duyệt {rec}! Trình ký 🎖️"

    return case_dialogue
