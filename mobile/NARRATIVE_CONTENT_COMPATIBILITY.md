# B2 authored-content compatibility

This policy implements the catalog/replay portion of GS-NARR-001. It covers the
existing B2 preview receipts, not new activities or production save migration.

## Immutable version binding

The persisted receipt `content_version` **m1a-demo-v1** is permanently bound to
the authored catalog **b2-novel-v1**. Retain that catalog's text, variant order,
eligibility and substitution rules when adding future catalogs. Existing v1
receipts must never select a newer catalog merely because the app was upgraded.
The catalog and its nested records are frozen at runtime. Compatibility tests
also pin the legacy prose, so an accidental source edit fails verification.

Each supported presentation exposes a stable catalog version, variant identity
and receipt provenance. Selection depends only on the committed receipt, including
its actor-visible revision. Reading time, local preferences, current world state
and creation drafts cannot select another historical variant. Only the validated
arrival location label is substituted; prose does not resolve effects.

The existing string renderer delegates to this selection, so native gameplay
uses the version binding without changing the player-session or storage API.
Presentation metadata is reproducible from the persisted receipt; it is **not**
a separately committed presentation record. No receipt, database version, hash,
save slot or authority contract is rewritten by this change.

## Unsupported content

Unrecognized receipt versions, outcomes or additional consequences retain the
validated canonical text and are explicitly marked unsupported. They must not
receive an invented catalog/variant identity, or lose material consequences to
a generic success message. This remains a preview fallback: diagnostic-style
text is not accepted as production prose.

New gameplay requires reviewed domain outcomes and authored coverage before
activation. A future independently persisted presentation format must define
atomic commit, receipt binding, migration and replay compatibility before it is
used. It must preserve historical records and reject unavailable versions rather
than silently reinterpret them.

## Verification

Run `node --test mobile/check_b2_novel.mjs mobile/check_preview_store.mjs` for
catalog compatibility, real gateway behavior and SQLite close/reopen evidence.
Run the native workflow suite and `npm run bundle:android` after integration.
These checks do not establish Android device reading quality or full-game
completion.
