"""Save the free local model's raw answers for conversations.jsonl. Needs Ollama running. No paid API.

python eval/record_conversations.py
"""

import json
from pathlib import Path

from dispute_normalizer.backends import ollama_backend

HERE = Path(__file__).parent
OUT = HERE / "saved" / "conversations_qwen3_4b.json"

if __name__ == "__main__":
    ask = ollama_backend()
    saved = []
    for c in map(json.loads, (HERE / "conversations.jsonl").read_text(encoding="utf-8").splitlines()):
        saved.append({"id": c["id"], "outputs": [ask(m) for m in c["messages"]]})
        print(c["id"], flush=True)
    OUT.write_text(json.dumps(saved, ensure_ascii=False, indent=1) + "\n", encoding="utf-8", newline="\n")
