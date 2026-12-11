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

export function A4DocumentSheet({ markdown }: { markdown: string }) {
  const cleaned = (markdown || "")
    .trim()
    .replace(/^```[a-zA-Z]*\s*\n/, "")
    .replace(/\n```\s*$/, "");

  const rawLines = cleaned.split("\n");
  const blocks: React.ReactNode[] = [];
  let idx = 0;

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
      continue;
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
        return;
      }
      if (subStrip.startsWith("### ")) {
        blocks.push(
          <div key={k} className="mt-3 mb-1.5 text-center text-lg font-bold">
            {renderInlineA4(subStrip.slice(4))}
          </div>,
        );
        return;
      }
      if (subStrip.startsWith("## ")) {
        blocks.push(
          <div key={k} className="mt-3.5 mb-2 text-center text-xl font-bold">
            {renderInlineA4(subStrip.slice(3))}
          </div>,
        );
        return;
      }
      if (subStrip.startsWith("# ")) {
        blocks.push(
          <div key={k} className="mt-4 mb-2 text-center text-[1.28rem] font-extrabold">
            {renderInlineA4(subStrip.slice(2))}
          </div>,
        );
        return;
      }

      const plainUp = subStrip.replace(/[*_#</buistrongem>]/gi, "").trim().toUpperCase();
      if (
        plainUp.includes("CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM") ||
        plainUp.includes("ĐỘC LẬP - TỰ DO - HẠNH PHÚC")
      ) {
        blocks.push(
          <div key={k} className="text-center font-bold leading-snug">
            {renderInlineA4(sub)}
          </div>,
        );
      } else if (OFFICIAL_TITLES.some((t) => plainUp.startsWith(t))) {
        blocks.push(
          <div key={k} className="mt-3.5 mb-1.5 text-center text-lg font-extrabold">
            {renderInlineA4(sub)}
          </div>,
        );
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
      } else {
        blocks.push(
          <div key={k} className="mb-1.5 leading-relaxed">
            {renderInlineA4(sub)}
          </div>,
        );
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
