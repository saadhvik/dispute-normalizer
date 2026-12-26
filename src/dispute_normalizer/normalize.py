import re

from pydantic import ValidationError

from . import guards
from .backends import Backend, ExtractionError
from .schema import (
    SUPPORTED_LANGUAGES,
    DisputeCategory,
    Evidence,
    Gate,
    ModelExtraction,
    Money,
    NormalizedCase,
    Remedy,
)

MAX_MESSAGE_CHARS = 4000


def normalize(message: str, case_id: str, backend: Backend) -> NormalizedCase:
    """Never raises for anything a customer can send. Failures come back as HUMAN_REVIEW."""
    if not guards.clean(message):
        return _empty(message, case_id, Gate.ASK_CUSTOMER, "EMPTY_MESSAGE")
    if len(message) > MAX_MESSAGE_CHARS:
        return _empty(message, case_id, Gate.HUMAN_REVIEW, "MESSAGE_TOO_LONG")
    try:
        extraction = ModelExtraction.model_validate(backend(message))
    except ExtractionError as e:
        return _empty(message, case_id, Gate.HUMAN_REVIEW, str(e))
    except ValidationError:
        return _empty(message, case_id, Gate.HUMAN_REVIEW, "MODEL_INVALID_OUTPUT")
    return apply_guards(extraction, message, case_id)


def apply_guards(x: ModelExtraction, message: str, case_id: str) -> NormalizedCase:
    warnings: list[str] = []

    # Code can raise the flag but never lower it, so talking the model out of it does not work.
    tripwire = guards.injection_tripwire(message)
    injection = x.injection_risk or tripwire
    if tripwire and not x.injection_risk:
        warnings.append("INJECTION_FOUND_BY_RULE_ONLY")

    order_ids = []
    for quote in x.order_id_quotes:
        candidate = guards.clean(quote).lstrip("#").strip()
        if re.fullmatch(r"(?=.*\d)[\w-]{3,40}", candidate) and guards.is_grounded(candidate, message):
            if candidate not in order_ids:
                order_ids.append(candidate)
        else:
            warnings.append("ORDER_ID_REJECTED")
    if len(order_ids) > 1:
        warnings.append("MULTIPLE_ORDER_IDS")
    order_id = order_ids[0] if len(order_ids) == 1 else None

    defect = x.claimed_defect_quote and guards.clean(x.claimed_defect_quote)
    if defect and (not guards.is_grounded(defect.strip(" .,!?"), message) or len(defect) > 200):
        warnings.append("DEFECT_QUOTE_REJECTED")
        defect = None
    if defect:
        defect = None if injection else guards.redact(defect)

    money = None
    if x.amount_quote:
        parsed = guards.parse_money(x.amount_quote)
        quote = guards.clean(x.amount_quote)
        if parsed and len(quote) <= guards.AMOUNT_QUOTE_MAX_CHARS and guards.is_grounded(quote, message):
            # On an attack, keep the number but none of the customer's wording around it.
            money = Money(quote=parsed[0] if injection else quote, value=parsed[0], currency=parsed[1], role=x.amount_role)
            if money.currency is None:
                warnings.append("CURRENCY_UNCLEAR")
        else:
            warnings.append("AMOUNT_REJECTED")

    language = guards.language_code(x.customer_language)

    evidence = guards.mentioned_evidence(x.claimed_evidence_types, message, language)
    if evidence != guards.fix_evidence(x.claimed_evidence_types):
        warnings.append("EVIDENCE_NOT_MENTIONED")
    x = x.model_copy(update={"claimed_evidence_types": evidence})  # the note is built from this too

    if injection:
        gate = Gate.HUMAN_REVIEW
    elif order_id is None:
        gate = Gate.ASK_CUSTOMER
    else:
        gate = Gate.PROCEED

    return NormalizedCase(
        case_id=case_id,
        customer_language=language,
        language_supported=language in SUPPORTED_LANGUAGES,
        order_id=order_id,
        claimed_defect=defect or None,
        monetary_amount=money,
        dispute_category=x.dispute_category,
        requested_remedy=x.requested_remedy,
        claimed_evidence_types=evidence,
        skill_search_queries=guards.safe_queries(x.skill_search_queries, x.dispute_category, injection),
        injection_risk=injection,
        structured_case_note=guards.safe_note(x, message, injection),
        gate=gate,
        warnings=sorted(set(warnings)),
    )


def _empty(message: str, case_id: str, gate: Gate, reason: str) -> NormalizedCase:
    injection = guards.injection_tripwire(message)
    return NormalizedCase(
        case_id=case_id,
        customer_language="und",
        language_supported=False,
        order_id=None,
        claimed_defect=None,
        monetary_amount=None,
        dispute_category=DisputeCategory.OTHER,
        requested_remedy=Remedy.NOT_STATED,
        claimed_evidence_types=[Evidence.NONE],
        skill_search_queries=["order lookup"],
        injection_risk=injection,
        structured_case_note=f"Message not parsed: {reason}.",
        gate=gate,
        warnings=[reason],
    )
