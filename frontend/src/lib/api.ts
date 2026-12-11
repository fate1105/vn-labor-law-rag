import type {
  BenchmarkCaseRow,
  CompareResult,
  DocDetail,
  DocSearchItem,
  HealthStatus,
  ModelParams,
  WarRoomResult,
  WarRoomStreamEvent,
} from "@/types/rag";

export const DEFAULT_API_URL =
  (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(/\/+$/, "");

export function normalizeBaseUrl(rawUrl: string): string {
  return (rawUrl || DEFAULT_API_URL).trim().replace(/\/+$/, "");
}

async function parseErrorDetail(res: Response): Promise<string> {
  try {
    const data = await res.json();
    if (typeof data?.detail === "string") return data.detail;
    return JSON.stringify(data);
  } catch {
    return `HTTP ${res.status} ${res.statusText}`;
  }
}

export async function checkBackendHealth(
  baseUrl: string,
  signal?: AbortSignal,
): Promise<{ online: boolean; warmingUp?: boolean; health?: HealthStatus; error?: string }> {
  const url = normalizeBaseUrl(baseUrl);
  try {
    const pingRes = await fetch(`${url}/ping`, { signal });
    if (!pingRes.ok) {
      return { online: false, error: `HTTP ${pingRes.status}` };
    }
  } catch (err) {
    return {
      online: false,
      error: err instanceof Error ? err.message : "Không thể kết nối máy chủ",
    };
  }

  try {
    const healthRes = await fetch(`${url}/health`, { signal });
    if (!healthRes.ok) {
      return { online: true, warmingUp: true };
    }
    const health = (await healthRes.json()) as HealthStatus;
    return { online: true, warmingUp: false, health };
  } catch {
    return { online: true, warmingUp: true };
  }
}

export async function compareRag(
  baseUrl: string,
  query: string,
  params: ModelParams,
  signal?: AbortSignal,
): Promise<CompareResult> {
  const res = await fetch(`${normalizeBaseUrl(baseUrl)}/api/compare`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      query,
      top_k_retrieve: params.topKRetrieve,
      top_k_llm: params.topKLlm,
      model_name: params.modelName,
      temperature: params.temperature,
    }),
    signal,
  });

  if (!res.ok) {
    throw new Error(await parseErrorDetail(res));
  }
  return (await res.json()) as CompareResult;
}

export async function searchDocuments(
  baseUrl: string,
  keyword: string,
  limit = 5,
): Promise<DocSearchItem[]> {
  const params = new URLSearchParams({ q: keyword, limit: String(limit) });
  const res = await fetch(`${normalizeBaseUrl(baseUrl)}/api/documents/search?${params}`);
  if (!res.ok) {
    throw new Error(await parseErrorDetail(res));
  }
  return (await res.json()) as DocSearchItem[];
}

export async function getDocumentDetail(baseUrl: string, docId: string): Promise<DocDetail> {
  const res = await fetch(
    `${normalizeBaseUrl(baseUrl)}/api/documents/${encodeURIComponent(docId)}`,
  );
  if (!res.ok) {
    throw new Error(await parseErrorDetail(res));
  }
  return (await res.json()) as DocDetail;
}

export async function streamWarRoom(
  baseUrl: string,
  caseDescription: string,
  modelName: string,
  onEvent: (evt: WarRoomStreamEvent) => void,
  signal?: AbortSignal,
): Promise<WarRoomResult | null> {
  const url = normalizeBaseUrl(baseUrl);
  const res = await fetch(`${url}/api/war-room/stream`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ case_description: caseDescription, model_name: modelName }),
    signal,
  });

  if (!res.ok) {
    throw new Error(await parseErrorDetail(res));
  }

  if (!res.body) {
    // Fallback synchronous call if browser/proxy lacks readable body stream
    const syncRes = await fetch(`${url}/api/war-room`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ case_description: caseDescription, model_name: modelName }),
      signal,
    });
    if (!syncRes.ok) throw new Error(await parseErrorDetail(syncRes));
    const data = (await syncRes.json()) as WarRoomResult;
    if (data.case_dialogue) {
      onEvent({ type: "finished", result: data, case_dialogue: data.case_dialogue });
    }
    return data;
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder("utf-8");
  let buffer = "";
  let finalResult: WarRoomResult | null = null;

  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const rawLine of lines) {
      const line = rawLine.trim();
      if (!line.startsWith("data:")) continue;
      const jsonStr = line.slice(5).trim();
      if (!jsonStr) continue;
      try {
        const evt = JSON.parse(jsonStr) as WarRoomStreamEvent;
        onEvent(evt);
        if (evt.type === "finished") {
          finalResult = evt.result;
        } else if (evt.type === "error") {
          throw new Error(evt.detail);
        }
      } catch (parseErr) {
        if (parseErr instanceof Error && !jsonStr.startsWith("{")) {
          continue;
        }
        throw parseErr;
      }
    }
  }

  return finalResult;
}

export async function downloadWarRoomDocx(
  baseUrl: string,
  draftContent: string,
  filename = "du_thao_van_ban_nd30.docx",
): Promise<void> {
  const res = await fetch(`${normalizeBaseUrl(baseUrl)}/api/war-room/docx`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ draft_content: draftContent, filename }),
  });

  if (!res.ok) {
    throw new Error(await parseErrorDetail(res));
  }

  const blob = await res.blob();
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);
}

function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      fields.push(current);
      current = "";
    } else {
      current += ch;
    }
  }
  fields.push(current);
  return fields;
}

export async function fetchLocalBenchmarkCases(): Promise<BenchmarkCaseRow[]> {
  const res = await fetch("/benchmark/benchmark_summary.csv");
  if (!res.ok) return [];
  const text = (await res.text()).replace(/^\uFEFF/, "");
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];

  const headers = parseCsvLine(lines[0]);
  return lines.slice(1).map((line) => {
    const values = parseCsvLine(line);
    const row: Record<string, string> = {};
    headers.forEach((h, idx) => {
      row[h] = values[idx] ?? "";
    });
    return row as unknown as BenchmarkCaseRow;
  });
}

export async function fetchLocalBenchmarkReport(): Promise<string> {
  const res = await fetch("/benchmark/bao_cao_thuc_nghiem_dinh_luong.md");
  if (!res.ok) return "";
  return await res.text();
}
