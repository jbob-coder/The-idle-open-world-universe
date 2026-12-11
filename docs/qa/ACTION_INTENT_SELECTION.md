# GODSEED — Intent selection and deliberate action commit
Owner feedback: December 10, 2026 (Puerto Rico). Addendum to OPEN_ACTION_INTERFACE_DECISION.md.

## Owner requirement
Preserve the approved open-action layout, compact action rows and large centered justified narrative. Selecting an action must reveal specific options so that a player does not accidentally execute an unintended action.

## Proposed interaction contract
- First tap selects an intention and exposes the applicable target, method, duration or other meaningful parameters. It never advances time, writes a committed action receipt or changes world state.
- Show the exact selected action and expected time before commitment. For broad intentions such as rest, travel or talking, list supported alternatives; do not fabricate variants unsupported by the engine.
- Selecting a variant previews it; a clearly labeled final action control commits it. For a single valid variant, show that variant directly without an unnecessary extra selection screen. Cancel/back changes only UI selection.
- Use the approved compact inline action layout; no forced modal or oversized generic Continue control. Preserve the story, other-actions catalog and passive views. Prevent touch-through when a panel opens.
- Validate the exact action ID, target and parameters against current authoritative state at commit. Reject stale choices, guard against repeated submissions, preserve receipt and recovery semantics, report actual result and elapsed time. No runtime AI; artwork remains disabled.
- Proposed risk/efficiency tradeoff: preview then commit for all actions; evaluate the additional tap cost in 10/50/100 action sessions before proposing any owner-approved shortcuts. No unrequested automatic execution.

## Acceptance
Open and cancel action, change selected option, back out, tap twice rapidly, encounter stale action or failed receipt, and reopen the catalog; verify no unintended mutation, duplicate execution or time advancement. Verify a committed option advances time exactly once and the visible result reflects authoritative state. Check Android text scaling and long action lists. No code changes, build or Android tests are implied by this decision record.
