# PrismFlow

PrismFlow records acceptance decisions for open-source and grant milestones. A sponsor fixes a rubric and attaches GitHub Raw deliverables pinned to full commit hashes. GenLayer validators independently fetch those files, compare exact SHA-256 snapshots and independently classify requirement coverage. An agreed, finalized verdict becomes an immutable audit record.

## Why GenLayer

Two parties can verify that a source hash matches while disagreeing on whether the source satisfies a written specification. PrismFlow uses custom equivalence to require agreement on the verdict, evidence-coverage bands and injection flag, then validate a verbatim evidence quote. No single project operator or private AI API can publish a unilateral verdict. The frontend reads latest-final state and waits for execution success and majority consensus before confirming a write.

Four optical bands visualize coverage of the supplied requirements and evidence. Their values come from the verified categorical assessment. The fifth optical beam represents the completed consensus gate. It is not a vote percentage. Gold wax and particles represent acceptance. Budget notes are display-only and the contract handles no escrow or payout. The audit does not execute submitted code, guarantee its safety or inspect files beyond the attached evidence. Fetch errors and unresolved consensus leave the milestone pending. To submit a revision, register a new milestone pinned to its new commit.

## Run locally

```sh
npm ci
npm ci --prefix frontend
npm run build --prefix frontend
npm run dev --prefix frontend
genvm-lint check contracts/prismflow_escrow.py --json
```

Open the link printed by Vite. For writes use a wallet on Stable StudioNet (61999) with faucet-funded test GEN. Read-only inspection needs no wallet. Use GitHub Raw URLs with full 40-character commit hashes and text files up to 24 KB.

The [contract](contracts/prismflow_escrow.py) retains its original method names. The state keys `ESCROWED` and `RELEASED` mean awaiting audit and approved. The remaining verdicts are `REVISION_NEEDED` and `REJECTED`. See [evidence](evidence/) for schema, lint and execution records. CLI transaction scripts use a local test signer and deliberate StudioNet opt-in.

[Open the live PrismFlow app](https://gqzy1.github.io/prismflow-genlayer/). For browser testing without an extension, create a temporary test wallet from the wallet panel. Its key stays in memory and disappears when the page reloads. To verify the published release and replay its recorded transactions without writing to the chain, run `node --import tsx scripts/verify.ts`.

## Live acceptance

| Milestone | Final state | How to inspect |
| --- | --- | --- |
| PRISM-001 | Approved | Complete source and runnable checks. Open the dossier for the verdict, excerpt and evidence digest. |
| PRISM-002 | Rejected | The submitted document is unrelated to the queue specification. This demonstrates requirement rejection. |
| PRISM-003 | Awaiting audit | Remains open for a reviewer to trigger the real audit with a StudioNet test wallet. |
| PRISM-004 | Approved | Created and audited through the published frontend using a separate browser session wallet. |

[Release manifest](deployment.json) · [CLI receipts and readbacks](evidence/acceptance.json) · [Browser receipts and readback](evidence/browser.json)

A successful audit transaction can record a rejected milestone. The receipt confirms successful execution and consensus, while the dossier displays the decision. Historical failures are recorded in [evidence/history](evidence/history/) and are excluded from these four final-release examples.
