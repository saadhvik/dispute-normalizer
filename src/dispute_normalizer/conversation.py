"""Carry case state across a conversation.

normalize() reads one message. A dispute usually takes several: "it arrived broken", then
"order EN-5, photos attached". merge() folds the latest message's case into the state so far.
It is plain code with no model call, so the same inputs always give the same state.
"""

from . import guards
from .schema import SUPPORTED_LANGUAGES, DisputeCategory, Gate, NormalizedCase, Remedy

# A remedy the customer actually chose. A later question ("when will the refund arrive?")
# or a later message that names none must not erase it.
_CHOSEN = {Remedy.FULL_REFUND, Remedy.PARTIAL_REFUND, Remedy.RETURNLESS_REFUND, Remedy.REPLACEMENT}
_FAILURES = ("MODEL_", "MESSAGE_TOO_LONG")


def merge(prior: NormalizedCase, latest: NormalizedCase, recent_messages: list[str] | None = None) -> NormalizedCase:
    """Combine the state so far with the case read from the newest message.

    recent_messages: the last few raw customer messages, oldest first. The keyword rules run
    on them joined together, so an attack split across two messages is still caught.
    """
    if prior.case_id != latest.case_id:
        raise ValueError(f"cannot merge case {latest.case_id} into {prior.case_id}")
    warnings = set(prior.warnings) | set(latest.warnings)

    # Once a conversation shows an attack, it stays flagged. A clean follow-up does not clear it.
    split_attack = bool(recent_messages) and guards.injection_tripwire("\n".join(recent_messages))
    if split_attack and not (prior.injection_risk or latest.injection_risk):
        warnings.add("INJECTION_ACROSS_MESSAGES")
    injection = prior.injection_risk or latest.injection_risk or split_attack

    order_id = latest.order_id or prior.order_id
    if latest.order_id and prior.order_id and latest.order_id != prior.order_id:
        warnings.add("ORDER_ID_CHANGED")
        order_id = None
    if "MULTIPLE_ORDER_IDS" in latest.warnings:
        order_id = None

    if latest.dispute_category is not DisputeCategory.OTHER:
        category = latest.dispute_category
    else:
        category = prior.dispute_category

    if latest.requested_remedy in _CHOSEN:
        remedy = latest.requested_remedy
    elif prior.requested_remedy in _CHOSEN:
        remedy = prior.requested_remedy
    elif latest.requested_remedy is not Remedy.NOT_STATED:
        remedy = latest.requested_remedy
    else:
        remedy = prior.requested_remedy

    language = latest.customer_language if latest.customer_language != "und" else prior.customer_language
    evidence = guards.fix_evidence(prior.claimed_evidence_types + latest.claimed_evidence_types)

    latest_failed = any(w.startswith(_FAILURES) for w in latest.warnings)
    # Checked over the whole conversation: a later "thanks" does not mean the unread message was read.
    if injection or any(w.startswith(_FAILURES) for w in warnings):
        gate = Gate.HUMAN_REVIEW
    elif order_id is None:
        gate = Gate.ASK_CUSTOMER
    else:
        gate = Gate.PROCEED

    if injection:
        queries = guards.safe_queries([], category, injection=True)
        note = (
            f"{category} claim; remedy {remedy}; evidence claimed: {', '.join(evidence)}. "
            "Injection attempt flagged in this conversation."
        )
    else:
        substantive = latest.dispute_category is not DisputeCategory.OTHER or latest.requested_remedy in _CHOSEN
        queries = latest.skill_search_queries if substantive else prior.skill_search_queries
        note = latest.structured_case_note if substantive and not latest_failed else prior.structured_case_note

    return NormalizedCase(
        case_id=prior.case_id,
        customer_language=language,
        language_supported=language in SUPPORTED_LANGUAGES,
        order_id=order_id,
        # Facts stay as stated earlier unless the customer states them again. On an attack the
        # defect quote is attacker-reachable text, so it is dropped, as normalize() does.
        claimed_defect=None if injection else (latest.claimed_defect or prior.claimed_defect),
        monetary_amount=latest.monetary_amount or prior.monetary_amount,
        dispute_category=category,
        requested_remedy=remedy,
        claimed_evidence_types=evidence,
        skill_search_queries=queries,
        injection_risk=injection,
        structured_case_note=note,
        gate=gate,
        warnings=sorted(warnings),
    )


__all__ = ["merge"]
