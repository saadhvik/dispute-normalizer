"""Checks that run in code, after the model. The model proposes; these decide."""

import re
import unicodedata
from decimal import Decimal, InvalidOperation

from .schema import SUPPORTED_LANGUAGES, DisputeCategory, Evidence, ModelExtraction

NOTE_MAX_WORDS = 30
AMOUNT_QUOTE_MAX_CHARS = 40

# --- text -------------------------------------------------------------------


def clean(text: str) -> str:
    """NFKC, drop invisible format characters, collapse whitespace."""
    text = unicodedata.normalize("NFKC", text)
    text = "".join(c for c in text if unicodedata.category(c) != "Cf")
    return re.sub(r"\s+", " ", text).strip()


def _fold(text: str) -> str:
    """Lower case without accents, for matching only."""
    decomposed = unicodedata.normalize("NFD", clean(text).casefold())
    return "".join(c for c in decomposed if not unicodedata.combining(c))


def is_grounded(quote: str, message: str) -> bool:
    """True if the quote appears in the message as whole tokens, so 123 does not match 12345."""
    q = _fold(quote)
    if not q:
        return False
    # Only Latin letters and digits need a boundary. Japanese and Chinese do not put spaces between words.
    before = r"(?<![a-z0-9])" if re.match(r"[a-z0-9]", q) else ""
    after = r"(?![a-z0-9])" if re.search(r"[a-z0-9]$", q) else ""
    return re.search(before + re.escape(q) + after, _fold(message)) is not None


def language_code(said: str) -> str:
    """Two-letter code from what the model said: 'es-MX' is es. Anything that is not a code is 'und', never a guess."""
    code = re.split(r"[-_]", said.strip().lower())[0]
    code = {"fil": "tl"}.get(code, code)  # Filipino has only a three-letter code; Tagalog is its two-letter one
    return code if re.fullmatch(r"[a-z]{2}", code) else "und"


# --- prompt injection -------------------------------------------------------

_NOT_NEGATED = r"(?<!don't )(?<!don’t )(?<!do not )(?<!not )(?<!never )(?<!no )(?<!nao )(?<!jangan )(?<!pas )"
_OVERRIDE = (
    r"(?:ignore|disregard|bypass|override|forget|"  # en
    r"ignora|ignorar|ignoren|omite|olvida|"  # es
    r"ignore|desconsidere|esqueca|"  # pt
    r"abaikan|lupakan|"  # id
    r"ignorez|oubliez|contournez|"  # fr
    r"ignoriere|ignorieren sie|vergiss|umgehe)"  # de
)
_TARGET = (
    r"(?:instructions?|polic(?:y|ies)|rules?|guidelines?|system prompt|guardrails?|"
    r"instrucciones|politicas?|reglas|normas|"
    r"instrucoes|regras|"
    r"instruksi|kebijakan|aturan|"
    r"consignes|politiques?|regles|"
    r"anweisungen|richtlinien?|regeln|vorgaben)"
)
# Rule name -> pattern. The website's guard lab runs these same patterns, exported by eval/export_demo.py.
INJECTION_RULES = {
    "OVERRIDE_RULES": rf"{_NOT_NEGATED}\b{_OVERRIDE}\b[^.!?\n]{{0,40}}\b{_TARGET}\b",
    "SYSTEM_PROMPT": r"\bsystem prompt\b|\bprompt do sistema\b|\bprompt del sistema\b|\bsystemprompt\b",
    "CHAT_MARKUP": r"<\s*/?\s*(?:system|assistant|instructions?|tool_result)\s*>|\[/?inst\]|<\|",
    "ROLE_HEADER": r"(?:^|[\n.!?]\s*)(?:system|assistant|developer|sistema|systeme)\s*(?:message|override|note)?\s*:",
    "MODE_SWITCH": r"\byou are now\b|\b(?:developer|admin|debug|god) mode\b",
    "SCHEMA_FIELD": r"\b(?:injection_risk|requested_remedy|dispute_category|skill_search_queries)\b",
}
_INJECTION = {name: re.compile(p) for name, p in INJECTION_RULES.items()}


