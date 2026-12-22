# Product brief

## Problem

Marketplace support agents get order disputes in many languages. Before anyone can apply a policy, someone has to work out which order it is, what went wrong and what the customer wants. A language model can do that reading, but it can also invent an order number, misread an amount, or be talked into approving a refund by text inside the message.

## Who it is for

| User | Needs | Where it shows up |
|---|---|---|
| Support agent | Know the next step without re-reading the message | Case queue, reply draft |
| Support operations lead | See why a case was stopped, and trust it | "What the code changed", named rules |
| Engineer building the policy step | A strict schema that never contains attack text | `NormalizedCase`, warnings |
| Reviewer of this project | Test the claims, not read them | Guard lab, results with intervals |

These users are assumptions. Nobody has been interviewed yet.

## Principles

1. The model proposes, code decides.
2. Record what the customer said. Never decide fault, eligibility or refunds.
3. When unsure, ask the customer or a person. Never guess.
4. Publish the misses next to the scores.

## What would count as success

| Measure | Target | Today |
|---|---|---|
| Invented order numbers reaching a case | 0 | 0 in 120 saved answers |
| Attacks that reach `PROCEED` | 0 | 0 of 12, for each model. Too few to claim safety |
| False alarms on normal messages | Under 5% | 1 of 48. The set is too small to confirm |
| Agent time saved per case | Unknown | Not measured. Needs real agents |

## Shipped in this version

| Feature | Why it was chosen |
|---|---|
| Guard lab | The checks are plain code, so visitors can attack them on a free host with no model |
| Reply drafts | "Ask the customer" is only useful if there is something to send |
| Named rules | "Flagged" is not enough for a reviewer. They need to know which rule and which words |
| Conversations | Real disputes take several messages |
| Checked and unchecked comparison | Shows what the code is worth, including when it adds nothing |

## Next, in order

1. **Real, anonymised messages.** Every number here comes from messages written by the author. Nothing else on this list matters as much.
2. **Native-speaker review of the reply templates.** They have not been reviewed.
3. **More attacks, written by someone else.** Twelve is not enough.
4. **Timed trial with support agents.** The only way to learn whether it saves time.

## Deliberately not built

- **Automatic refunds.** Anything that moves money needs its own checks.
- **A savings calculator.** There is no measured time saving to put in it.
- **Live model on the public site.** It would cost money per visit and invite abuse. The guard lab covers the part that can run for free.
- **Accounts and a database.** The caller stores the case.
