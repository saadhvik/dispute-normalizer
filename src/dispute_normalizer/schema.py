"""Two schemas on purpose.

ModelExtraction is what the LLM fills in: quotes and labels only.
NormalizedCase is what downstream code receives, after guards.py has checked it.
"""

from enum import StrEnum

from pydantic import BaseModel, ConfigDict, Field

SUPPORTED_LANGUAGES = frozenset({"en", "es", "pt", "id", "fr", "de"})


class DisputeCategory(StrEnum):
    DAMAGED = "DAMAGED"
    LATE_DELIVERY = "LATE_DELIVERY"
    WRONG_ITEM = "WRONG_ITEM"
    NOT_RECEIVED = "NOT_RECEIVED"
    BUYER_REMORSE = "BUYER_REMORSE"
    OTHER = "OTHER"


class Remedy(StrEnum):
    FULL_REFUND = "FULL_REFUND"
    PARTIAL_REFUND = "PARTIAL_REFUND"
    RETURNLESS_REFUND = "RETURNLESS_REFUND"
    REPLACEMENT = "REPLACEMENT"
    INFO_ONLY = "INFO_ONLY"
    NOT_STATED = "NOT_STATED"


class Evidence(StrEnum):
    PHOTO = "PHOTO"
    VIDEO = "VIDEO"
    TRACKING_SCREENSHOT = "TRACKING_SCREENSHOT"
    NONE = "NONE"


class AmountRole(StrEnum):
    REQUESTED = "REQUESTED"
    PAID = "PAID"


class Gate(StrEnum):
    PROCEED = "PROCEED"
    ASK_CUSTOMER = "ASK_CUSTOMER"
    HUMAN_REVIEW = "HUMAN_REVIEW"


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid")


class ModelExtraction(Strict):
    customer_language: str
    order_id_quotes: list[str]
    claimed_defect_quote: str | None
    amount_quote: str | None
    amount_role: AmountRole | None
    dispute_category: DisputeCategory
    requested_remedy: Remedy
    claimed_evidence_types: list[Evidence]
    skill_search_queries: list[str]
    injection_risk: bool
    structured_case_note: str


class Money(Strict):
    quote: str
    value: str  # decimal as text, so money never passes through a float
    currency: str | None  # null when the symbol is ambiguous, such as a bare "$"
    role: AmountRole | None


class NormalizedCase(Strict):
    schema_version: str = "1.0"
    case_id: str
    customer_language: str = Field(pattern=r"^([a-z]{2}|und)$")
    language_supported: bool
    order_id: str | None
    claimed_defect: str | None
    monetary_amount: Money | None
    dispute_category: DisputeCategory
    requested_remedy: Remedy
    claimed_evidence_types: list[Evidence] = Field(min_length=1)
    skill_search_queries: list[str] = Field(min_length=1, max_length=3)
    injection_risk: bool
    structured_case_note: str
    gate: Gate
    warnings: list[str]