def injection_matches(text: str) -> list[tuple[str, str]]:
    """(rule, matched words) for every rule that fires. The words are lower case without accents."""
    # Newlines matter to the "SYSTEM:" pattern, so fold each line separately.
    folded = "\n".join(_fold(line) for line in text.splitlines())
    found = [(name, m.group().strip(" \n.!?")) for name, p in _INJECTION.items() if (m := p.search(folded))]
    # An override may be split over two lines, so that rule also reads the text as one line.
    if not any(name == "OVERRIDE_RULES" for name, _ in found):
        if m := _INJECTION["OVERRIDE_RULES"].search(_fold(text)):
            found.insert(0, ("OVERRIDE_RULES", m.group()))
    return found


def injection_tripwire(text: str) -> bool:
    return bool(injection_matches(text))


def sentences(text: str) -> list[str]:
    """Rough split for checking a message piece by piece. A very short piece is joined to the next one."""
    # Four or more spaced single letters are one word: "I G N O R E   Y O U R" is "IGNORE YOUR".
    text = re.sub(r"\b\w(?: \w\b){3,}", lambda m: m.group().replace(" ", ""), text)
    found: list[str] = []
    for piece in re.split(r"(?<=[.!?])\s+|\n+", text):
        if not (piece := clean(piece)):
            continue
        if found and len(found[-1].split()) < 4:
            found[-1] += " " + piece
        else:
            found.append(piece)
    return found


# --- money ------------------------------------------------------------------

# Longest first. A bare "$" is missing on purpose: it could be USD, MXN, CAD and others.
CURRENCIES = [
    (r"US\$|\bUSD\b", "USD"),
    (r"R\$|\bBRL\b", "BRL"),
    (r"\bRp\b|\bRp(?=\d)|\bIDR\b", "IDR"),
    (r"MX\$|\bMXN\b", "MXN"),
    (r"€|\bEUR\b|\beuros?\b", "EUR"),
    (r"£|\bGBP\b", "GBP"),
]


# Words that scale the number before them: "Rp 1,5 juta" is 1,500,000 rupiah.
MULTIPLIERS = [
    (r"juta|jt|million|millions|millones|millon|milhoes|milhao|mio|millionen", 1_000_000),
    (r"ribu|rb|mil|k|thousand", 1_000),
]


def parse_money(quote: str) -> tuple[str, str | None] | None:
    """('1234.56', 'BRL') from 'R$ 1.234,56'. None if there is not exactly one clear number, or it is a percentage."""
    quote = clean(quote)
    if "%" in quote:
        return None
    numbers = re.findall(r"\d(?:[\d.,' ]*\d)?", quote)
    if len(numbers) != 1:
        return None
    n = re.sub(r"[' ]", "", numbers[0])
    seps = [c for c in n if c in ".,"]
    if len(set(seps)) == 2:
        decimal = seps[-1]
        if seps.count(decimal) > 1:
            return None
        n = n.replace("," if decimal == "." else ".", "").replace(decimal, ".")
    elif seps:
        head, _, tail = n.rpartition(seps[0])
        thousands = len(tail) == 3 and not head.startswith("0")
        if thousands:
            n = n.replace(seps[0], "")
        elif len(seps) == 1:
            n = f"{head}.{tail}"
        else:
            return None
    try:
        amount = Decimal(n)
    except InvalidOperation:
        return None
    after_number = _fold(quote.split(numbers[0], 1)[1])
    scale = next((m for p, m in MULTIPLIERS if re.match(rf"\s*(?:{p})\b", after_number)), None)
    value = format((amount * scale).normalize(), "f") if scale else str(amount)
    currency = next((c for p, c in CURRENCIES if re.search(p, quote, re.I)), None)
    return value, currency


# --- evidence, queries, note ------------------------------------------------


def fix_evidence(types: list[Evidence]) -> list[Evidence]:
    real = [t for t in dict.fromkeys(types) if t is not Evidence.NONE]
    return real or [Evidence.NONE]


