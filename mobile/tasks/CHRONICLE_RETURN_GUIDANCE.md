# GS-QUEST-001 — Chronicle return guidance candidate

Base: build/godseed-owner-playtest-027 @ 8a85d21b35a32fbf9fafa2b255b96cc13e626794. Reservation: coordination PR #108 comment 7346232428. Branch: work/godseed-chronicle-return-guidance.

The current optional observation objective persists when the player leaves the lobby, but its phone action is unavailable until they reach the lobby manually. Extend the existing nonmutating Chronicle selection adapter to stage only current authorized B2 movement: TRAVEL toward the landing/lobby from the known stationary anchors, or RESUME on an existing paused leg. If traveling away, the actual resume destination is shown; the player may finish that leg and then follow the route back. Continue remains the only commit action. No route invention, teleportation, new rewards, deadline, schema, NPC state, save or runtime AI. Unknown locations, inconsistent labels, stale revisions, duplicates, busy/pending state and completed objectives fail closed.

Changed paths: mobile/chronicle_actions.mjs, mobile/check_chronicle_return.mjs, tools/check_b2_observation_objective.mjs, this handoff. Existing PhonePanel and session staging callback already consume this adapter; no UI entrypoint edit needed. Existing gateway source and location catalog checked at exact base. Recent health/training/narrative/storage PR files checked for overlap.

Native Node v22.16.0: six standalone selection tests passed locally using exact authored source and test bytes (Git blob IDs 5c80b33b6de2210462d2be36fae4739dd290a348 and 17662d0b679a5a5020fae05c22d27f7fbd6406db). Actual gateway regression added, not executed locally because direct GitHub clone/network unavailable in native environment. Full native/SQLite suite, Expo build, APK, physical A54 NOT RUN. No claim of feature integration into shared APK. Independent 04/01 review and native gateway tests required before merge. Next: execute gateway suite against candidate and then integrate into reviewed compatible Android batch. Persistent timed quest lifecycle remains separate and incomplete; no approved canonical story assumed.


## CURRENT — entrance expansion concordance (2026-12-12 AST)

Reservation #108 7659714610. Exact review base 9cd368d456aae639bbdbbeea63d10285b53e8419 includes the owner-ban singleton ability input and combined entrance adoption, not the designated APK. The older 2026-11-30 phone UI is historical: use Menu > Journal under current text-only design, no phone launcher/artwork restoration or age-based eligibility.

**Observed implementation mismatch:** actual gateway 48f63002 produces a revision-bound RESUME with label from graph.location(t.to).name. Existing entrance runner confirms the lobby-to-entrance route has 3+3+2s legs; existing Chronicle adapter 8b341d9a accepts stationary Building entrance RETURN toward lobby but its paused-route allowlist omits "Resume toward Building entrance". The previously reviewed return guidance explicitly allows finishing an outward committed leg before returning. This is an actual source mismatch, reproduced with constructed current scoped view, not an observed device incident. Current journal still offers optional observation after lobby arrival and before LOOK.

**Change:** add exactly one existing authored destination to the observation return allowlist. Continue remains the sole commit; no invented route, teleport, forced time, new choice, gateway edit or changed quest lifecycle. Unknown, stale, duplicate and pending cases remain denied. Keep the player free to ignore the objective.

**Verification:** exact source/test/entrance-runner commit a083b48015788aa69ad1f92bbe728f848932b2b9, three exact readbacks (083db9ff, 21eb345e, 36e788f3). Existing standalone runner plus entrance assertions executed with actual adapter in V8, test/assert/ESM adapted, constructed current view/session: baseline 5/7 groups (two fail on omitted entrance destination), corrected 7/7 groups, 43 assertion calls. Verified actual gateway dynamic resume label anchor. Existing real gateway entrance runner now stages both outward RESUME steps and all three return steps through Chronicle and checks no mutation before Continue; native command node --test tools/check_entrance_adoption.mjs NOT RUN here. No actual gateway, SQLite, React, Android or APK acceptance claimed for this change. Do not rerun the unchanged mixed performance test solely for this correction.

```mermaid
flowchart LR
 A[Lobby: defer observation] --> B[Authorized outward TRAVEL]
 B --> C[Paused journey: RESUME entrance]
 C --> D[Entrance: RETURN toward lobby]
 D --> E[Paused journey: RESUME lobby]
 E --> F[LOOK completes objective]
```

**Self-prompt v7.6:** do not return to another pure timed-appointment prototype. That task's corrected consent projection 02e3afe7 is awaiting actual gateway contract review; consult CHAPTERS_AND_QUEST_JOURNAL.md and live #108. Current entrance return correction can be adopted with a compatible reviewed successor, never force a rebuild solely for this. Preserve the single APK lane, owner ban on Echo Census, hold unadmitted abilities, 50 useful executable core requirement, text-only age-free/no runtime AI. Next player capability: identify reviewed real treatment/custody or news/public-event authority. Health contract #250 and actual H1 stage lack admitted treatment and compatible consumable; generic purchased supply is not medicine. News design NARRATIVE_VARIATION.md requires actual scoped event/report source and no hidden facts; do not fabricate articles or ship an empty system as completed. If those authority gates are pending, pursue an independently reviewed integration task, not another disconnected prototype or repeated audit. Record exact new evidence and revise decisions only with evidence. Rollback omit three narrow source/test changes and this note. No main/peer ref, existing save, build, emulator, or selected release changed.
