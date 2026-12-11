"use client";

import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const BR_RE = /(?:<br\s*\/?>|&lt;br\s*\/?&gt;)/gi;

export function cleanLlmMarkdown(text: string): string {
  if (!text) return "";
  return text
    .split("\n")
    .map((line) => {
      const s = line.trim();
      if (s.startsWith("|") && s.endsWith("|") && s.split("|").length >= 3) {
        return line.replace(BR_RE, " • ");
      }
      return line.replace(BR_RE, "\n");
    })
    .join("\n")
    .replace(/<\/?(?:b|strong)>/gi, "**")
    .replace(/<\/?(?:i|em)>/gi, "*")
    .replace(/<\/?u>/gi, "");
}

export function MarkdownContent({ content }: { content: string }) {
  return (
    <div className="md-prose">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>
        {cleanLlmMarkdown(content)}
      </ReactMarkdown>
    </div>
  );
}