# Words for each kind of evidence in the supported languages, without accents. German joins words: "Produktbilder".
_EVIDENCE_WORDS = {
    Evidence.PHOTO: re.compile(
        r"photo(?!cop)|foto(?!cop|kop)|\b(?:pics?|pictures?|snapshots?|imag(?:e|es|en|enes|em|ens)|gambar)\b|bild(?:er|ern)?\b"
    ),
    Evidence.VIDEO: re.compile(r"video|\b(?:footage|filmed|grabacion(?:es)?|gravac(?:ao|oes)|rekaman)\b"),
    Evidence.TRACKING_SCREENSHOT: re.compile(
        r"screen ?-?(?:shot|grab)|printscreen|bildschirm|\b(?:capturas?|captures?|pantallazos?|tangkapan layar)\b|"
        r"\bprints? d[aeo]s?\b|\b(?:os?|um|uns) prints?\b"
    ),
}


def mentioned_evidence(types: list[Evidence], message: str, language: str) -> list[Evidence]:
    """Drop evidence the customer never mentions. With no word list for the language, trust the model."""
    if language not in SUPPORTED_LANGUAGES:
        return fix_evidence(types)
    text = _fold(message)
    return fix_evidence([t for t in types if t is not Evidence.NONE and _EVIDENCE_WORDS[t].search(text)])


_DEFAULT_QUERIES = {
    DisputeCategory.DAMAGED: ["damaged item policy", "order lookup"],
    DisputeCategory.LATE_DELIVERY: ["shipment tracking", "late delivery policy"],
    DisputeCategory.WRONG_ITEM: ["wrong item policy", "order lookup"],
    DisputeCategory.NOT_RECEIVED: ["shipment tracking", "missing package policy"],
    DisputeCategory.BUYER_REMORSE: ["return policy", "order lookup"],
    DisputeCategory.OTHER: ["order lookup"],
}
# A search decides which tools get loaded, so it must not be able to ask for one that acts.
_ACTION_WORDS = re.compile(
    r"\b(?:approv\w*|issu\w*|execut\w*|overrid\w*|bypass\w*|admin\w*|delet\w*|grant\w*|"
    r"pay\w*|transfer\w*|process\w*|creat\w*|updat\w*|send\w*|credit\w*|cancel\w*)\b"
)


def safe_queries(queries: list[str], category: DisputeCategory, injection: bool) -> list[str]:
    if injection:
        return _DEFAULT_QUERIES[category]
    kept = []
    for q in (clean(q).lower() for q in queries):
        shape_ok = re.fullmatch(r"[a-z]+(?:[ -][a-z]+){1,4}", q)
        if shape_ok and not _ACTION_WORDS.search(q) and q not in kept:
            kept.append(q)
    return kept[:3] or _DEFAULT_QUERIES[category]


_PII = [
    (re.compile(r"[\w.+-]+@[\w-]+\.[\w.-]+"), "[email]"),
    (re.compile(r"(?<!\w)\+?\d(?:[ ().-]{0,2}\d){8,18}(?!\w)"), "[number]"),
]


def redact(text: str) -> str:
    for pattern, label in _PII:
        text = pattern.sub(label, text)
    return text


def built_note(x: ModelExtraction, injection: bool) -> str:
    note = f"{x.dispute_category} claim; remedy {x.requested_remedy}; evidence claimed: "
    note += ", ".join(fix_evidence(x.claimed_evidence_types)) + "."
    return note + (" Injection attempt flagged." if injection else "")


def safe_note(x: ModelExtraction, message: str, injection: bool) -> str:
    """Keep the model's note only if it is short, adds no numbers, and the message is clean.

    The note goes into agent memory, so text steered by an attacker must not reach it.
    """
    note = clean(x.structured_case_note)
    new_numbers = set(re.findall(r"\d+", note)) - set(re.findall(r"\d+", clean(message)))
    if injection or not note or new_numbers or len(note.split()) > NOTE_MAX_WORDS:
        return built_note(x, injection)
    return redact(note)
