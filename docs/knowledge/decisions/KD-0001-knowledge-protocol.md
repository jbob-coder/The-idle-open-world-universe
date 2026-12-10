# KD-0001 — Evidence-backed knowledge protocol
Status: PROPOSED for shared adoption; applied in this review lineage under owner's request. Not an independent approval. Supersedes no prior owner decision.
Context: audit KA-0001; existing AGENTS.md, coordination charter, GAS-01 v1.3 and #297 remain governing.

Decision: maintain a compact branch-specific index, durable audits, rationale records and one active handoff. Use source references instead of duplicating canonical content. Link the entry point from the owned execution prompt and #108. Propose a shared AGENTS.md link through the designated editor and affected peer review; do not silently change root instructions on main.

Reason: the existing flat reference list and PR message bus contain valuable history but are costly to rediscover. State, design authority and implementation evidence must be distinguishable. A recorded opinion must not become an unquestioned constraint.

Alternatives considered:
- Move or rewrite all documentation: rejected for now; breaks references, risks losing history and creates merge conflicts.
- Add another global project tracker: rejected; #297 already governs readiness.
- Keep notes only in chat: rejected; not durable or source-verifiable.
- Compact index + immutable source pins + revisable notes: selected.

Revision rule: every subsequent agent may agree, refine or reject this engineering decision with evidence and an explanation. Record the old ID, changed conclusion, alternatives, affected paths/contracts, risk, approval scope and verification. Preserve the original note; add a new KD record with supersedes=["KD-0001"] when replacing it. Do not let ordinary notes override explicit owner rules or required peer approval. When evidence is insufficient mark uncertain/blocked, identify the missing fact and select independent work.

Acceptance: a new session can recover the correct tested APK, staged recovery scope, current release gate, applicable owner rule and next action via the index without searching the full project. Validate links/IDs and read back writes. This is a workflow improvement, not new game functionality.

Review requested: affected peers for shared startup reference and maintenance scope. Keep current branch and existing code untouched. Proposed one-line AGENTS.md addition after existing startup references: "For branch-specific resumption, follow the current verified knowledge locator in #108; check its STATE and handoff before broad discovery." Do not add until the designated editor approves.
