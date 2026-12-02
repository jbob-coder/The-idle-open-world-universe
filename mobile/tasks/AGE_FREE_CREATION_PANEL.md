# Age-free character creation panel candidate

This branch adds a presentation point for profile V2 on the exact #274 migration base. It uses the same name, alias, background, allocation and alignment validation as the old flow, skips the age step and review row entirely in the age-free panel, and returns an exact age-free profile only after valid review. It preserves the old component behavior for the current app. No randomization, starting-stat grants, new narrative facts, or save mutations.

## Wiring boundary

Use `newAgeFreeDraft()` for a new draft and `AgeFreeCharacterCreation({ ..., onProfile })` only from an independently reviewed age-free preview host. The callback returns a validated profile V2. Do not send it to `openNativePreview` / legacy `openPreviewStore`: the old writer only accepts profile V1. The app entrypoint, current save writer, legacy status view and existing saves are unchanged. The candidate is not production-connected and is not release approval.

Next, finish the age-free world/NPC contract, real old-host fencing, and version-3 save writer/journal. Then adopt the new panel from the actual app host, update status/profile presentation and starting-attribute policy, and run fresh-create, migrated-open, missing-profile completion and ordinary reopen on Android. Keep prior saves intact. Do not ship a build containing the legacy age prompt or age-derived values under the owner's age-free requirement.

## Verification

The three new native tests fail before the adapter is added. The new tests plus legacy creation, profile conversion and atomic migration pass on Node v24.22.3 (28/28). Run:

```sh
node --experimental-sqlite --test mobile/check_age_free_creation.mjs mobile/check_character_draft.mjs mobile/check_age_free_profile_candidate.mjs mobile/check_atomic_profile_migration_candidate.mjs
```

This is input and storage-boundary evidence, not a rendered Android test.
