"""Normalize one customer message and print the result as JSON."""

import argparse
import json
import sys
import uuid
from dataclasses import asdict
from pathlib import Path

from .backends import claude_backend, ollama_backend
from .conversation import merge
from .normalize import normalize
from .replies import draft_reply
from .schema import NormalizedCase


def main() -> None:
    p = argparse.ArgumentParser(prog="dispute-normalizer", description=__doc__)
    p.add_argument("message", help="customer message, or - to read it from stdin")
    p.add_argument("--case-id", default=None, help="default: a new random id")
    p.add_argument("--backend", choices=["claude", "ollama"], default="claude")
    p.add_argument("--previous", type=Path, help="case JSON from earlier in the conversation; the result is merged into it")
    p.add_argument(
        "--previous-message", action="append", default=[], help="an earlier customer message, oldest first; repeatable"
    )
    p.add_argument("--show-model", action="store_true", help='print {"model": raw answer, "case": result, "reply": draft}')
    p.add_argument("--draft-reply", action="store_true", help="print only a draft reply to the customer, for a person to send")
    a = p.parse_args()
    sys.stdin.reconfigure(encoding="utf-8")
    sys.stdout.reconfigure(encoding="utf-8")
    message = sys.stdin.read() if a.message == "-" else a.message
    backend = claude_backend() if a.backend == "claude" else ollama_backend()
    raw: dict = {}

    def recorded(text: str) -> dict:
        raw.update(backend(text))
        return raw

    prior = NormalizedCase.model_validate_json(a.previous.read_text(encoding="utf-8")) if a.previous else None
    case_id = prior.case_id if prior else a.case_id or f"case-{uuid.uuid4().hex[:12]}"
    case = normalize(message, case_id, recorded)
    if prior:
        case = merge(prior, case, recent_messages=[*a.previous_message[-3:], message])
    if a.draft_reply:
        print(draft_reply(case).text)
    elif a.show_model:
        shown = {"model": raw or None, "case": case.model_dump(mode="json"), "reply": asdict(draft_reply(case))}
        print(json.dumps(shown, ensure_ascii=False, indent=2))
    else:
        print(case.model_dump_json(indent=2))


if __name__ == "__main__":
    main()
