# Active B2 narrative replay policy

The owner-playtest renderer's public interfaces remain `novelPassage(segment)`
and `resolveNovelPassage(segment)`. Retain their existing string/result shapes
and variant identities, including zero-based `wait.0` and `progress.0` IDs.
The committed string content version `m1a-demo-v1` selects `b2-novel-v1`.
Non-string or unknown versions use canonical fallback without catalog identity.

Historical rendering derives from committed receipt bytes, including the
actor-visible revision, scoped observations and attributed response. UI reading
time, draft profile and cached segment metadata cannot change its selection.
Keep existing prose and variant ordering stable when adding future catalogs.
Content/version migration requires separate review; neither derived metadata nor
a new test constitutes an independently persisted presentation record.

Preserve active RETURN, observation, greeting, conversation, name/contact and
message behavior. Do not replace this renderer with the older narrow B2 catalog
or change IDs to another candidate's conventions during conflict resolution.
Unknown effects retain canonical text so material consequences are not lost.
That diagnostic-style fallback still needs production content coverage.

`mobile/check_b2_novel.mjs` pins legacy movement/wait/arrival text and IDs across
revision cycles and return travel. `mobile/check_novel_catalog.mjs` covers scoped
observations/replies. `mobile/check_preview_store.mjs` verifies actual normal
SQLite v1/v2 close/reopen, unchanged passage metadata, checkpoint bytes, database
file bytes and schema versions. The native workflow includes these checks.

These guarantees do not change world authority, advance time, add outcomes or
grant permissions. A successful Android JavaScript export does not establish
APK or physical-device acceptance.
