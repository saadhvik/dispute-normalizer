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

export type Result = { model: ModelAnswer | null; case: Case; seconds?: number };

export type ModelName = "local" | "claude";
export type Miss = { field: string; want: unknown; got: unknown };
export type SavedCase = {
  id: string;
  split: string;
  message: string;
  results: Record<ModelName, Result & { misses: Miss[] }>;
};
