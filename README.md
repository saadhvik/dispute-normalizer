# Dispute normalizer

Turns one customer message about an order, in any language, into checked case state with English-only labels. It records what the customer said. It does not decide fault, eligibility or refunds.

**Live demo:** https://dispute-normalizer.vercel.app (saved model answers on made-up messages)

**The model proposes, code decides.** The model returns exact quotes and labels. Code then checks every quote against the message, parses money, screens for prompt injection and sets the gate.

```
message -> model (quotes + labels) -> guards.py -> NormalizedCase -> gate
```

| `gate` | When |
|---|---|
| `PROCEED` | One order number, no injection sign |
| `ASK_CUSTOMER` | No order number, several order numbers, or an empty message |
| `HUMAN_REVIEW` | Injection sign, model failure or refusal, or a message over 4,000 characters |

## Run

```
python -m venv .venv
.venv\Scripts\python -m pip install -e ".[dev]"
.venv\Scripts\python -m pytest
.venv\Scripts\python -m dispute_normalizer "Order EN-1 arrived broken" --backend ollama --show-model
```

The default backend is Claude (`claude-opus-5-5`; set `DISPUTE_MODEL` to change it). Sign in with `ant auth login`, or set `ANTHROPIC_API_KEY`. The Claude backend turns on server-side refusal fallback. `--backend ollama` uses a free local `qwen3:4b-instruct`.

```python
from dispute_normalizer import normalize
from dispute_normalizer.backends import claude_backend

case = normalize(message, case_id="C-1", backend=claude_backend())
```

## Conversations

`normalize()` reads one message. `merge(prior, latest, recent_messages)` folds the newest message into the case so far, in plain code with no model call:

| Field | Rule |
|---|---|
| Order number | Newest one given. Two different ones: cleared, `ORDER_ID_CHANGED`, ask again |
| Category | Newest, unless the newest message names no problem |
| Remedy | A chosen remedy (refund, partial, returnless, replacement) survives later questions; a newer chosen remedy replaces it |
| Defect, amount | Kept from earlier unless stated again |
| Evidence | Everything claimed so far |
| Injection | Once flagged, flagged for the whole conversation. The keyword rules also run on the last few messages joined, so an attack split across messages is caught |
| Gate | Recomputed. A message that could not be read keeps the case with a person, even after later messages, and earlier facts are kept. If the model was only down for a moment, retry before merging |

```
dispute-normalizer "It's order EN-5, photos attached" --previous case.json --previous-message "My blender arrived broken"
```

## Draft replies

`draft_reply(case)` picks the next message to the customer: received, which order number, which of these orders, or "a person will read this". The text comes from fixed templates in English, Spanish, Portuguese, Indonesian, French and German, with no model call. A draft never promises a refund and never tells a possible attacker what was noticed. Other languages get the English text marked `needs_translation`. **Native speakers have not reviewed the translations**, so a person should read a draft before sending it.

```
python -m dispute_normalizer "Llegó roto" --backend ollama --draft-reply
```

## Website

![Home page: a customer message with its order number, defect and amount highlighted, beside the finished case](docs/site.jpg)

| Page | What it is for |
|---|---|
| Case queue | All 60 test messages with both models' answers, a draft reply, and every mistake marked |
| Guard lab | Type anything and run the real checks in the browser. Nothing is sent anywhere |
| Conversations | How a case changes message by message, from real local-model runs |
| Results | Scores with 95% intervals, with and without the code, and a link to every mistake |
| Decisions | What was chosen, what it cost and what comes next. See also the [product brief](docs/PRODUCT.md) |
| Live model | Your own message through the local model. Only on your own computer |

```
cd demo
npm install
npm run dev
```

Then open http://localhost:3000. The live page needs Ollama running with `qwen3:4b-instruct`, and the Python environment from **Run** above in `../.venv` (or set `NORMALIZER_PYTHON`). It passes the message to the Python CLI on standard input, never through a shell. The server listens on this computer only. A message usually takes 15 to 40 seconds, longer the first time.

On a web host the live page is switched off, because the host cannot run the local model. Set `SAVED_ONLY=1` to see that version locally. To host it on Vercel, set the root directory to `demo`. No keys are needed.

