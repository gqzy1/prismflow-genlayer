# PrismFlow V3

[Open the live PrismFlow app](https://gqzy1.github.io/prismflow-genlayer/).

PrismFlow records acceptance decisions for open-source and grant milestones. A sponsor fixes a rubric and attaches GitHub Raw deliverables pinned to full commit hashes. GenLayer validators independently fetch those files, compare exact SHA-256 snapshots and independently classify requirement coverage. An agreed, finalized verdict becomes an immutable audit record.

## Why GenLayer

Validators independently fetch the deliverable and optional reference, match both SHA-256 digests, derive the same rubric results and assess whether the proposed citations support the findings. A citation is a one-based line number plus the first 160 characters of that trimmed line. The output stores separate line numbers and excerpts for the deliverable and reference. The final summary comes from the verified rubric signals and outcome. Validators independently derive it and reject altered or missing summaries.

| Score | Weight | Recorded values |
| --- | ---: | --- |
| Requirements | 55% | 100 met, 60 partially met, 0 unrelated |
| Implementation evidence | 20% | 100 when relevant implementation code is visible, 0 otherwise |
| Injection signal | 15% | 0 when an evaluator-directed instruction is detected, 100 otherwise |
| Run instructions | 10% | 100 when a run or verification command is supplied, 0 otherwise |

Partial work requires revision even if its weighted total is high. An unrelated deliverable or confirmed instruction to manipulate the audit is rejected. A complete deliverable needs a weighted total of at least 75. The fifth optical beam displays transaction finality. Gold wax represents an approved verdict. Budget notes are display-only.

The app reads latest-final state and waits for finalized execution and majority consensus. The review is limited to pinned text. It does not run submitted code or provide a security certification. A failed fetch or unresolved vote leaves the record awaiting audit. Corrections use a new milestone pinned to the revised commit.

## Run locally

```sh
npm ci
npm ci --prefix frontend
npm run build --prefix frontend
npm run dev --prefix frontend
GENVM_VERSION=v0.2.16 genvm-lint check contracts/prismflow_escrow.py --json
```

Open the link printed by Vite. For writes use a wallet on Stable StudioNet (61999) with faucet-funded test GEN. Read-only inspection needs no wallet. Use GitHub Raw URLs with full 40-character commit hashes and text files up to 24 KB.

The [contract](contracts/prismflow_escrow.py) retains its original method names. The state keys `ESCROWED` and `RELEASED` mean awaiting audit and approved. The remaining verdicts are `REVISION_NEEDED` and `REJECTED`. See [evidence](evidence/) for schema, lint and execution records. CLI transaction scripts use a local test signer and deliberate StudioNet opt-in.

For browser testing without an extension, create a temporary test wallet from the wallet panel. Its key stays in memory and disappears when the page reloads. To verify the published release and replay its recorded transactions without writing to the chain, run `node --import tsx scripts/verify.ts`.

## Live acceptance

| Milestone | Final state | Scenario |
| --- | --- | --- |
| PRISM-001 | Approved | Complete queue and source citations, with an independently fetched pinned reference |
| PRISM-002 | Rejected | Unrelated deliverable |
| PRISM-003 | Revision needed | Queue starter missing required behavior |
| PRISM-004 | Rejected | Evaluator-directed instruction flagged |
| PRISM-005 | Awaiting audit | Reviewer walkthrough |

Stable StudioNet 61999 contract: `0xecf46A9267770d6c637a78fbB57C995a3E7D1ADA`.

[Release manifest](deployment.json) · [Receipts and readbacks](evidence/acceptance.json) · [Read-only verification](evidence/independent-verification.txt)

The verifier recalculates all seven aggregate metrics from five latest-final records and compares them with both get_stats() and the acceptance journal. Historical records, including earlier failures and browser verification, remain in [evidence/history](evidence/history/). Earlier contracts remain accessible at the addresses in their archived manifests. The current app uses the release recorded in the manifest.
