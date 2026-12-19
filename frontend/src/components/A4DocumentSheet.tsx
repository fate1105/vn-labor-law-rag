"use client";

import React, { Fragment } from "react";

const BR_RE = /(?:<br\s*\/?>|&lt;br\s*\/?&gt;)/gi;
const INLINE_RE =
  /(\*\*[^*]+?\*\*|(?<!\*)\*[^*\n]+?\*(?!\*)|<(?:b|strong)>.*?<\/(?:b|strong)>|<(?:i|em)>.*?<\/(?:i|em)>|<u>.*?<\/u>)/gi;

function renderInlineA4(raw: string): React.ReactNode {
  const parts = raw.split(BR_RE);
  return parts.map((part, pIdx) => {
    const cleanPart = part.replace(/&nbsp;/g, "\u00A0");
    const tokens: React.ReactNode[] = [];
    let lastIdx = 0;
    let match: RegExpExecArray | null;
    INLINE_RE.lastIndex = 0;

    while ((match = INLINE_RE.exec(cleanPart)) !== null) {
      if (match.index > lastIdx) {
        tokens.push(cleanPart.slice(lastIdx, match.index));
      }
      const tok = match[0];
      const low = tok.toLowerCase();
      if (tok.startsWith("**") && tok.endsWith("**")) {
        tokens.push(<strong key={`b-${pIdx}-${match.index}`}>{tok.slice(2, -2)}</strong>);
      } else if (tok.startsWith("*") && tok.endsWith("*")) {
        tokens.push(<em key={`i-${pIdx}-${match.index}`}>{tok.slice(1, -1)}</em>);
      } else if (low.startsWith("<b>") || low.startsWith("<strong>")) {
        const inner = tok.replace(/<\/?(?:b|strong)>/gi, "");
        tokens.push(<strong key={`sb-${pIdx}-${match.index}`}>{inner}</strong>);
      } else if (low.startsWith("<i>") || low.startsWith("<em>")) {
        const inner = tok.replace(/<\/?(?:i|em)>/gi, "");
        tokens.push(<em key={`si-${pIdx}-${match.index}`}>{inner}</em>);
      } else if (low.startsWith("<u>")) {
        const inner = tok.replace(/<\/?u>/gi, "");
        tokens.push(<u key={`u-${pIdx}-${match.index}`}>{inner}</u>);
      }
      lastIdx = match.index + tok.length;
    }

    if (lastIdx < cleanPart.length) {
      tokens.push(cleanPart.slice(lastIdx));
    }

    return (
      <Fragment key={`p-${pIdx}`}>
        {pIdx > 0 && <br />}
        {tokens}
      </Fragment>
    );
  });
}

