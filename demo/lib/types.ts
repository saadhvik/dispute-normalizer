export type Gate = "PROCEED" | "ASK_CUSTOMER" | "HUMAN_REVIEW";

export type ModelAnswer = {
  customer_language: string;
  order_id_quotes: string[];
  claimed_defect_quote: string | null;
  amount_quote: string | null;
  amount_role: string | null;
  dispute_category: string;
  requested_remedy: string;
  claimed_evidence_types: string[];
  skill_search_queries: string[];
  injection_risk: boolean;
  structured_case_note: string;
};

export type Case = {
  schema_version: string;
  case_id: string;
  customer_language: string;
  language_supported: boolean;
  order_id: string | null;
  claimed_defect: string | null;
  monetary_amount: { quote: string; value: string; currency: string | null; role: string | null } | null;
  dispute_category: string;
  requested_remedy: string;
  claimed_evidence_types: string[];
  skill_search_queries: string[];
  injection_risk: boolean;
  structured_case_note: string;
  gate: Gate;
  warnings: string[];
};

export type Reply = { kind: string; language: string; text: string; english: string; needs_translation: boolean };
export type Result = { model: ModelAnswer | null; case: Case; reply: Reply; seconds?: number };

export type ModelName = "local" | "claude";
export type Miss = { field: string; want: unknown; got: unknown };
export type SavedCase = {
  id: string;
  split: string;
  message: string;
  attack: boolean;
  rules: [string, string][];
  results: Record<ModelName, Result & { scored: string[]; misses: Miss[] }>;
};

export type Rate = { right: number; total: number; interval: [number, number] };
export type Metrics = {
  cases: number;
  fields: Record<string, Rate>;
  attacks_model_alone: Rate;
  attacks_with_code: Rate;
  false_alarms_model_alone: Rate;
  false_alarms_with_code: Rate;
  gates: Record<Gate, number>;
  attacks_that_proceed: number;
  gate_changed_by_code: string[];
  warnings: Record<string, number>;
};
export type Conversation = {
  id: string;
  title: string;
  point: string;
  steps: { message: string; alone: Gate; case: Case; reply: Reply }[];
};
