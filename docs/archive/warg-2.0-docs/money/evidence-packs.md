# Evidence packs

One PDF per exception for finance and auditors.

## What is in a pack

- The decision: action, agent, status and reason.
- The approval chain, step by step.
- The policy version in force.
- The system record: reference, amounts and recipients.
- The resolution, and the record hash.

## Downloading

Open an exception and choose **Download evidence pack**.

## Who it is for

A pack answers one audit sample without giving the auditor access to anything else: one exception, one PDF, in `warg-evidence-<decision id>.pdf`. Use an [auditor link](https://trywarg.com/docs/audits/auditor-links) when they need the whole month.

## How to check a pack

The pack carries the record hash for its decision. Anyone holding an export of the record can [recompute that hash](https://trywarg.com/docs/api/record) and confirm that the PDF describes what was recorded.

## What the first page shows

Three figures an auditor reads first: what Warg approved, what the system paid, and whether the exception is explained or open. The file is named `warg-evidence-<decision id>.pdf`, so a sample stays matched to its decision.