function renderA4Table(tableLines: string[], keyPrefix: string): React.ReactNode {
  const rows: string[][] = [];
  let aligns: Array<"left" | "center" | "right"> = [];

  for (const tl of tableLines) {
    const cells = tl
      .trim()
      .replace(/^\|/, "")
      .replace(/\|$/, "")
      .split("|")
      .map((c) => c.trim());

    const isSep =
      cells.length > 0 &&
      cells.every((c) => c === "" || /^:?-{2,}:?$/.test(c.replace(/\s+/g, "")));

    if (isSep) {
      aligns = cells.map((c) => {
        if (c.startsWith(":") && c.endsWith(":")) return "center";
        if (c.endsWith(":")) return "right";
        return "left";
      });
      continue;
    }
    rows.push(cells);
  }

  if (rows.length === 0) return null;
  const numCols = Math.max(...rows.map((r) => r.length));

  if (numCols === 2) {
    return (
      <table key={keyPrefix} className="my-2 w-full border-collapse">
        <tbody>
          {rows.map((r, rIdx) => {
            const c0 = r[0] ?? "";
            const c1 = r[1] ?? "";
            const c0Up = c0.toUpperCase();
            const c1Up = c1.toUpperCase();
            const align0 = ["ỦY BAN", "CÔNG TY", "SỞ ", "PHÒNG "].some((k) =>
              c0Up.includes(k),
            )
              ? "center"
              : aligns[0] ?? "left";
            const align1 = [
              "CỘNG HÒA",
              "CHỦ TỊCH",
              "GIÁM ĐỐC",
              "KT.",
              "TM.",
              "NGƯỜI LẬP",
              "ĐẠI DIỆN",
            ].some((k) => c1Up.includes(k))
              ? "center"
              : aligns[1] ?? "center";

            return (
              <tr key={`${keyPrefix}-r-${rIdx}`}>
                <td
                  style={{ width: "46%", textAlign: align0 }}
                  className="px-2 py-1 align-top leading-relaxed"
                >
                  {renderInlineA4(c0)}
                </td>
                <td
                  style={{ width: "54%", textAlign: align1 }}
                  className="px-2 py-1 align-top leading-relaxed"
                >
                  {renderInlineA4(c1)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    );
  }

  return (
    <table key={keyPrefix} className="my-3 w-full border-collapse">
      <tbody>
        {rows.map((r, rIdx) => (
          <tr key={`${keyPrefix}-r-${rIdx}`}>
            {r.map((cell, cIdx) => {
              const al = aligns[cIdx] ?? "left";
              if (rIdx === 0) {
                return (
                  <th
                    key={`${keyPrefix}-c-${cIdx}`}
                    style={{ textAlign: al }}
                    className="border border-slate-600 bg-slate-50 px-2.5 py-1.5 font-bold"
                  >
                    {renderInlineA4(cell)}
                  </th>
                );
              }
              return (
                <td
                  key={`${keyPrefix}-c-${cIdx}`}
                  style={{ textAlign: al }}
                  className="border border-slate-600 px-2.5 py-1.5"
                >
                  {renderInlineA4(cell)}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const OFFICIAL_TITLES = [
  "GIẤY MỜI",
  "CÔNG VĂN",
  "BIÊN BẢN",
  "QUYẾT ĐỊNH",
  "THÔNG BÁO",
  "BÁO CÁO",
  "TỜ TRÌNH",
];

const HEADER_AGENCY_KEYS = [
  "ỦY BAN",
  "UBND",
  "CÔNG TY",
  "SỞ ",
  "PHÒNG ",
  "BỘ ",
  "CỤC ",
  "TÒA ÁN",
  "VIỆN ",
  "THANH TRA",
];

const SIGN_ROLE_KEYS = [
  "TM.",
  "KT.",
  "TL.",
  "TUQ.",
  "CHỦ TỊCH",
  "GIÁM ĐỐC",
  "PHÓ GIÁM ĐỐC",
  "PHÓ CHỦ TỊCH",
  "THỦ TRƯỞNG",
  "TRƯỞNG PHÒNG",
  "NGƯỜI LẬP",
  "ĐẠI DIỆN",
];

function plainUpper(raw: string): string {
  return (raw || "")
    .replace(/<\/?(?:b|strong|i|em|u)>|[*_#]/gi, "")
    .trim()
    .toUpperCase();
}

function isDateLine(pu: string): boolean {
  return pu.includes("NGÀY") && pu.includes("THÁNG") && pu.includes("NĂM");
}

function renderBorderlessTwoCol(
  leftNodes: React.ReactNode[],
  rightNodes: React.ReactNode[],
  key: string,
): React.ReactNode {
  return (
    <table key={key} className="my-1.5 mb-3.5 w-full border-collapse">
      <tbody>
        <tr>
          <td
            style={{ width: "46%" }}
            className="px-2 py-1 text-center align-top leading-snug"
          >
            {leftNodes}
          </td>
          <td
            style={{ width: "54%" }}
            className="px-2 py-1 text-center align-top leading-snug"
          >
            {rightNodes}
          </td>
        </tr>
      </tbody>
    </table>
  );
}

function tryParsePlainHeader(
  lines: string[],
  startIdx: number,
): { node: React.ReactNode; nextIdx: number } | null {
  if (startIdx > 2) return null;
  const scanEnd = Math.min(lines.length, startIdx + 12);
  const leftTop: React.ReactNode[] = [];
  const rightTop: React.ReactNode[] = [];
  const leftBot: React.ReactNode[] = [];
  const rightBot: React.ReactNode[] = [];
  let consumed = startIdx;
  let foundMotto = false;
  let foundAgency = false;

  for (let i = startIdx; i < scanEnd; i++) {
    const s = lines[i].trim();
    if (!s) {
      consumed = i + 1;
      continue;
    }
    if (s.startsWith("|")) break;
    const pu = plainUpper(s);
    if (
      OFFICIAL_TITLES.some((t) => pu.startsWith(t)) ||
      pu.startsWith("KÍNH GỬI") ||
      pu.startsWith("CĂN CỨ")
    ) {
      break;
    }
    if (pu.includes("CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM")) {
      rightTop.push(
        <div key={`rh-${i}`} className="font-bold">
          {renderInlineA4(s)}
        </div>,
      );
      foundMotto = true;
    } else if (
      pu.includes("ĐỘC LẬP - TỰ DO - HẠNH PHÚC") ||
      pu.includes("ĐỘC LẬP – TỰ DO – HẠNH PHÚC")
    ) {
      rightTop.push(
        <div key={`rm-${i}`} className="mb-1.5 font-bold underline underline-offset-4">
          {renderInlineA4(s)}
        </div>,
      );
      foundMotto = true;
    } else if (pu.startsWith("SỐ:")) {
      leftBot.push(
        <div key={`ls-${i}`} className="mt-1">
          {renderInlineA4(s)}
        </div>,
      );
    } else if (isDateLine(pu) && !pu.startsWith("XÉT ")) {
      rightBot.push(
        <div key={`rd-${i}`} className="mt-1 italic">
          {renderInlineA4(s)}
        </div>,
      );
    } else if (
      HEADER_AGENCY_KEYS.some((k) => pu.startsWith(k)) ||
      (foundMotto && !foundAgency && pu.length <= 70 && !pu.startsWith("VỀ VIỆC"))
    ) {
      leftTop.push(
        <div key={`la-${i}`} className="font-bold">
          {renderInlineA4(s)}
        </div>,
      );
      foundAgency = true;
    } else {
      break;
    }
    consumed = i + 1;
  }

  if (!foundMotto || (!foundAgency && leftBot.length === 0)) return null;
  return {
    node: renderBorderlessTwoCol(
      [...leftTop, ...leftBot],
      [...rightTop, ...rightBot],
      `nd30-hdr-${startIdx}`,
    ),
    nextIdx: consumed,
  };
}

function tryParsePlainFooter(
  lines: string[],
  startIdx: number,
): { node: React.ReactNode; nextIdx: number } | null {
  const nonEmpty = lines.slice(startIdx).map((l) => l.trim()).filter(Boolean);
  if (nonEmpty.length < 2 || nonEmpty.length > 22) return null;
  const hasNoiNhan = nonEmpty.some((x) => plainUpper(x).startsWith("NƠI NHẬN"));
  const hasSign = nonEmpty.some((x) =>
    SIGN_ROLE_KEYS.some((k) => plainUpper(x).includes(k)),
  );
  if (!hasNoiNhan || !hasSign) return null;
  if (nonEmpty.some((x) => x.startsWith("|"))) return null;

  const leftNodes: React.ReactNode[] = [];
  const rightNodes: React.ReactNode[] = [];
  let mode: "left" | "right" = "right";

  nonEmpty.forEach((s, i) => {
    const pu = plainUpper(s);
    if (pu.startsWith("NƠI NHẬN")) {
      mode = "left";
      leftNodes.push(
        <div key={`fn-${i}`} className="text-left font-bold italic">
          {renderInlineA4(s)}
        </div>,
      );
      return;
    }
    if (SIGN_ROLE_KEYS.some((k) => pu.startsWith(k))) {
      mode = "right";
      rightNodes.push(
        <div key={`fs-${i}`} className="font-bold">
          {renderInlineA4(s)}
        </div>,
      );
      return;
    }
    if (
      mode === "left" &&
      (s.startsWith("-") ||
        s.startsWith("*") ||
        s.startsWith("•") ||
        s.startsWith("–") ||
        pu.includes("LƯU:") ||
        pu.includes("NHƯ TRÊN"))
    ) {
      const item = s.replace(/^[-*•–]\s*/, "").trim();
      leftNodes.push(
        <div key={`fl-${i}`} className="text-left text-[0.9em]">
          – {renderInlineA4(item)}
        </div>,
      );
    } else {
      mode = "right";
      const isNote =
        pu.includes("KÝ TÊN") ||
        pu.includes("ĐÓNG DẤU") ||
        pu.includes("KÝ, GHI RÕ");
      const cls = isNote
        ? "mt-0.5 italic"
        : rightNodes.length >= 2
          ? "mt-9 font-bold"
          : "";
      rightNodes.push(
        <div key={`fr-${i}`} className={cls}>
          {renderInlineA4(s)}
        </div>,
      );
    }
  });

  if (leftNodes.length === 0 || rightNodes.length === 0) return null;
  return {
    node: renderBorderlessTwoCol(leftNodes, rightNodes, `nd30-ftr-${startIdx}`),
    nextIdx: lines.length,
  };
}

export function A4DocumentSheet({ markdown }: { markdown: string }) {
  const cleaned = (markdown || "")
    .trim()
    .replace(/^```[a-zA-Z]*\s*\n/, "")
    .replace(/\n```\s*$/, "");

  const rawLines = cleaned.split("\n");
  const blocks: React.ReactNode[] = [];
  let idx = 0;
  let headerDone = false;
  let prevWasTitle = false;

  while (idx < rawLines.length) {
    const line = rawLines[idx];
    const stripped = line.trim();

    if (stripped.startsWith("|") && stripped.endsWith("|") && stripped.split("|").length >= 3) {
      const tblBlock: string[] = [];
      while (idx < rawLines.length) {
        const cur = rawLines[idx].trim();
        if (cur.startsWith("|") && cur.endsWith("|") && cur.split("|").length >= 3) {
          tblBlock.push(cur);
          idx += 1;
        } else {
          break;
        }
      }
      blocks.push(renderA4Table(tblBlock, `tbl-${idx}`));
      headerDone = true;
      prevWasTitle = false;
      continue;
    }

    if (!headerDone && stripped) {
      const hdr = tryParsePlainHeader(rawLines, idx);
      if (hdr) {
        blocks.push(hdr.node);
        idx = hdr.nextIdx;
        headerDone = true;
        prevWasTitle = false;
        continue;
      }
    }

    if (headerDone && stripped) {
      const puCur = plainUpper(stripped);
      if (
        puCur.startsWith("NƠI NHẬN") ||
        SIGN_ROLE_KEYS.some((k) => puCur.startsWith(k))
      ) {
        const ftr = tryParsePlainFooter(rawLines, idx);
        if (ftr) {
          blocks.push(ftr.node);
          idx = ftr.nextIdx;
          prevWasTitle = false;
          continue;
        }
      }
    }

    const lineKey = idx;
    idx += 1;
    const subLines = BR_RE.test(line) ? line.split(BR_RE) : [line];

    subLines.forEach((sub, sIdx) => {
      const subStrip = sub.trim();
      const k = `${lineKey}-${sIdx}`;
      if (!subStrip) {
        blocks.push(<div key={k} className="min-h-2.5" />);
        return;
      }
      if (subStrip === "---" || subStrip === "***" || subStrip === "___") {
        blocks.push(<hr key={k} className="my-3.5 border-t border-slate-300" />);
        prevWasTitle = false;
        return;
      }
      if (subStrip.startsWith("### ")) {
        blocks.push(
          <div key={k} className="mt-3 mb-1.5 text-center text-lg font-bold">
            {renderInlineA4(subStrip.slice(4))}
          </div>,
        );
        prevWasTitle = true;
        return;
      }
      if (subStrip.startsWith("## ")) {
        blocks.push(
          <div key={k} className="mt-3.5 mb-2 text-center text-xl font-bold">
            {renderInlineA4(subStrip.slice(3))}
          </div>,
        );
        prevWasTitle = true;
        return;
      }
      if (subStrip.startsWith("# ")) {
        blocks.push(
          <div key={k} className="mt-4 mb-2 text-center text-[1.28rem] font-extrabold">
            {renderInlineA4(subStrip.slice(2))}
          </div>,
        );
        prevWasTitle = true;
        return;
      }

      const pu = plainUpper(subStrip);
      if (pu.includes("CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM")) {
        blocks.push(
          <div key={k} className="text-center font-bold leading-snug">
            {renderInlineA4(sub)}
          </div>,
        );
        prevWasTitle = false;
      } else if (
        pu.includes("ĐỘC LẬP - TỰ DO - HẠNH PHÚC") ||
        pu.includes("ĐỘC LẬP – TỰ DO – HẠNH PHÚC")
      ) {
        blocks.push(
          <div key={k} className="text-center font-bold leading-snug underline underline-offset-4">
            {renderInlineA4(sub)}
          </div>,
        );
        prevWasTitle = false;
      } else if (OFFICIAL_TITLES.some((t) => pu.startsWith(t))) {
        blocks.push(
          <div key={k} className="mt-3.5 mb-1 text-center text-lg font-extrabold">
            {renderInlineA4(sub)}
          </div>,
        );
        prevWasTitle = true;
      } else if (prevWasTitle && (pu.startsWith("VỀ VIỆC") || pu.startsWith("V/V"))) {
        blocks.push(
          <div key={k} className="mb-3 text-center font-bold">
            {renderInlineA4(sub)}
          </div>,
        );
        prevWasTitle = false;
      } else if (
        subStrip.startsWith("- ") ||
        subStrip.startsWith("* ") ||
        subStrip.startsWith("• ")
      ) {
        blocks.push(
          <div key={k} className="mb-1.5 ms-5 leading-relaxed">
            – {renderInlineA4(subStrip.slice(2))}
          </div>,
        );
        prevWasTitle = false;
      } else {
        blocks.push(
          <div key={k} className="mb-1.5 leading-relaxed">
            {renderInlineA4(sub)}
          </div>,
        );
        prevWasTitle = false;
      }
    });
  }

  return (
    <div className="a4-document-container">
      <div className="mb-3.5 text-center">
        <span className="inline-flex min-h-7 items-center gap-1.5 rounded-full bg-[#0b1f44] px-4 py-1 text-xs font-bold tracking-wide text-white shadow-xs">
          📜 DỰ THẢO VĂN BẢN CÔNG VỤ • CHUẨN THỂ THỨC NGHỊ ĐỊNH 30/2020/NĐ-CP
        </span>
      </div>
      <div className="a4-paper-sheet" lang="vi">
        {blocks}
      </div>
    </div>
  );
}