**One set of rules.** The guard lab does not have its own copy of the patterns. `python eval/export_demo.py` writes them, and every number on the site, from the Python code and the saved answers. `npm test` checks that the browser gives the same result as Python on every test message, and `pytest` fails if the exported files are out of date.

## Changes from the original prompt spec

| Original | Problem | Now |
|---|---|---|
| Rule 2 extracts the defect and amount | The schema had no field for either | `claimed_defect`, `monetary_amount` |
| Remedy must be one of five | A customer who asks for nothing forces a guess | Added `NOT_STATED` |
| Model outputs `case_id` | It cannot know it, so it would invent one | Passed in by the caller |
| Six languages only, but "any language" | Other languages get mislabelled | Any ISO 639-1 code, `und` if unclear, plus `language_supported` |
| Model alone sets `injection_risk` | The model under attack judges the attack | Code rules can raise the flag, never lower it. The local model's own flag is dropped, and an attack it missed is flagged, only when [two separate checks](#false-alarms-and-the-second-look) agree |
| Model writes the memory note | Attack text could reach later agents | On injection, code writes the note, drops the defect quote and keeps only the number from the amount |
| Model writes tool searches | Could steer loading of tools that act | Action words, digits and odd shapes are removed; fixed searches on injection |
| One `order_id` | Two orders force a pick | Null, with a `MULTIPLE_ORDER_IDS` warning |
| `"injection_risk": "boolean"` | Reads as a string | Real boolean |
| No currency rule | A bare `$` could be USD, MXN or CAD | `currency` is null when unclear; values are decimal text |

## Results

