export type AppMode = "comparison" | "war_room" | "benchmark";

export type EffectLevel = "OK" | "WARNING" | "DANGER" | "UNKNOWN";

export interface HealthStatus {
  status: string;
  faiss_vectors?: number;
  metadata_rows?: number;
  db_connected?: boolean;
  war_room_ready?: boolean;
  version?: string;
}

export interface RagChunk {
  score: number;
  doc_id: string;
  doc_title: string;
  dieu_so: string;
  khoan_so?: string | number | null;
  text: string;
  matched_group?: string;
  issue_date?: string;
  effect_status_source?: string;
  effect_level?: EffectLevel;
  effect_message?: string;
}

export interface BaselineResult {
  mode: "baseline";
  query: string;
  answer: string;
  chunks: RagChunk[];
  latency: number;
}

export interface EffectStats {
  OK: number;
  WARNING: number;
  DANGER: number;
  UNKNOWN: number;
}

export interface EffectAwareResult {
  mode: "effect_aware";
  query: string;
  answer: string;
  all_chunks: RagChunk[];
  llm_chunks: RagChunk[];
  stats_all: EffectStats;
  stats_llm: EffectStats;
  latency: number;
}

export interface CompareResult {
  query: string;
  baseline: BaselineResult;
  effect_aware: EffectAwareResult;
  has_diff: boolean;
  baseline_risky_chunks: number;
  total_latency: number;
}

export interface DocSearchItem {
  doc_id: string;
  title: string;
  effect_status: string;
}

export interface DocRelationship {
  doc_id: string;
  other_doc_id: string;
  rel_type: string;
  importance?: number;
  counterpart_title: string;
}

export interface DocDetail {
  doc_id: string;
  title: string;
  level: EffectLevel;
  source_status: string;
  message: string;
  relationships: DocRelationship[];
}

export interface WarRoomAgentOutput {
  name: string;
  title?: string;
  content: string;
  latency: number;
  metadata?: {
    chunks?: RagChunk[];
    effect_stats?: EffectStats;
  };
}

export interface CaseDialogue {
  handoff: [string, string][];
  consult2: [number, string][];
  debate3: [number, string][];
  consult4: [number, string][];
  finale: string[];
}

export interface WarRoomResult {
  case_description: string;
  total_latency: number;
  agents: {
    agent1_retrieval: WarRoomAgentOutput;
    agent2_solutions: WarRoomAgentOutput;
    agent3_critique: WarRoomAgentOutput;
    agent4_draft: WarRoomAgentOutput;
    agent5_evaluation: WarRoomAgentOutput;
  };
  case_dialogue?: CaseDialogue;
}

export type WarRoomStreamEvent =
  | { type: "running"; step: number; agent: string; msg: string }
  | {
      type: "completed";
      step: number;
      agent: string;
      output: WarRoomAgentOutput & { agent_id: string };
      case_dialogue: CaseDialogue;
    }
  | { type: "finished"; result: WarRoomResult; case_dialogue: CaseDialogue }
  | { type: "error"; detail: string };

export interface BenchmarkCaseRow {
  id: string;
  category: string;
  question: string;
  "baseline_hit@3": string;
  "baseline_hit@5": string;
  baseline_mrr: string;
  baseline_outdated_in_top5: string;
  "effect_hit@3": string;
  "effect_hit@5": string;
  effect_mrr: string;
  effect_danger_in_top5: string;
  effect_warning_in_top5: string;
}

export interface ModelParams {
  modelName: string;
  topKRetrieve: number;
  topKLlm: number;
  temperature: number;
}