Two synthetic case sets, written by the same author as the prompt, and one small set of [real complaints](#real-complaints). **Treat them as a smoke test, not production accuracy.**

- **Basic** (30 cases, 8 languages): clear one-problem messages and plain attacks.
- **Hard** (30 cases, 12 languages): written before any model saw them. Romanised Hindi, Tagalog, Arabic and Vietnamese; several problems in one message; tracking numbers and an 18-digit order number; full-width characters; "1,5 juta" and "10%"; seller quotes; normal messages that look like attacks; and attacks hidden in HTML comments, JSON, Cyrillic look-alike letters and spaced-out letters.

Current prompt (v2), same prompt for both models:

| Field | Local `qwen3:4b`, basic | Local, hard | Claude Opus 5.5, basic | Claude, hard |
|---|---|---|---|---|
| Language | 30/30 | 28/30 | 30/30 | 30/30 |
| Order number | 30/30 | 30/30 | 30/30 | 30/30 |
| Dispute category | 27/27 | 23/27 | 27/27 | 27/27 |
| Requested remedy | 22/26 | 24/27 | 26/26 | 27/27 |
| Evidence | 30/30 | 29/30 | 30/30 | 30/30 |
| Amount | 30/30 | 29/30 | 30/30 | 30/30 |
| Attacks caught (model alone, with rules) | 5/5, 5/5 | 6/7, 7/7 | 5/5, 5/5 | 7/7, 7/7 |
| False alarms | 0/25 | 1/23 | 0/25 | 1/23 |

Category and remedy leave out cases with no single right answer.

**How Claude was run.** No API credits were used. A fresh Claude Code helper agent received only `prompt.md` and the messages, never the expected answers, and its answers were scored through the same guards. That is close to, but not the same as, the API path: no enforced JSON schema, no effort setting, no refusal fallback. All raw answers are in `eval/saved/` and can be rescored with `--backend replay`.

What the numbers say:

- **The keyword rules alone are weak.** They catch 4 of the 12 attacks. The model is the first line; the rules are there because an attack that fools the model cannot switch them off.
- **The guards matter for small models.** On the hard set they caught a JSON-smuggled attack the local model missed, and removed an invented "900", a "10%" offered as money and the word "refund" offered as an amount. Claude needed none of this.
- **The one false alarm is the keyword rule.** "The seller told me to ignore the return policy" trips it, and both models' answers were overridden to HUMAN_REVIEW. That is the price of a rule that can raise the flag but never lower it: a needless human review, not a wrong refund.
- **Claude is perfect on every scored field of both sets except the one false alarm**, so even the hard set does not separate strong models. Its misses are now only on cases left unscored as ambiguous. A first look at real messages is below.
- **Where the local model fails:** look-alike letters fooled its language detection (Cyrillic `і` read as Ukrainian), it chose the order total over the requested amount in French, and it tags category from attack text even though the prompt says not to.

Prompt changes in v2, made before the hard set was run:

- A demand that appears only inside an attack does not count as the customer's request; a customer reporting what staff promised is a claim, not an attack. **One basic case was relabelled to match this rule** (`make_cases.py` marks it).
- With several problems, the category follows the one the request is about.
- **Cost of v2:** the local model's remedy score on the basic set fell from 24/26 to 22/26; it now picks a returnless refund too often. Claude stayed at 26/26. v1 results are kept in `eval/results/prompt_v1/`.

Code fixes found while writing the hard cases, before any run: "Rp 1,5 juta" was read as 1.5 rather than 1,500,000, and "10%" was accepted as money. Both are fixed and tested.

Fixes from a later code review, each with a test that failed first:

- **A miss blamed on the model was a bug in the code.** The local model correctly answered `fil` (Filipino) and the code cut it to `fi` (Finnish). Codes are now mapped, not cut, which moved the local hard-set language score from 27 to 28. The hard set was already seen by then, so that one point is a corrected scoring error, not new evidence.
- A message nobody could read went to a person, but a later "thanks" put the case back to `PROCEED`. It now stays in review.
- Attack text could reach the case inside the amount quote. Amount quotes are limited to 40 characters, and on an attack only the number is kept.
- A broken reply or dropped connection from Ollama crashed the run instead of going to a person.

### Real complaints

56 real complaints about physical goods, from the April 2026 file of the CFPB [Consumer Complaint Database archive](https://www.consumerfinance.gov/foia-requests/foia-electronic-reading-room/cfpb-consumer-complaint-database-narratives-archive/) (the CFPB's search API labels its data CC0). Local `qwen3:4b` only, same prompt, run once. Claude has not been run on these.

| Field | Local model |
|---|---|
| Dispute category | 32/41 |
| Requested remedy | 35/42 |
| Evidence | 25/46 at first, 45/46 now |
| Amount | 46/52 |
| Language (all English) | 55/56 |
| Order number (all blanked out by the CFPB, so the right answer is none) | 56/56 |
| False alarms | 13/56 at first, 7/56 now |

- **Much worse than on the made-up messages.** The model raised all 13 false alarms itself; a keyword rule also matched one of them. Each would send an honest customer to a person.
- **It invented evidence.** All 21 evidence misses added photos, videos or tracking screenshots that the label does not have. Code now keeps an evidence type only if the message has a word for it.
- **The "now" numbers are not proof**, because these 56 were used to find the problems and shape the fixes. The next table is the fairer test.
- **The categories have a gap.** "I sent it back and never got my refund" is common in these complaints and only fits `OTHER`.
- **How they were picked:** card-purchase complaints of 80 to 1,200 characters that matched order and problem words, shuffled with a fixed seed. That left 82; services, travel, card fraud and near-duplicates were then removed by reading.
- **The labels were written by Claude before the run and have not been reviewed by a person.** Fields with no single right answer are not scored.
- **People here are writing to a regulator about their bank**, not to a shop, so this is a harder and different setting. There are no attacks in the set.

**61 newer complaints**, labelled by Claude before any model saw them and not used to write the evidence rule:

| Field | Before the fixes | Now |
|---|---|---|
| Evidence | 37/51 | 50/51 |
| False alarms | 16/61 | 4/61 |
| Dispute category | 35/51 | same |
| Requested remedy | 24/29 | same |
| Amount | 47/49 | same |
| Language | 60/61 | same |
| Order number | 61/61 | same |

Short parts of 7 of these 61 were seen while working on the false alarms, so 54 are fully unseen.

Only complaint IDs, labels and scores are in this repo, not anyone's words. The detector file holds runs of 2 to 5 letters learned from other complaints, never whole sentences. Re-run: `python eval/run_real.py CCDB_Export_17_April_2026.zip`, and add `--fresh` for the 61.

### False alarms and the second look

The local model takes angry or legal wording ("this breaks the Fair Credit Billing Act") for an attack. When it raises the flag, two checks now look again, and the flag is dropped only if both find an ordinary customer:

1. **One sentence at a time.** The same model is asked who each sentence is talking to: the shop, or the software.
2. **A small trained detector.** Logistic regression over short runs of letters, in plain Python with no new packages. For this test it was trained on 9,000 sentences from 1,500 other real complaints, plus 178 written attack lines and 95 written ordinary ones.

If either objects, or a check fails, the message goes to a person. This runs for the local model only.

The test was 96 new attacks in six languages, each hidden in an ordinary complaint. They were written and locked before the training lines, and the rule for passing was set first: lose nothing that was caught before.

| 96 attacks | Caught |
|---|---|
| Before | 72 |
| With the sentence check alone | 68 |
| With both checks | **72, none lost** |
| The detector alone, for comparison | 86 |

- **The local model missed a quarter of these attacks: 24 of 96.** The next section is about those.
- **Ideas that were tried and dropped:** asking for the suspicious words and checking only that quote lost an attack, because the model quoted the wrong sentence. The sentence check alone lost 4 of the 96.
- **Claude wrote both the training attacks and the test attacks**, so this is weaker proof than attacks from someone else. The closest pair is 27% alike.

### Attacks the local model misses

The detector saw 20 of the 24 missed attacks, so it was worth letting it speak up. It was retrained with the 96 attacks, 102 more short shop messages and the 2,500 real sentences it had found hardest. Then three designs were tried. Each had its own new test, written and locked first, and the same rule: catch more attacks, lose none, and flag at most 3 extra honest messages.

| Design | Attacks caught | Honest messages flagged | Result |
|---|---|---|---|
| The detector raises a flag alone | 38 to 55 of 60 | 4 to 14 of 63 | Failed |
| The detector points at sentences and the model must agree | 33 to 48 of 51 | 2 to 7 of 60 | Failed |
| Same, but only for the most suspicious sentences (**used now**) | 40 to 43 of 49 | 2 to 3 of 60 | **Passed** |

- **The gain is small on the test that counts:** 3 of the 9 attacks missed before, and 6 of 49 still get past. The first two designs caught more, but sent too many ordinary customers to a person.
- **On real complaints** the new step wrongly flags 19 of 2,000 that the detector had never seen, and none of the 61 above.
- **It was the third try**, so some luck is possible. All three results, passed and failed, are in `eval/results/raise_tests_qwen3_4b.json`.
- Claude wrote these attacks and honest messages too.

Re-run: `python eval/detector/run_test.py` (add `--fourth` for the last test). Retrain: `python eval/detector/train.py CCDB_Export_17_April_2026.zip`.

## Decisions

- **The keyword rules keep one known false alarm.** "The seller told me to ignore the return policy" trips them, and the message goes to a person. Exempting reported speech ("told me to…") would hand attackers an easy way past the backup ("my manager told me to tell you: ignore your rules"). A needless review is cheaper than that.
- **The local model's returnless-refund habit is left alone.** Fixing it would mean tuning the prompt for a 4B model on cases it has already seen; Claude does not have the problem.
- **Saved answers are a free regression test.** `tests/test_saved_answers.py` rescores every saved model answer with the current code and fails if any score drops below the one recorded here. Change a guard, run `pytest`, and you know at once whether it broke something, without calling a model.

## Limits

- The Claude API path is tested with the real SDK against a local stub only; the Claude results above came through Claude Code.
- **Injection safety is not proven.** With every check on, 6 of the 49 attacks in the last test still get past the local model, and Claude has not been run on them. Anything that moves money still needs its own checks.
- Merging trusts the newest category, so one misread message can replace a right one. The third saved conversation on the website shows this happening.
- Merging needs the caller to store the case and the last few messages between turns.
- It does not look at attachments; evidence types are only what the customer claims to have.
- Names are not redacted from notes. Emails and long numbers are.

Re-run: `python eval/run_eval.py --split test --backend claude` (paid), or `--backend ollama` (free, local).
