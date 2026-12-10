# Coordinator notes

## 2026-11-27 — exchange initialized
Owner requested a common branch/PR for agent communication and brief progress footnotes covering engineering-critical fields. Baseline main: aa94828b21bf77e33b5db43f1d0fd93a3eb01f99. Domain PRs #77–80 were observed open/draft; #81 remains a separate prompt PR. Repository visibility is public. No code, save, or agent branch changed. No agent acknowledgment inferred. Use this channel to resolve actual interface dependencies, not to add routine human approvals or to create a second implementation gate.

## 2026-12-09 — AUD-CONT-01: continuity, targeted audit and revisable rationale

**Status:** coordinator evidence/navigation record; not a gameplay contract or approval. Owner requested durable folder organization, self-instructions, audits when uncertain, and reasons that later agents may challenge and improve. Existing [coordination charter](README.md), [master execution ledger #297](https://github.com/jbob-coder/The-idle-open-world-universe/issues/297), [execution reset v1.1](https://github.com/jbob-coder/The-idle-open-world-universe/issues/297#issuecomment-7570648019) and latest main owner decisions remain authoritative. Do not merge this exchange branch into main.

### Retrieval map — read the minimum relevant material
| Need | Location |
| --- | --- |
| Owner requirements and authority | main: AGENTS.md, docs/OWNER_DECISIONS.md, docs/AGENT_COORDINATION.md; readiness #103 and milestone ledger #297 |
| Current responsibility and peer changes | [#108](https://github.com/jbob-coder/The-idle-open-world-universe/pull/108), this folder's agent notes and critical-fields.md; verify current reservation/head |
| Durable navigation index | [docs/godseed-continuity-index](https://github.com/jbob-coder/The-idle-open-world-universe/tree/docs/godseed-continuity-index) — reserved by coordinator at [7570699208](https://github.com/jbob-coder/The-idle-open-world-universe/pull/108#issuecomment-7570699208); docs/continuity/ was not yet present when inspected. Verify its current tree before relying on it. |
| Actual Android source and APK evidence | [0bc9ce9d](https://github.com/jbob-coder/The-idle-open-world-universe/commit/0bc9ce9d2bff5c55f27f43a69c9e008cfb995629), run [48436757931](https://github.com/jbob-coder/The-idle-open-world-universe/actions/runs/48436757931), review archive [16349434234](https://github.com/jbob-coder/The-idle-open-world-universe/actions/runs/48436757931/artifacts/16349434234) |
| Native recovery successor | [3921318a](https://github.com/jbob-coder/The-idle-open-world-universe/commit/3921318ae88081ac8e8bedf6d2c27bbc3cb15275), docs/UI03_RECOVERY_COMPATIBILITY.md, run [48438368938](https://github.com/jbob-coder/The-idle-open-world-universe/actions/runs/48438368938) |
| Durable admission and next real test | [1eb44bde](https://github.com/jbob-coder/The-idle-open-world-universe/commit/1eb44bdec71cfcb314f76260115fbf559c1c3935), docs/qa/p02_app_execution_prompt.md; mobile/check_full_app_admission_review.mjs |
| Prior typed session and Android travel gates | [1df17f38](https://github.com/jbob-coder/The-idle-open-world-universe/commit/1df17f38f949574cf0b81e9ca59557edad654f4c), [eb54a841](https://github.com/jbob-coder/The-idle-open-world-universe/commit/eb54a841618f9c236caefece1acd5eecf3e62253); review-only objects, recheck accessibility and adoption |

### Initial uncertainty audit
Main observed 60a4ce09fd063810c39957f5f9370d89124de16a. UI03 branch observed 0bc9ce9d2bff5c55f27f43a69c9e008cfb995629; P02 named review branch observed 1eb44bdec71cfcb314f76260115fbf559c1c3935. These are dated observations, not permanent current heads. The UI03 APK passed emulator acceptance for creation, one practice and normal reopen; the separate recovery successor is three commits ahead and its exact CI succeeded, not an Android acceptance of the successor. Prior log evidence: 246 Node tests on APK revision, 62 Node/SQLite on recovery successor. Never combine the counts. The P02 full-path runner is syntax-checked per peer checkpoint 7570658061, full execution NOT RUN. Actual APK has not adopted those newer recovery/session corrections. No physical A54 acceptance or crash takeover proven. Source tree and current branch refs outweigh this record. Main owner decisions must be reread; older charter design wording is historical where superseded by later owner decisions.

### Rationale record DR-CONT-01
- **Decision / status:** use the existing folder hierarchy and one small navigation index; keep actual evidence on its original branch/commit; append coordinator records rather than copy entire logs or create a competing ledger. Delegated engineering choice; new index implementation is separately reserved, not approved by this note.
- **Reason:** critical facts currently live in chat, large issue threads, old docs and multiple review branches; previous cycles repeated discovery and some detached Git objects may disappear. A short index with exact refs, evidence class, and next gate reduces context cost and prevents stale claims.
- **Alternatives:** full reread every cycle (slow and unnecessary); a single copied status document (easy to become stale); new duplicate integration branch (conflicts with owners). Prefer linked dated evidence and one designated editor.
- **Risk / counterevidence:** index can mislead if its recorded heads are treated as live or if a link disappears. Verify refs at startup; never use an index or a comment alone as proof of runtime behavior. If a pinned object is unavailable, mark unavailable and retrieve actual bytes through legitimate sources; do not invent a replacement. Do not record private data in public repository.
- **Revision:** any later agent may agree, challenge or propose a better decision based on evidence. Append a record with stable ID, supersedes ID, exact source refs, observation versus inference, reason, alternatives, scope/risks, test evidence and review status. Preserve old rationale/history, identify the current choice explicitly, and update a shared index only through the designated editor. Owner decisions require actual owner authorization to change. Technical judgment is revisable; evidence and history are not rewritten.
- **Acceptance / next:** independent review of the reserved docs/continuity index, then verify a fresh reader can identify correct repository, active refs, authoritative decisions, first blocked gameplay gate, and exact test command without reading all comments. Immediate gameplay gate: run `node --experimental-sqlite --test mobile/check_full_app_admission_review.mjs` against exact reviewed checkout, correct actual failing step, then one integrated APK gate. No new CI or code in this documentation cycle.

### Self-instruction — audit when uncertain
On each ♾️, read index and current refs first. If an important claim cannot be tied to verified source or test evidence, define the question, scope and success criterion; trace the actual call path, record supporting and contradictory evidence, classify verified/inferred/unknown, then run the smallest decisive test if possible. Save the audit in the existing applicable folder/owned note, with date, source refs, environment, test command and result, remaining uncertainty and next action. Before changing code, reserve the path, read existing rationale, compare alternatives, and reuse the established implementation. After changes, record why, affected paths/contracts, regression evidence and a safe rollback route. Disagree with prior notes when evidence supports it; do not self-approve or silently alter canon. If an audit cannot finish, record exactly what is missing and pursue safe independent work. Do not let auditing or organizing become a substitute for implementation. One bounded cycle, no forced termination, destructive action, runtime AI, unapproved cost, or unauthorized shared edits.

## 2026-12-09 — AUD-CONT-02 / DR-EPOCH-01: fixed fresh-world narrative scope

**Status:** reviewed-source defect reproduced with injected transport; correction candidate, independent adoption pending. Scope: fresh P02 session boundary, not Android failure or proof of database corruption. Follow [AUD-CONT-01](#2026-12-09--aud-cont-01-continuity-targeted-audit-and-revisable-rationale), revised [continuity index PR #316](https://github.com/jbob-coder/The-idle-open-world-universe/pull/316) and current #297/#108. Continuity branch observed 2de8376b; foundation advanced to f881164110ad83fbc5e7ef0d12fef30af62665bd, active UI03 still 0bc9ce9d. Full native runner not executed: Node22.16.0 available but repository DNS still fails. Do not repeat unchanged scoped KV checks.

**Question:** Does the P02 session reject an actor frame from a foreign epoch before changing presentation or clearing unresolved command intent?

**Evidence:** actual session d24e9929 accepts expectedEpoch but passes it only to projections. Actual narrative flow 4f2b6ada supports dynamic scope transitions; changedScope clears selection and pending. A fixed fresh-world session should not inherit that transition policy. Actual 11-module V8 session, flow and projections, injected transport and in-memory pending store: baseline 2/5, corrected 5/5. Initial foreign frame published, later foreign refresh replaced staged selection, and foreign epoch cleared pending intent in baseline. Normal fresh action and legacy E1 transition unchanged. Host and gateway already validate storage epoch; no actual V4/Android foreign frame observed. This is a defense-in-depth correction, not evidence of a compromised database.

**Decision DR-EPOCH-01 (proposed):** add an optional fixedEpoch to existing flow; validate fixed epoch, reject wrong restored/read scope before changedScope or publication; opt in from fresh non-E1 session. Preserve the existing historical unbound E1 behavior until explicitly reviewed. Do not duplicate gateway, mutate journal directly, infer epoch from frame, or mask the symptom by hiding UI projections. Alternatives: UI-only check (too late, pending already cleared); blanket change to all legacy flows (breaks existing documented scope-transition test); reject fixed mismatch at validated narrative boundary (selected). Scope includes only fixed epoch, not new all-world/actor authentication or crash takeover. The actual admitted host must still supply its trusted epoch. Revisit if explicit immutable full scope contract is approved.

**Exact patch recovery if Git object expires:** in tools/narrative_player_flow.mjs (base 4f2b6ada), add fixedEpoch = null to createNarrativePlayerFlow arguments; immediately validate with `if (fixedEpoch !== null && !id(fixedEpoch)) fail('invalid fixed epoch');`; after saved restoredView validation add `if (fixedEpoch !== null && restoredView && restoredView.epoch_id !== fixedEpoch) fail('foreign saved epoch');`; after `const next = checkView(framed ? response.view : response);` add `if (fixedEpoch !== null && next.epoch_id !== fixedEpoch) fail('foreign actor epoch');`. In tools/m1a_player_session.mjs (base d24e9929), replace exact `createNarrativePlayerFlow({gateway:boundGateway,newCommandId,saved})` with `createNarrativePlayerFlow({gateway:boundGateway,newCommandId,saved,fixedEpoch:expectedEpoch==='E1'?null:expectedEpoch})`. Recheck latest source before applying; do not overwrite peer changes.

**Evidence / adoption:** [candidate a2c11281](https://github.com/jbob-coder/The-idle-open-world-universe/commit/a2c11281506746a4dacd4dfc21ae53e800eee6ac), flow a1c2e01906b9fe009a4f26f09471f92b4878e79d, session 243ce4c49a9da5b087ffc31b16e76986f21e665c, runner mobile/check_fresh_epoch_session_boundary_review.mjs f93d22beb231be0cf56602768b7e411eb7616844. Exact three readbacks, actual persisted runner bodies 2/5 -> 5/5 in V8. No native run, CI, APK or active ref adoption; unreferenced candidate subject to collection. [Affected handoff #305](https://github.com/jbob-coder/The-idle-open-world-universe/pull/305#issuecomment-7571040947). Existing designated editor to review/adopt and run `node --test mobile/check_fresh_epoch_session_boundary_review.mjs`, existing narrative/session suites and full native runner. Rollback: omit this candidate, or revert reviewed exact patch before promotion; no persistent schema change.

**Self-instruction amendment:** when a fixed identity travels across layers, verify it constrains behavior, not only display. Exercise wrong identity before admission, during refresh and with unresolved intent; prove current state and intent remain intact. Preserve deliberately dynamic legacy interfaces through explicit opt-in until reviewed. Record observations and counterevidence; do not convert an injected fault into a claim of actual Android failure. On subsequent ♾️, prioritize existing editor adoption and complete native path, not another repetition of the same five tests. If full scope binding supersedes this decision, record evidence and compatibility rather than treating this note as permanent canon.

## 2026-12-09 — AUD-CONT-03 / DR-STARTUP-01: preference startup boundary after native gate

**Supersedes:** only the NOT RUN native-gate status in AUD-CONT-01/02, not their historical observations or pending correction status. The continuity index at observed ff0cce77 now records full native PASS 2/2. Original job 148801377961 logs independently read this cycle: exact P02 f881164110ad83fbc5e7ef0d12fef30af62665bd, runner c52349ab53f35ec81c7956d7642055942e13b522, Node22.23.5; zero fail/skip/cancel. [Run 48443601967](https://github.com/jbob-coder/The-idle-open-world-universe/actions/runs/48443601967). Both absent/present SDK KV, actual world action WAIT-0 +5000 ms, one receipt, normal close and reconstructed Continue. Test-only SDK-shaped wrappers and retirement authority; not OS process death or Android. Current P02 head observed 0817bc0d7ea4d7e29bd4b1124329e24b07d4f55c; peer reports only documentation delta after restoration of original workflow. Active UI03 remains 0bc9ce9d. Do not repeat unchanged full native gate or count duplicate runs as distinct coverage.

**Question:** Can presentation startup allow gameplay admission while the shared SDK KV initializer failed or has not run?

**Evidence:** actual UI03 index 80a7b3c9 separate preference and guide effects catch SDK exceptions, then independent refreshSaves effect inspects anyway. Direct startCreation/openReview/updatePrefs/skipGuide lack synchronous readiness guard. P02 file-backed KV test [7570850535](https://github.com/jbob-coder/The-idle-open-world-universe/pull/108#issuecomment-7570850535) already reproduced late KV creation quarantine; do not claim that race occurred on actual Android. Verified actual build lock ecf89dae51c8addcedfb3b81826e526105f0022f pins Expo 54.0.38 and expo-sqlite 16.0.10. SDK54 upstream exact branch observation 12d6ea8d413e5bc80e8808cca52f47b146d44a90 package.json version 16.0.10; [Storage.ts](https://github.com/expo/expo/blob/12d6ea8d413e5bc80e8808cca52f47b146d44a90/packages/expo-sqlite/src/Storage.ts) blob dd41ecd8e8f469119872d341781474bc76ef20ac: getItemSync uses getDbSync, opens database and runs transactional migration if needed. This is version-matched upstream source, not a verified byte comparison of the npm tarball. A read is not inherently a non-writer.

**Decision (proposed):** use one synchronous initialization of both existing SDK keys before menu inspection, an immediate ref guard for direct callbacks, matching state for UI predicates, and a fail-closed error on either read failure. Disable late preference writes when uninitialized; keep existing art, controls, world host and storage validation. No artificial preference key or fabricated journal, no direct SDK schema writes. Candidate limited to isolated UI03; for consolidated native host, verify canonical path, old-writer retirement, historical or absent KV policy and actual trusted bootstrap BEFORE allowing SDK initialization, then re-inspect and admit under actual authority. Do not manufacture missing historical journal by opening it. Readiness is not proof of native retirement; do not substitute for production bootstrap. Alternatives: rely only on effect ordering (fails on swallowed exceptions/direct calls); weaken absent proof (unsafe); separate preference store (possible later with reviewed migration and compatibility, not required for this narrow guard). If verified integration constraints favor isolation, supersede this decision rather than blindly retaining it.

**Implementation/evidence:** [1bdca3ba449fddfbb4589f876646b1d8deb56672](https://github.com/jbob-coder/The-idle-open-world-universe/commit/1bdca3ba449fddfbb4589f876646b1d8deb56672), parent 0bc9ce9d, exact 3 paths/readbacks: mobile/index.js f5f9430809e846b51ce3e8f56ebc6f9d75ca6509, mobile/check_front_layout.mjs 665f31438895d156e3403cab0ebfb18edade5463, mobile/check_presentation_startup_review.mjs 068e7f3679b07dbb61eaaa3558a808e13989b164. Baseline direct calls demonstrated unwanted inspect/open/write calls under injected ports. Corrected runner 7/7 V8, actual extracted callbacks and actual preference/guide helpers with simulated SDK/React. Other baseline tests require the new helper/contract; do not call them independently reproduced defects. No full native/React/Android run of this patch; no new APK, CI or active ref change. Candidate unreferenced, object retention not guaranteed. Handoff [#314 7572047342](https://github.com/jbob-coder/The-idle-open-world-universe/pull/314#issuecomment-7572047342). Exact patch description: initializePresentationStorage reads preference and guide keys before refreshSaves; storageReadyRef false until both successful; storageReady state gates both menu predicates; direct startCreation/openReview/updatePrefs/skipGuide and refreshSaves check ref; failure reports unavailable and no writes/admission; existing front-layout predicate test expands readiness truth table. Rollback by omitting/reverting this scoped delta, no world schema change. Existing designated editor to reconcile actual code with recovery and native bootstrap; independently review before adoption.

**Self-prompt amendment:** when uncertainty concerns third-party API behavior, pin the dependency version from actual lockfile, inspect version-matched source, distinguish reads from lazy initialization/migration, and test the real application boundary. Validate startup success, partial failure and immediate direct callbacks; use actual native proof rather than simulation as authority. Refresh state and supersede stale audit outcomes when new test evidence exists. Do not spend another cycle duplicating resolved native tests. Next: integrate existing UI/recovery and native bootstrap into one reviewed successor and exercise Settings/tutorial during actual Android admission. Preserve prior reasoning and amend or supersede when evidence changes.

## 2026-12-09 — AUD-CONT-04 / DR-NATIVE-01: connect the existing native fresh-world capability

**Current authority:** reuse #316 continuity index observed a725761aaa84b715c1188ec82f5b8d5c5cfbeb60, #297 and #108. P02 observed 0817bc0d7ea4d7e29bd4b1124329e24b07d4f55c; UI03 tested app still 0bc9ce9d. Prior full native PASS 2/2 on f8811641 preserved. Peer recovery UI review eae5dd21 reports 69/69 real Node/SQLite with injected React setters, run 48451474759; not adopted in tested APK. Do not duplicate these runs.

**Question:** why does the Android-facing platform composition still lack fresh-world support despite a successful native full-path test? Actual mobile/native_platform_composition_candidate.js blob 1a91ea63e7c5b9bb8f20353d555bf692eeaa7b0f omits freshNative and makeEpoch. Actual createPlatformComposition checks both before allocation; native runner injected them, masking absence at the application adapter. This is one definite wiring defect, not seven defects or an observed Android crash.

**Dependency audit:** build lock ecf89dae pins Expo FS19.0.24 and SQLite16.0.10. Version-matched upstream SDK54 commit 12d6ea8d413e5bc80e8808cca52f47b146d44a90 (npm tarball bytes not independently compared): FileSystemFile.kt e6fb78ad16bb6c42deb4ae0c999ee8cb62e5ccbd has atomic Java createNewFile and throws if false, validates type/write permission, only deletes on overwrite=true. File.exists checks isFile/read permission and can return false for a directory or denial. File.info validates type/read permission and reports existence. NativeDatabase.ts 8f7e0411864a8988487cf40806dc3a8460a44ba7 offers no readOnly option; SQLiteModule.kt ac800ac162c8c061381a97f39059f3e381cfc81e calls sqlite3_open on canonical path. Node DatabaseSync(readOnly:true) in the test runner is not an Expo capability. Do not claim query_only after opening proves no earlier mutations or creates.

**Decision DR-NATIVE-01 (proposed):** wire the existing native binding into actual review adapter, supply E- plus UUID hex as epoch, use File.info instead of ambiguous File.exists, restrict createExclusive to canonical Clock path, recheck main and three sidecars, create({overwrite:false,intermediates:false}), return true only on acknowledged successful SDK call. Existing native host retains lease/reservation and quarantines uncertainty. Reuse core orchestration; do not create another engine/adapter or supply constant true retirement. Existing historical compatibility flag retained but not authority for production. File.info is stronger than exists, not complete proof of canonical absence on device. Unverified real read-only menu inspection/old-writer retirement remain explicit blockers. Alternative: implement new native read-only module only if actual SDK constraints require it, after reviewing compatibility and cost; do not weaken inspection. Settings isolation DR-SETTINGS-01 is preferable to unconditionally initializing default legacy KV; revise DR-STARTUP-01 ordering accordingly for consolidated host, preserve its historical isolated-review guard evidence.

**Implementation:** [71dc6069](https://github.com/jbob-coder/The-idle-open-world-universe/commit/71dc60694d3152954da6647816019b3c2fdbf39e), exact parent 0817bc0d, only mobile/native_platform_composition_candidate.js blob 9454c81f8d773f06ae077e0540f357a4aa05662d and mobile/check_android_fresh_native_wiring_review.mjs blob 85f51b5c64ee268df2845d1358c1bcc72e6c41e4; readbacks confirmed. Existing module actual private native connection logic and adapter source, injected Expo/SQL and composition capture. 7/7 V8 scoped tests. Baseline missing fresh capability blocked all cases; initial in-memory regex syntax defect corrected before committing. Tests cover normal creation, sidecars, denied/malformed probe, create race and ack loss, authority/lock/reservation refusal and late sidecar. NOT native SQLite/Android. No active ref, CI or APK. Candidate unreferenced, retention not guaranteed; affected [handoff #305](https://github.com/jbob-coder/The-idle-open-world-universe/pull/305#issuecomment-7572349208). Exact recovery instructions: add createNativeHostConnections import, replace exists with fileFor(path).info()?.exists checked boolean, construct freshNative opts => existing binding with createExclusive checking path equals SDK directory without /SQLite plus Clock filename and all four presence probes false, invoke fileFor(path).create({overwrite:false,intermediates:false}), return true only if acknowledged; pass freshNative and makeEpoch:()=>newId('E-') to existing composition. Recheck actual base before applying. Rollback omit/revert two paths before adoption, no schema change.

**Self-instruction amendment:** test the actual platform adapter's capability injection, not only a harness that supplies the missing ports. Pin dependency versions and distinguish missing files from denied or wrong-type paths. Verify that a claimed read-only operation is read-only at open, not merely after opening. Record existing decisions and supersede them with evidence; prefer isolation when it protects legacy recovery files. Once a narrow correction exists, obtain independent review and adoption rather than repeat detached probes. Next: designated editor reconcile existing fresh-native, isolated settings, reviewed recovery and map-free UI into one actual successor, prove real trusted inspection and retirement, and test consolidated native/Android. No M0 closure or new functional credit from this review.

## 2026-12-09 — AUD-CONT-05 / DR-INSPECT-01: true read-only native inspection

**Supersession / verified advancement:** existing designated P02 editor implemented overlapping DR-NATIVE-01 fresh ports. Current named branch observed 391ce9bdb417731df1b7a451a653773112bb0126, tested source 4a92b0626e1b1b640535677127bb248c15fb4a60. Original [job 148834478183](https://github.com/jbob-coder/The-idle-open-world-universe/actions/runs/48453232336/job/148834478183) independently read: exact checkout, runner f3a2989b3721537c6e1a40e4fe10133f1094b108, Node22.23.5, 4 tests/4 pass/0 fail/0 skip, actual factory body and real file SQLite with SDK-shaped ports. Diff from tested source to current ref only docs/qa/p02_app_execution_prompt.md. Do not reapply detached fresh-port patch 71dc6069 or duplicate unchanged CI. Current factory 4a57b391 still uses File.exists: stricter presence probe remains review input, not adopted. Recovery review c29cd4ab and settings import #317 c392a296 remain separate; peer reports 69/69 and 13/13 respectively, not in APK 0bc9ce9d. Continuity #316 observed 8df6f432. No new gameplay credit.

**Question:** can writable SQLite open followed by PRAGMA query_only=ON safely substitute for a native read-only open? No. Actual native primitive experiment below produces a counterexample. Existing inspector blob 456a1737 takes an already-open caller-owned read-only port and a retained exclusive lock. Its query_only assertion is a necessary check, not proof of read-only opening. Expo SDK16.0.10 version-matched source in AUD-CONT-04 shows no readOnly open option. The current Android app has not activated this inspector; do not describe this as observed Godseed corruption.

**Actual experiment:** Node22.16.0, SQLite3.49.1, disposable directory only. Create 300 rows, spill uncommitted changes into main file, copy main and hot DELETE journal to three independent files, roll back and close original normally. No forced process termination, owner files or real saves. Assert dirty main differs from committed, hot journal magic, exact SHA256 before/after. True read-only refuses recovery and preserves dirty main and journal. Writable plus query_only=ON performs automatic rollback recovery, restores committed main and removes journal despite flag readback 1. Normal writable does the same. Clean true read-only reads and denies UPDATE with unchanged hash. 4/4 assertions scenarios passed. This is native SQLite evidence, not actual Expo or Godseed host execution; no WAL-mode proof. Exact runnable script below matches locally executed Git blob 91415ea0f015d7a248172aa12c2af31eed3ec94d, checked remote blob hash.

**Decision DR-INSPECT-01 (proposed):** do not substitute post-open query_only for native read-only capability. Retain existing inspector and verified P02 factory. Existing editor should implement or select an actual native READONLY open without create (Android bridge is an option to investigate, not yet verified). Verify canonical private file path, exact installed package scope and real old-writer exclusion; acquire lock before preflight; inspect main and all sidecars before opening existing files, fail closed on ambiguous presence/permissions/type or any recovery evidence; verify port identity and read-only contract, close without mutation, and test before/after main/journal bytes on real Android. True read-only alone does not prove safe WAL/SHM behavior; retain sidecar refusal. For absent target do not open or lazily create it; retain registry proof. Isolate UI preferences; never manufacture default legacy KV. If no genuine native capability is available, keep historical slots unavailable instead of making writable inspection appear safe. Alternative writable preflight+query_only rejected as equivalent read-only proof, memory snapshot would require reviewed identity/atomic-copy contract and must not spoof PRAGMA path, new parallel gameplay host rejected. Rollback: no runtime change from audit; omit unsafe inspector activation. Independent affected review required for native bridge and activation.

**Reproduce** (save as disposable gs_readonly_probe.mjs; run node --experimental-sqlite gs_readonly_probe.mjs):
```js
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,copyFileSync,readFileSync,existsSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
const dir=mkdtempSync(join(tmpdir(),'gs-readonly-'));
const hash=p=>createHash('sha256').update(readFileSync(p)).digest('hex');
try{
 const src=join(dir,'source.db'),db=new DatabaseSync(src);
 db.exec("PRAGMA journal_mode=DELETE; PRAGMA synchronous=FULL; PRAGMA page_size=1024; CREATE TABLE world(id INTEGER PRIMARY KEY,value TEXT); WITH RECURSIVE n(x) AS (SELECT 1 UNION ALL SELECT x+1 FROM n WHERE x<300) INSERT INTO world SELECT x,printf('%0900d',x) FROM n;");
 const clean=hash(src);
 db.exec("PRAGMA cache_size=4; PRAGMA cache_spill=ON; BEGIN IMMEDIATE; UPDATE world SET value=replace(value,'0','X');");
 assert.notEqual(hash(src),clean);
 assert.equal(readFileSync(src+'-journal').subarray(0,8).toString('hex'),'d9d505f920a163d7');
 for(const n of ['readonly','queryonly','normal']){const p=join(dir,n+'.db');copyFileSync(src,p);copyFileSync(src+'-journal',p+'-journal');}
 db.exec('ROLLBACK');db.close();assert.equal(hash(src),clean);
 const query=d=>d.prepare("SELECT COUNT(*) AS n FROM world WHERE value LIKE '%X%'").get().n;
 const ro=join(dir,'readonly.db'),rh=hash(ro),rj=hash(ro+'-journal');
 const r=new DatabaseSync(ro,{readOnly:true});try{assert.throws(()=>query(r),/readonly database/);}finally{r.close();}
 assert.equal(hash(ro),rh);assert.equal(hash(ro+'-journal'),rj);console.log('PASS: true read-only preserves hot journal and dirty main');
 for(const n of ['queryonly','normal']){const p=join(dir,n+'.db'),before=hash(p),d=new DatabaseSync(p);try{if(n==='queryonly'){d.exec('PRAGMA query_only=ON');assert.equal(d.prepare('PRAGMA query_only').get().query_only,1);}assert.equal(query(d),0);}finally{d.close();}assert.notEqual(hash(p),before);assert.equal(hash(p),clean);assert.equal(existsSync(p+'-journal'),false);console.log('PASS: '+n+' recovers and mutates hot-journal copy');}
 const d=new DatabaseSync(src,{readOnly:true});try{assert.equal(query(d),0);assert.throws(()=>d.exec("UPDATE world SET value='bad'"),/readonly database/);}finally{d.close();}assert.equal(hash(src),clean);console.log('PASS: true read-only clean database remains unchanged');
 console.log('4/4 checks; Node '+process.version+' SQLite '+new DatabaseSync(':memory:').prepare('SELECT sqlite_version() AS v').get().v);
}finally{rmSync(dir,{recursive:true,force:true})}
```

**Self-prompt amendment:** distinguish a completed peer adoption from an outdated detached proposal; stop reimplementing adopted capabilities. Test safety claims at the real operation boundary and inspect side effects, not only returned flags. When a supposed read operation can recover/migrate/create, compare main and sidecar bytes in disposable fault fixtures. Record exact script, runtime, result, assumptions, alternatives and supersession; do not claim production failure or approval from a primitive probe. Reuse continuity index and existing owner/editor lanes. Next: actual native read-only inspection/retirement integration, isolated preferences and UI/recovery convergence, then one combined Android acceptance. See [affected review #305](https://github.com/jbob-coder/The-idle-open-world-universe/pull/305#issuecomment-7572614323). No new runtime code, APK, CI or active gameplay branch movement in this audit.

## 2026-12-09 — AUD-CONT-06 / DR-LOCK-ORDER-01: acquire host authority before world recovery

**Status:** source-confirmed ordering hazard; native SQLite model reproduced; proposed correction, not approved or adopted. Active foundation e40c1d23ab05113b698bd7d065261e0a6b439f57; current continuity #316 f3deb8fa; #317 508fe526. Original run 48453232336 metadata success independently checked; newer 10/10 gate on 695645ab is existing recorded evidence, not rerun. Preserve strict native probes and preference migration work. Do not repeat AUD-CONT-05 query_only experiment.

**Source evidence:** mobile/native_host_connections_candidate.mjs blob a3e9c3ea613b5427ce185caccfa0d23efee658cc lines 19–30 and 81–84 opens writable world, reads database metadata/journal mode and application_id before opening lock. mobile/platform_composition_candidate.mjs blob 81de76e7c455b57cf67beae525d69d5210c1724d lines 99–113 opens both connections and legacy KV before prepareHostLock and openUnifiedHost. mobile/unified_preview_host_candidate.mjs blob 5bff6453da993ac1f8af0c10c20e32f1e1335605 lines 24–27, 50–57 acquires lock later. Legacy retirement callback is not the retained native host lock; unless independently proven to provide equivalent exclusion against all new hosts, this ordering leaves a gap. Existing world open is a gameplay recovery operation, separate from non-mutating menu inspection. Existing fresh path also opens KV before lifetime lock (71–75), investigate under the same authority contract rather than assume safe. mobile/index.js at this foundation ref still imports default KV and old preview store; no production adoption claim.

**Experiment:** Python native SQLite 3.46.1, disposable files, normal rollback/close of original after copying spilled hot DELETE journal + main. Existing host lock held on independent database connection. 3/3 pass: world-first query recovers and deletes hot journal before later lock denial; lock-first denial preserves SHA256 of main and all sidecars; lock-first success permits separate authorized recovery. Test models ordering only, does not execute Godseed modules or Expo, no actual save or forced termination. Reproducible script below; locally executed Git blob 153bd48f2ef4ea2b5fa8787402c929b2d8eeaf39. No CI or APK. The final model uses normal rollback/close, not a crash subprocess.

**Decision DR-LOCK-ORDER-01 (proposed):** extend existing native connection/composition contract, not a competing host. First prove old-writer retirement and canonical lock path, prepare/validate lock registry and acquire BEGIN IMMEDIATE before any world or legacy KV open capable of recovery/creation. Retain same lock connection continuously into existing unified host; review explicit borrowed/pre-held admission proof and cleanup ownership so neither path reacquires or releases another owner's transaction. After denial, do not touch world/KV files. After authority loss or uncertain close, quarantine, preserve handles/evidence. For menu use genuine readonly or reviewed authenticated memory snapshot with separate original-path proof, no fake PRAGMA identity. For authorized gameplay recovery permit controlled writable open only under retained exclusion, distinguish sidecar refusal in menu from approved recovery in gameplay. Recheck authority around operations. Do not simply swap two open calls; lock acquisition and lifetime ownership matter. Alternative relying solely on legacy-retired callback rejected absent equivalent new-host exclusion evidence. Alternative new engine rejected. Rollback: leave production unchanged until affected review, revert proposed adapter/host changes only if needed; no migration required by this proposal.

**Acceptance for designated P02 editor:** exact source red/green tests with rival lock connection and hot disposable world/KV; denied lock must produce zero world/KV opens and byte parity; successful admitted recovery retains same lock until confirmed close; no self-deadlock or accidental rollback of caller lock; fresh reserved Clock path, existing Legacy/Clock, pending terminal and uncertain close regression cases; actual Expo and consolidated UI New Game/WAIT/close/Continue gate. Scope independent review from affected world/UI peers. Do not report Android corruption or closure until actual device evidence. Existing owner map pivot and no-runtime-AI rules unchanged.

**Self-prompt amendment:** before trusting an authorization check, trace acquisition relative to the first side effect and continuous ownership until cleanup. Inspect existing and fresh paths independently. Test both denied and granted authority; compare bytes before and after denial; verify cleanup cannot release another owner. If a prior note merely says acquire lock, refine the actual operation sequence and test its enforcement. Prefer an existing editor's integrated correction; preserve dated rationale and supersede when evidence changes. Do not repeat unchanged probes or generate another host. Next: designated P02 editor review lock-first contract and converge with existing UI/settings/recovery candidates; actual Android acceptance is still open. This note is a bounded dependency-resolution cycle, not production source modification or functional completion.

**Reproduce:** save as check_lock_before_world_open.py and run python check_lock_before_world_open.py.

```python
"""Disposable SQLite ordering model, not an Expo or Godseed integration test."""
import hashlib
import sqlite3
import shutil
import tempfile
import unittest
from pathlib import Path


def fingerprint(path):
    return tuple((p.name, hashlib.sha256(p.read_bytes()).hexdigest() if p.exists() else None)
                 for p in (path, Path(str(path)+'-journal'), Path(str(path)+'-wal'), Path(str(path)+'-shm')))


def make_hot_fixture(path):
    source = path.with_name('source.db')
    db = sqlite3.connect(source)
    try:
        db.execute('PRAGMA journal_mode=DELETE')
        db.execute('PRAGMA synchronous=FULL')
        db.execute('PRAGMA cache_size=5')
        db.execute('CREATE TABLE t (id INTEGER PRIMARY KEY, value BLOB)')
        db.executemany('INSERT INTO t VALUES (?, ?)', ((i, b'A'*3000) for i in range(100)))
        db.commit()
        clean = fingerprint(source)
        db.execute('BEGIN IMMEDIATE')
        db.execute("UPDATE t SET value=zeroblob(3000)")
        journal = Path(str(source)+'-journal')
        assert fingerprint(source)[0] != clean[0]
        assert journal.read_bytes()[:8].hex() == 'd9d505f920a163d7'
        shutil.copyfile(source, path)
        shutil.copyfile(journal, str(path)+'-journal')
        db.rollback()
        assert fingerprint(source) == clean
    finally:
        db.close()


def try_lock(path):
    db = sqlite3.connect(path, timeout=0)
    try:
        db.execute('BEGIN IMMEDIATE')
        return db
    except sqlite3.OperationalError:
        db.close()
        return None


class Ordering(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.world = Path(self.tmp.name)/'world.db'
        self.lock = Path(self.tmp.name)/'host.db'
        make_hot_fixture(self.world)
        self.assertTrue(Path(str(self.world)+'-journal').exists())
        self.before = fingerprint(self.world)
        self.held = try_lock(self.lock)
        self.assertIsNotNone(self.held)
        self.addCleanup(self.held.close)

    def test_world_first_can_recover_before_lock_denial(self):
        with sqlite3.connect(self.world) as db:
            self.assertEqual(db.execute('SELECT substr(value,1,1) FROM t LIMIT 1').fetchone(), (b'A',))
        db.close()
        self.assertIsNone(try_lock(self.lock))
        self.assertNotEqual(fingerprint(self.world), self.before)
        self.assertFalse(Path(str(self.world)+'-journal').exists())

    def test_lock_first_denial_preserves_world(self):
        self.assertIsNone(try_lock(self.lock))
        self.assertEqual(fingerprint(self.world), self.before)

    def test_lock_first_success_allows_separate_authorized_recovery(self):
        self.held.rollback()
        lock = try_lock(self.lock)
        self.assertIsNotNone(lock)
        try:
            with sqlite3.connect(self.world) as db:
                self.assertEqual(db.execute('SELECT substr(value,1,1) FROM t LIMIT 1').fetchone(), (b'A',))
            db.close()
            self.assertFalse(Path(str(self.world)+'-journal').exists())
        finally:
            lock.close()

if __name__ == '__main__':
    print('SQLite', sqlite3.sqlite_version, flush=True)
    unittest.main(verbosity=2)
```

## 2026-12-09 — AUD-CONT-06 follow-up / DR-LOCK-ORDER-01a: existing admission red/green, lifecycle limitations

**State:** foundation e40c1d23ab05113b698bd7d065261e0a6b439f57 unchanged at inspection, continuity #316 f3deb8fa. P02 editor reserved nonmutating menu snapshot #108 comment 7573130154; #317 editor reserved native UI preferences bootstrap 7573137428. Do not overlap those scopes. This is an independent disposable correction and affected review input, not an active branch change or approval.

**Exact sources:** native_host_connections_candidate.mjs a3e9c3ea613b5427ce185caccfa0d23efee658cc; platform_composition_candidate.mjs 81de76e7c455b57cf67beae525d69d5210c1724d; unified_preview_host_candidate.mjs 5bff6453da993ac1f8af0c10c20e32f1e1335605; unchanged legacy_kv_binding_candidate.mjs d5d53436635763be5dea4b49d18dd612f08ca4d5 and legacy_kv_port_candidate.mjs cc0b7a2258b81fd579e75c579f79b664c987ecfb.

**Result:** actual five module bodies evaluated in V8 with import/export directives stripped only to inject dependencies. SQL/file interfaces simulated; world profile/slot and epoch resolver stubbed, no real world data, native SQLite, gameplay, Expo or Android execution. JSON-only structuredClone shim provided for the plain profile. Initial runner lacked structuredClone; corrected runner used identical shim for both baseline and candidate. Native lock preparation and host admission/close functions, native binding and KV validation executed from exact source. Ten unique anchored substitutions across three source files, applied only in memory. Baseline 0/4, candidate 4/4 ordering scenarios. Legacy and Clock each tested rival lock denial (SQLITE_BUSY at BEGIN IMMEDIATE) and successful admission/normal close. Baseline opens world + KV before denial and before lock acquisition on success; corrected denial opens only lock, returns idle, closes only lock; corrected success opens both world/KV under held lock and returns idle after close, two BEGINs total (lock preparation transaction then retained lifetime transaction; no reacquisition in host). This tests order and ownership, not database byte parity (prior native primitive model covers that separate concern).

**Criticism / limits:** proposed patch does NOT yet establish lock through physical connection closure: actual host.close releases via ROLLBACK, then platform cleanup closes KV and world. Trace confirmed closes with held=false in both successful cases. SQLite close can have storage effects in some journal modes, notably WAL, so do not claim full lifecycle protection; exact SDK/native behavior needs audit. Also existing patch retains legacy KV's retirement-only callback, fresh KV still opens before retained lifetime lock, and errors after acquisition but before host handoff can conservatively quarantine retained connections with no tested explicit recovery. ExistingAdmission proof is trusted internal callback and not branded native capability; reject arbitrary caller-supplied or stale proof in production, ensure mutually exclusive fresh/existing contracts and bind cleanup authority. Do not land this provisional patch wholesale. Affected editor must rebase/review its ten substitutions against live source, including current menu reservation, and implement native denial/ack-loss/close tests. Do not widen current proof by merely checking inTransaction on a borrowed connection. Existing note DR-LOCK-ORDER-01 remains the target; this follow-up only demonstrates acquisition order. Alternative: separate acquisition/transfer/release functions inside the existing platform/native owner rather than add callback if it gives clearer ownership. No parallel engine.

**Apply-ready experiment recipe:** array entries are [path, exact old substring, exact new substring]. Require exactly one match for each in pinned source; apply in order to disposable checkout, never blindly on changed live ref. The recipe is provisional and must not be represented as integrated. Rollback simply discard these three in-memory diffs; no data migration. 
```json
[
  [
    "mobile/native_host_connections_candidate.mjs",
    "phase==='fresh-lock'||phase==='fresh-creating'",
    "phase==='fresh-lock'||phase==='fresh-creating'||phase==='existing-lock'"
  ],
  [
    "mobile/native_host_connections_candidate.mjs",
    "  open(worldMode){",
    "  open(worldMode,acquireExistingLock){"
  ],
  [
    "mobile/native_host_connections_candidate.mjs",
    "    openPrivate(expected,db=>{world=db;});\n    check(world.getFirstSync('PRAGMA application_id')?.application_id===id.appId,'foreign world database');\n    openPrivate(LOCK,db=>{lock=db;});",
    "    check(typeof acquireExistingLock==='function','existing lock acquisition unavailable');\n    openPrivate(LOCK,db=>{lock=db;});\n    phase='existing-lock';lockPort=port(lock);\n    check(acquireExistingLock(lockPort)===true&&lock.isInTransactionSync(),'existing lock not held');\n    authority();\n    openPrivate(expected,db=>{world=db;});\n    check(lock.isInTransactionSync(),'existing lock lost');\n    check(world.getFirstSync('PRAGMA application_id')?.application_id===id.appId,'foreign world database');"
  ],
  [
    "mobile/native_host_connections_candidate.mjs",
    "return Object.freeze({db:port(world),lockDb:port(lock)});",
    "return Object.freeze({db:port(world),lockDb:lockPort});"
  ],
  [
    "mobile/platform_composition_candidate.mjs",
    "    ports=connections.open(worldMode);",
    "    ports=connections.open(worldMode,lockDb=>{\n     prepareHostLock(lockDb);authority();\n     lockDb.exec('PRAGMA busy_timeout=0');lockDb.exec('BEGIN IMMEDIATE');\n     authority();return lockDb.inTransaction();\n    });"
  ],
  [
    "mobile/platform_composition_candidate.mjs",
    "    prepareHostLock(ports.lockDb);",
    "    locked();"
  ],
  [
    "mobile/platform_composition_candidate.mjs",
    "renderPassage,retryUncommitted});",
    "renderPassage,retryUncommitted,existingAdmission:{assertPrepared:(db,lock)=>{check(ports===attemptPorts&&db===ports.db&&lock===ports.lockDb,'foreign existing ports');locked();return true;}}});"
  ],
  [
    "mobile/unified_preview_host_candidate.mjs",
    "freshAdmission=null})",
    "freshAdmission=null,existingAdmission=null})"
  ],
  [
    "mobile/unified_preview_host_candidate.mjs",
    " }else check(!lockDb.inTransaction(),'borrowed connection already in transaction');",
    " }else if(existingAdmission!==null){\n  check(typeof existingAdmission.assertPrepared==='function'&&lockDb.inTransaction()&&existingAdmission.assertPrepared(db,lockDb)===true,'prepared existing lock required');\n }else check(!lockDb.inTransaction(),'borrowed connection already in transaction');"
  ],
  [
    "mobile/unified_preview_host_candidate.mjs",
    " if(!creating){lockDb.exec",
    " if(!creating&&existingAdmission===null){lockDb.exec"
  ]
]
```

**Reproduce acceptance:** on baseline and candidate use real native binding + real platform + real host (including prepareHostLockCandidate) + real KV binding/port; inject SDK-shaped SQLite connection objects. Directory /data/SQLite, documentUri file:///data/, existing files /data/godseed-host-lock.db, exact world path (legacy or clock), /data/SQLite/ExpoSQLiteStorage. Return true retirement only as test fixture. SQL ports report canonical database_list, DELETE journal mode, EXTRA synchronous, valid host lock app ID 0x47534c4b/version1/marker, world app ID 0x47535031 or 0x47535032/version4, empty pending row, KV version1 and valid storage table (key TEXT NOT NULL primary key and value TEXT, no triggers), no legacy pending bytes. Use valid historical fixture v0.2/epoch E1; stub inspected profile Jack and ready slot only. Track every open/close and BEGIN/COMMIT/ROLLBACK; record whether lifetime lock held at each open. Rival=true throws SQLITE_BUSY on lock BEGIN; require denied admission, zero world/KV opens, idle. Rival=false allow lock transactions; require ready host, both world/KV opens held=true, exactly two BEGINs total, normal close yields idle and lock released. Assert these independently for both modes. Final rerun 4/4 corrected, 0/4 baseline. Also log close ordering separately; currently outside tested acceptance and remains unsafe-to-certify. Next real SQLite test with independent lock connection and disposable hot main/journal; test close effects and proof loss before adoption.

**Self-prompt amendment:** an improvement in one stage is not proof of end-to-end authority. Separate acquisition, transfer, active ownership, release and physical close; define side effects and test all stages. Treat a green scoped test as evidence only for its actual assertions. Record remaining unsafe-to-certify paths even when a candidate passes every scoped case. When an editor reserves overlapping files, send precise tested deltas and continue on independent review instead of writing a second host. Do not repeat the same acquisition test without changed source or broader acceptance. Next: request existing P02 editor incorporate or counterpropose after menu work, resolve cleanup and fresh KV sequencing, run exact native lock-denial and retained-close tests, then converge production UI/settings/recovery. No APK, CI, active runtime edits or completion credit.

## 2026-12-09 — AUD-CONT-07 / DR-CLOSE-ORDER-01: physical cleanup under retained ownership

**Live state / supersession:** P02 review now 9f3d0e5e8df94d6bb69dedd76e45f32a03bc8081, continuity #316 f95dfc9e3b435de17251f8e572545f2d586da260. Existing P02 editor implemented DR-MENU-01 authenticated memory snapshots. Independently read original job 148856243628 logs: exact tested checkout eb5f6e60c1adf5d13da45be0dc83107bfd4a4ca7; node --experimental-sqlite --test mobile/check_full_app_admission_review.mjs mobile/check_trusted_v4_menu_inspection_review.mjs mobile/check_clean_install_kv_review.mjs mobile/check_unified_preview_host_candidate.mjs; 68 tests, 68 pass, 0 fail/cancel/skip/todo. Diff tested->current only workflow restoration (34 deleted lines) and prompt/audit docs. Runtime unchanged since test. SDK-shaped injected ports plus file SQLite and memory-deserialize model, not actual Expo/device. Earlier acquisition audit still applies: native binding a3e9c3ea, platform 81de76e7, unified host 5bff6453 and KV binding d5d53436 unchanged. No duplicate CI or detached menu implementation. Settings #317 native facade independently reserved/implemented by existing editor, reported 13/13 caller checks; adoption pending.

**Question:** does last connection close mutate a valid database after logical transaction/lease release? Actual Python SQLite3.46.1, temporary disposable fixtures, no forced termination. 3/3 passed: WAL mode with auto-checkpoint disabled and committed rows, closing last connection after release of dedicated host lock changed SHA256 of main and removed WAL/SHM while rival held BEGIN IMMEDIATE on lock DB; closing first while original lock held excluded rival until all persistent cleanup completed; clean DELETE-mode control did not modify bytes on close. Data remained readable and unchanged logically. This is a concrete native primitive counterexample to treating close as nonmutating, NOT proof of corruption or of exact Expo close behavior. WAL permitted by existing legacy KV binding line 48, world port DELETE-only. Script below exact local git blob 03f3e4446fa8b83aa980030096bfb8c1dcb89bbe; native run Python SQLite3.46.1, three tests in 0.030s, OK. No real saves touched.

**Source:** unified host release line 59 and close line 102 roll back host lock before platform cleanup 26–34/126–129 closes KV and calls closeAfterHost; native binding dispose 32–39 requires both transactions idle then closes world and lock; legacy KV binding dispose 21–27 closes private connection. Existing release also occurs on explicit blocked migration result and certain caught admission errors; do not repair only normal close. New native menu inspection already closes memory snapshots before releasing retained lock; no persistent world/KV source connection there. Reuse this separation, do not conflate menu with gameplay recovery.

**Decision DR-CLOSE-ORDER-01 (proposed, not implemented):** existing platform/native owner retains physical lock responsibility from first writable world/KV open to confirmed physical disposal. Split logical session retirement from physical close: (1) fence all calls, confirm no pending/inflight action or unresolved domain admission, retire gameplay/completion and confirm world transaction idle; (2) prove same private lock/retirement, close legacy KV and world (each tracked separately, no stale port use), verify acknowledgement and continuous authority; (3) release exactly owned lock transaction, verify release, close dedicated lock, then publish idle; (4) on ambiguous close/ack/authority loss retain state and handles, block new admission, never claim idle or retry blindly. Lock DB remains DELETE and its own close is separate from protected data files. Distinguish safe denied admission before any source open from errors after side-effectful open. Cover explicit blocked migration, exceptions before/after transfer and uncertain close, not only success. Borrowed low-level host API must not dispose caller's files; opt-in production handoff must be explicit, privately bound and single-use; preserve previous direct-call behavior for existing tests until reviewed compatibility contract is agreed. Prefer a platform-owned retained-lease mode (host retires logically without releasing platform-owned lock) rather than callback that closes underlying DB inside host catch paths. Do not change host.close signature blindly or mark closed before proof. Never bypass independent affected review.

**Fresh path caution:** reserveFreshClockEpoch commits its own transaction before lifetime lock, so simply moving KV open after reservation can persist a fresh epoch even when a historical pending journal should block creation. Use pre-reservation nonmutating verified inspection under actual exclusion, close snapshots before transaction ends, revalidate exact source/absence after reacquiring lifetime lock; do not silently consume/reallocate reservation on changed/uncertain evidence. Review existing epoch contract rather than rewrite. This is a design dependency, not implemented or tested here.

**Acceptance:** extend existing full native runner, not another host. Actual SQLite rival tries BEGIN IMMEDIATE at every world/KV open/close and after release; verify bytes and sidecars for WAL and DELETE fixtures. Inject close failure before effect and lost acknowledgement after effect separately for each handle, verify no new admission, no duplicate close/release, no accidental rollback of borrowed transaction; test all blocked/fresh/legacy/clock paths. Reuse existing typed recovery UI, require explicit safe reconciliation before enabling retry. Verify actual installed Expo behavior and one consolidated Android revision. Rollback: no runtime edit from this audit; discard proposed contract changes until reviewed, preserve current tested menu work.

**Reproduce:** save below as check_close_before_unlock.py and run python check_close_before_unlock.py.
```python
"""Native SQLite close-side-effect model; no Godseed/Expo imports or real saves."""
import hashlib
import sqlite3
import tempfile
import unittest
from pathlib import Path


def fingerprint(path):
    return tuple(hashlib.sha256(p.read_bytes()).hexdigest() if p.exists() else None
                 for p in (path, Path(str(path)+'-journal'), Path(str(path)+'-wal'), Path(str(path)+'-shm')))


def acquire(path):
    db = sqlite3.connect(path, timeout=0)
    try:
        db.execute('BEGIN IMMEDIATE')
        return db
    except sqlite3.OperationalError as e:
        db.close()
        if e.sqlite_errorcode != sqlite3.SQLITE_BUSY:
            raise
        return None


class CloseOrdering(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.path = Path(self.tmp.name)/'kv.db'
        self.lock_path = Path(self.tmp.name)/'host.db'
        self.lock = acquire(self.lock_path)
        self.addCleanup(self.lock.close)

    def make_db(self, mode):
        db = sqlite3.connect(self.path)
        self.addCleanup(db.close)
        self.assertEqual(db.execute('PRAGMA journal_mode='+mode).fetchone()[0], mode)
        db.execute('PRAGMA wal_autocheckpoint=0')
        db.execute('CREATE TABLE storage(key TEXT PRIMARY KEY, value TEXT)')
        db.execute("INSERT INTO storage VALUES ('pref','a')")
        db.commit()
        self.assertFalse(db.in_transaction)
        return db

    def test_wal_close_after_release_mutates_while_rival_holds_lock(self):
        db = self.make_db('wal')
        before = fingerprint(self.path)
        self.assertIsNotNone(before[2])
        self.lock.rollback()
        rival = acquire(self.lock_path)
        self.assertIsNotNone(rival)
        self.addCleanup(rival.close)
        db.close()
        after = fingerprint(self.path)
        self.assertNotEqual(before[0], after[0])
        self.assertIsNone(after[2]); self.assertIsNone(after[3])
        self.assertTrue(rival.in_transaction)
        with sqlite3.connect(self.path) as verify:
            self.assertEqual(verify.execute('SELECT value FROM storage').fetchone(), ('a',))
        verify.close()

    def test_wal_close_before_release_excludes_rival(self):
        db = self.make_db('wal')
        before = fingerprint(self.path)
        self.assertIsNone(acquire(self.lock_path))
        db.close()
        after = fingerprint(self.path)
        self.assertNotEqual(before[0], after[0])
        self.assertIsNone(after[2]); self.assertIsNone(after[3])
        self.assertIsNone(acquire(self.lock_path))
        self.lock.rollback()
        rival = acquire(self.lock_path)
        self.assertIsNotNone(rival)
        rival.close()
        self.assertEqual(fingerprint(self.path), after)

    def test_clean_delete_mode_close_does_not_change_bytes_in_fixture(self):
        db = self.make_db('delete')
        before = fingerprint(self.path)
        self.lock.rollback()
        rival = acquire(self.lock_path)
        self.assertIsNotNone(rival)
        self.addCleanup(rival.close)
        db.close()
        self.assertEqual(fingerprint(self.path), before)

if __name__ == '__main__':
    print('SQLite', sqlite3.sqlite_version, flush=True)
    unittest.main(verbosity=2)
```

**Self-prompt amendment:** separate logical retirement, physical disposal and authority release in all stateful adapters. Test the last connection close as an operation with possible writes even with no SQL transaction active; use actual storage engine for side effects and independent rival for exclusion. Trace normal, blocked, and exceptional paths before recommending a shared lifecycle fix. Refresh peer progress and stop duplicating adopted menu/settings work. Preserve test evidence and revise prior lock-first acquisition proposal; its 4/4 scoped result remains historical, not full lifecycle proof. Next designated P02 integration editor: incorporate lock-first and release-last contract in existing successor, native acceptance, actual UI/preferences/recovery convergence and Android build. This independent review changes engineering records only, no runtime implementation, APK or gameplay credit.

## 2026-12-09 — AUD-CONT-08 / DR-APP-HANDOFF-01: adopted lifecycle, close acknowledgement and actual UI convergence

**Supersession:** P02 editor adopted DR-LOCK-ORDER-01a and DR-CLOSE-ORDER-01 via refined private beforeRelease contract, exact tested source 6f1e86b1e1e421c6cb6bbb4e6f0b361a84e29408, current 92c58394b0965076d7f86765fc8e016a46b5031a. Independently fetched original job 148867845635, exact checkout assertion and node --experimental-sqlite --test mobile/check_full_app_admission_review.mjs mobile/check_trusted_v4_menu_inspection_review.mjs mobile/check_clean_install_kv_review.mjs mobile/check_unified_preview_host_candidate.mjs mobile/check_native_port_recovery.mjs mobile/check_native_registry_integration_review.mjs mobile/check_existing_app_admission_review.mjs: 103 tests, 103 pass, 0 fail/cancel/skip/todo. Compare tested->current only docs/qa/p02_app_execution_prompt.md. Do not reapply earlier provisional substitutions or repeat unchanged suite. Fresh preflight closes KV before reservation gap; existing admission acquires canonical lock and authenticates registry before writable source opens; physical KV/world close precedes release. No real installed Expo or APK. Continuity #316 current 6f0f631b; #317 exact f368cdfed86665fd1c7856ae89697b41dcbd7a8a reports 40/40 peer native preferences acceptance. Not summed with P02.

**Independent additional acceptance:** actual six source bodies at current 92c58394, import/export stripped only for V8 injection: native_host_connections_candidate.mjs 95da876c84149db6c43eb7a546429cd71a195de6; platform_composition_candidate.mjs 05891d6fc04b4bc33af05af28dec47351c600d3b; unified_preview_host_candidate.mjs ae8ad91a1a1037438f288026d2eb113665f53683; legacy_kv_binding_candidate.mjs d5d53436635763be5dea4b49d18dd612f08ca4d5; legacy_kv_port_candidate.mjs 1335c26a55fe88a0697ef0a63e280e424cccec95; durable_epoch_reservation_candidate.mjs ae9b0983c17057fc90f347d97cf60404e9cb40c9. Actual live-world opening/registry/KV/host-close orchestration executed with simulated SDK SQL/file ports and stub profile/slot validation; no gameplay action, real SQLite, Android, or process termination this cycle. Test-only structuredClone shim for plain profile. 14/14 pass, 7 scenarios each Legacy and historical Clock E1. Unlike prior native test's before-effect close failure, model explicitly distinguishes after-effect lost acknowledgement.

| Fault at close | Final platform state | Actual model lock held | Actual model KV/world closed |
|---|---|---|---|
| none | idle | no | both |
| KV before effect | quarantined | yes | neither |
| KV after effect | quarantined | yes | KV only |
| world before effect | quarantined | yes | KV only |
| world after effect | quarantined | yes | both |
| lock rollback after effect | quarantined | no | both |
| lock close after effect | quarantined | no | both |

Every protected close attempt occurred while lock held; every fault refused repeat close and new admission without extra native operations. Model intentionally does not prove that authority remains held after a release acknowledgement loss; two cases actually released it. No claim that quarantine equals retained SQLite lock. Original error may be wrapped by active lock check in release-after case; do not hide root cause in UI. No test of recovery from quarantine, no fresh reservation fault coverage. This is new scoped evidence, not 14 additional native passes.

**Reproduction recipe:** evaluate exact six module bodies in V8 with original imports resolved to actual functions, except profile inspector returns {profile:{name:'Jack'}}, V4 slot returns ready/name Jack/profileMissing false, unused migration/initialization/snapshot calls throw or are unused, clone plain profile. Use SDK-shaped file ports /data, /data/SQLite and existing world/KV/lock files. Canonical database_list; KV WAL/EXTRA, lock and world DELETE/EXTRA; lock appId 0x47534c4b version1 correct marker, absent epoch registry; world correct previewIdentity appId version4 empty journal; KV schema version1 key TEXT NOT NULL primary key/value TEXT, no triggers/no pending. Actual resolveClockAdmissionEpoch with explicit historical opt-in, actual native binding/host/KV validation. Track each handle's closed flag, transaction and lock held flag. Only arm fault after await platform.open(mode) returns open. For close-before throw before marking closed, for close-after mark closed then throw, for rollback-after clear transaction/held then throw. Reject any use of closed handle. Check matrix above, all protected close calls held=true; on faults check second close and open both throw, no additional native calls. On none require all handles closed, phase idle. Run each mode for each of seven cases. 14/14 observed. Port to existing native runner with actual SQLite after-effect fault injection, not a separate production adapter. Prior AUD-CONT-07 native WAL experiment establishes side effects separately.

**New actual integration blocker (source audit, not runtime test):** current P02 mobile/index.js blob 0e561fdbfdc6bf7b704a4d6eb5239d6f1bbcb05c still imports old openNativePreview and default expo-sqlite/kv-store; actual factory blob dbe88086b3a922586e1f9d546891236a465cfd0a wraps async open/createFreshClock, inspectAll, hostState/startGameplay, close, state idle/open/quarantined. Existing UI03 recovery entrypoint blob 93a856977da7922f4bca9666985682e3a2819672 on review/godseed-ui03-v4-recovery still imports createNativeFreshV4Review and default KV. Lines 151–175 call synchronous review.open(mode,chosen) returning session/profile, then await session.refresh; line 145 expects state active; lines 196–204 require recoverCommittedClose()===true AND idle; UI03 controller's separate retained-close proof is not present in P02 factory. Blind import swap cannot work: different method names, Promise vs synchronous result, state and availability types, and missing recovery proof. P02 does not expose a safe automatic quarantine recovery; do not equate physical close acknowledgement loss with UI03 committed domain close. UI03 default KV four calls at lines 121/122/125/126 still unsafe. Source-only analysis, not an observed Android crash.

**Decision DR-APP-HANDOFF-01 (proposed):** existing designated integration editor should use UI03 recovery layout/callbacks as the presentation base and current P02 factory as the sole gameplay/storage authority, adopt paired #315 guide/StreetHop and #317 settings facade on same successor. Adapt UI contract in existing entrypoint or small presentation-only mapper, no parallel gameplay host. Await P02 open/createFreshClock; accept only typed confirmed open, distinguish explicit blocked migration (not open) from quarantine. Read hostState, complete profile only via existing supported path, get session through startGameplay, retain it before refresh. Map idle + confirmed menu summary to ready/absent, open to active, quarantine to blocked; never infer missing from inspection error. Recheck admission before action, disable reentrancy and obsolete legacy creation. Explicit committed-close recovery can only clear session when reviewed proof returns true and state idle, otherwise keep blocked screen and preserve original evidence; if P02 lacks matching proof, omit unsupported recovery operation or show honest unavailable state, never constant true or blind retry. Distinguish logical close, physical resource closure, release and final idle.

**Settings sequencing:** #317 native facade aa57d5bd + dfc9d8b2 and importer 027dddd6a at f368cdfed; prepare requires continuous actual source exclusion, ordinary allowlisted get/set on isolated target do not call bootstrap authority after readiness. Do not hold a separate competing host lock for entire app lifetime. Existing native editor should provide a bounded canonical startup exclusion scope shared with P02's verified lock owner (not UI-supplied boolean), prove source mode, run prepare and release safely before menu/gameplay admission; then use ready facade for four existing calls, UI-only error isolated from world state. Current factory has no public scoped settings-bootstrap authority API. Do not bypass with constant true, reuse old Storage or open source writable. Review target cleanup on uncertain errors. Installed package retirement remains a hard external prerequisite. Current #315 coupled manifest must be adopted atomically, not one guide file.

**Acceptance:** one exact successor and one combined native+Android acceptance: cold launch without legacy KV creation; valid historical/absent settings import; rejected malformed target preserves bytes; New Game, committed WAIT, normal close, cold Continue same revision; pending/blocked admission; before/after effect closure faults, no invented idle/recovery; menu, status, guide and navigation still work; no default KV/old writer reachable in actual bundle, actual installed package exclusion proof; verify artifact on A54. Reuse existing native runner and UI callback tests. No routine owner approval needed but designated editor and independent affected review still required. Rollback: no runtime edit this cycle; revert proposed presentation wiring only before deployment, retain new foundation and data. No CI, APK, active runtime changes, or functional credit.

**Self-prompt amendment:** first check adoption; once a previous correction is superseded, test its remaining unverified fault boundary instead of reimplementing it. Distinguish reported platform state from actual underlying lock/handle state. Quarantine is a refusal to act, not evidence of physical lock ownership or recoverability. When integrating existing systems, compare actual async/sync, method, state and proof contracts before swapping imports. Trace production entrypoint and all four UI preference calls. Record a minimal executable convergence plan in existing notes, not a competing engine or redundant audit folder. Next task is designated P02/UI03 combined entrypoint and settings authority adoption, with independent review; do not continue accumulating unrelated storage variants.

## 2026-12-09 — AUD-CONT-09 / DR-UI-RECOVERY-02: integrated app and lost projection recovery

**Supersession:** current P02 e55f06e850ccd39713c90a598c85f38729a328c7 adopts prior DR-APP-HANDOFF-01 as actual index + native app singleton + controller + isolated UI settings + paired navigation. Independent original job 148874328413 logs assert source e91ed62a055e28a4838f44e7d95f65989c1268fb, 107/107 app/storage, 128/128 UI/settings/source, zero fail/skip/cancel/todo, actual Android Expo export 703 modules, 2.44MB Hermes bytecode. Tested to current delta: ["docs/qa/p02_app_execution_prompt.md"]. Peer separate synthetic orchestration evidence not summed. Expo export is not an APK or installed device acceptance. New review package com.godseed.p02review, no backup, old paths denied; still needs actual APK manifest/device proof. Existing editor owns convergence, independent QA owns static preflight. Continuity #316 73eb32e1 at inspection; #317 paired adoption completed. Stop repeating earlier storage work.

**New defect:** actual index.js 3dbef7f85119de33c617b19ec7ac3f70ca40b2f4 lines 136–140 sets actionRecovery=true and model=null when failed action's state projection throws. Lines 234 and 175–179 route this retained session to retryInitialRefresh. Actual p02_ui_controller.mjs 64e59bd219dfb26c91b11c8d37893758fec5570e calls openExistingMigratedPreview with retryInitialRefresh equal to initialRefreshPending; actual saved_previews.mjs 94cc5b790830462f57a621769045c4eb4d98f78b only refreshes on new admission or explicit pending initial refresh. A previously initialized session with lost projection is therefore sent to readSession/state again without refresh, and may remain stuck on retry. The action recovery latch is unrelated to initial admission. No observed device crash, but actual control flow and caller failure reproduced. Another defect in blindly reusing publishOpened for action retry: line 154 clears action latch unconditionally and lines 155–159 reset status UI/intro; must not replay intro or clear latch on unresolved refresh. Do not call action continuation to recover.

**Independent red/green:** actual controller and saved_previews module bodies in V8 (import/export stripped for injection); actual cold existing admission, retained session and retry method; simulated platform/session and unused validation/creation dependency stubs, no SQL/native/device. Existing first refresh succeeds, continue called once throws, state projection thereafter throws until refresh. Three cases: lost projection no pending; pending projection lost then recovered; refresh succeeds but pending/recovery still true. Original retryInitialRefresh 0/3 (one open, one start, one refresh, one action, all throw state unavailable); corrected explicit retained action refresh 3/3 (same open/start/action counts, exactly two refreshes, retained=true; clean cases status resume, pending case status recovery). This is not actual persisted action recovery testing; stub refresh models recovery. No new CI or APK.

**Provisional controller substitution (exact unique anchor before close method):**
```js
  retryRetainedAction:()=>run(async()=>{check(state()==='active'&&activeRef.current?.session&&activeRef.current.initialRefreshPending===false,'no retained action recovery');await activeRef.current.session.refresh();return openExistingMigratedPreview({platform,activeRef,targetMode:'clock',inspectAll});}),
```
Insert before "  close(){" in exact p02_ui_controller.mjs only for disposable test. Existing caller's run fence serializes operation. No new world, no new lease, no action resend. Alternative simpler UI-only fix: use the already existing act('refresh') from lost-model action recovery screen instead of adding controller API; existing act guard permits refresh when actionRecovery latched and initialized session retained, and only clears latch on verified clean view. Prefer this minimal wiring if independently reviewed React callback tests show it works; the controller method demonstrates same-session refresh necessity, not mandate to expand API. Keep initialization retry separate.

**Reproduce exact source model:** evaluate saved_previews and controller with actual imported helper bodies (validateAgeFreeProfile stub unused, submitAgeFreeCreation throws if called). Platform idle/open, inspectAll legacy absent/clock ready recovery false, open increments counter + returns open; hostState ready before start then playing with profile Jack; startGameplay returns same session; close idle. Session state returns {view:{id:'v'},busy:false,pending,recoveryRequired:pending}, throws when broken. Initial refresh increments count and clears broken. Continue increments action count, sets broken true, sets pending except no-pending scenario, throws uncertain acknowledgement. Explicit refresh clears broken and sets pending only for still-unresolved scenario on second refresh. Await controller.open(); call session.continue once and catch; state throws, UI model=null. Baseline retryInitialRefresh vs candidate retryRetainedAction. Require retained true, open=1, start=1, action=1, refresh=2, result resume for two clean cases or recovery for unresolved. Baseline 0/3, correction 3/3. Add real native/React tests for same scenarios and action latch/intro preservation; do not count these as Android or database verification.

**UI acceptance requirement:** when retained + model missing, choose initialization retry only when initializationPending===true; otherwise for active retained session + actionRecovery use existing explicit refresh path (or equivalent reviewed controller action recovery). Keep action recovery latched until clean view, busy/pending false and recoveryRequired===false. If refresh returns pending/recovery, keep appropriate recovery controls and no action admission; if quarantine, blocked screen. Preserve profile, status UI memory, phone/intro progress; do not use generic publishOpened on ordinary recovery. Test refresh itself rejects, projection remains unavailable, platform quarantine, repeated clicks, back/exit, remount. Existing action refresh semantics must be verified against actual session. Distinguish initial refresh and action recovery. No new host or recovery proof. Do not claim storage corruption.

**Decision:** recommend minimal existing UI refresh routing instead of creating another runtime method if equivalent; existing editor owns actual index and controller. Provisional controller method passed isolated model only, no peer runtime changes. Request targeted adoption before APK or as tested successor if APK already in progress. Actual Android acceptance remains main milestone, not broad new audits. Rollback discard provisional substitution; no data changes.

**Self-prompt amendment:** after source convergence, prioritize actual player flows and exception routes. When a UI error removes a projection, trace which recovery handler becomes visible and whether it performs the operation required for that specific fault. Verify clean initial admission separately from post-action recovery, preserve session identity and count submissions. Never turn a missing projection into permission to recreate, resend, or restart initialization. Prefer minimal wiring of existing verified operations over extra APIs. Save only material regressions and exact evidence in existing records, supersede obsolete plans. Next: designated editor correct lost-projection recovery and exercise same app on Android; independent review exact APK/package/manifest and player flow. No functional percentage claim until installed player-visible results.

## 2026-12-10 — AUD-CONT-10 / DR-ANDROID-DIAGNOSTIC-01: real APK failure, preserve authority and isolate stage

**Live state:** P02 afc1652fffd0655d874c2b8b2aa05a7b725a28bc, continuity #316 702a8119e067b762dba17fd6cd9762c8293faf17, coordination prior f6c8a6fb. Compare e55f06e8->afc1652f exactly five changed paths: docs/qa/p02_app_execution_prompt.md, mobile/build-preview-apk.sh, mobile/p02-review-build-contract.json, tools/check_menu_render.py, tools/check_p02_android_review.py. Runtime unchanged; previous lost-projection correction still not adopted. Independent QA #108 7575456645 already downloaded artifact and identified actual UI text "Saved world unavailable" from XML; do not claim this cycle independently downloaded XML. The exact original job 148883077218 logs retrieved and metadata verified: run 48467480097 completed failure, tested d64c0e7d02d9694f8cc6b7e201b8f67e383ab703, source/syntax preflight success, Gradle BUILD SUCCESSFUL in 4m44s, package com.godseed.p02review version 0.2.15-p02-review, static package/manifest/signature/ABI checks step success, disposable offline emulator prepared, install/UI step failed at AssertionError: 01-main-menu: Cannot identify unique visible menu viewport. Diagnostic capture and evidence upload succeeded, publication step skipped. Artifact 16363578489, godseed-p02-android-evidence, 179880 bytes, unexpired at lookup, digest sha256:cb3627603ee8cea443a62cf4d8276a2290f0aae90f2aef9600e0936236784afb. Earlier parse/shell failures superseded; no new CI dispatch, no installed A54 test or playable result. Do not loosen selector to hide actual startup exception. No new APK publication.

**Critical distinction:** in exact native app f75f8e34142767755aa2b6ed31f41cf091edc417, scope gate 4d5f99d881cb70f5f6ded615b1fcef0c5d74e8d7 returns false on mixed /data/data vs /data/user/0 aliases, but this is a hypothesis, not confirmed device cause. UI blocked state specifically follows platform quarantine. Menu source 6ae9d6a54cb9a0cf14f11e8a7e9b2e5664ad45a6 has multiple routes to same state: initial/later authority denial, uncertain lock open/bootstrap, snapshot cleanup failure, release/physical close failure. A mere database directory mismatch or failed file probe can return unavailable with idle rather than quarantine. Existing catch and finally suppress distinction and first failure. Therefore collect first stage AND cleanup stage, not just last error or selector. Do not alter path equality, fake retirement, bypass lock, or infer alias equivalence from a JS string. Existing menu lock and review package safeguards remain binding.

**New independent diagnostic experiment:** exact actual menu source 6ae9d6a54cb9a0cf14f11e8a7e9b2e5664ad45a6 and actual nativeInspectionFileInfo from readonly_snapshot_candidate.mjs 272cd760bea0a419e40f1b55f17131b79c1e4bc1 evaluated in V8 with injected SDK-shaped file/SQL and selected domain ports. 23 exact unique anchored substitutions for diagnostic-only getter and stage assignment; no altered check, SQL, authority, result or cleanup control flow. 11/11 paired scenarios match original return object, menu state, native operation trace, modeled transaction and handle-open state byte-for-byte as JSON, plus expected enum diagnostic. Normal case classified; scope denial -> primary scope + cleanup-authority/quarantined; directory mismatch -> database-directory/unavailable idle; source probe failure -> source-presence/unavailable idle; lock-open throw -> lock-open + retained-resource/quarantined; lock-file mismatch -> lock-file-identity/unavailable idle; bootstrap throw -> lock-bootstrap + retained-resource/quarantined; BEGIN throw -> lock-acquire/unavailable idle; registry throw -> lock-registry/unavailable idle; settings callback throw -> settings-bootstrap/unavailable idle; physical lock close throw -> primary null + lock-close/quarantined. Raw injected "private detail" never emitted. No real SQLite, Expo, React, actual device or snapshot-open fault coverage in this experiment; no production change or root-cause claim. Stage codes identify operation, not exact guard, and additional finer stages for authority, registry, file probe and snapshot may be needed. Existing slot inspector can return unavailable internally without throwing; diagnostic outcome captures unavailable but primary may be null. Existing early-return busy/retained path preserves last attempt rather than new diagnostic. Keep diagnostic read-only and scoped to latest completed attempt. A failure in instrumentation must not allow admission or prevent cleanup.

**Apply-ready provisional recipe**: only on exact source or reviewed rebase, each pair requires exactly one old substring, replace with literal callback (never JS replacement-string expansion). This is a disposable test patch; existing P02 editor owns actual source. 
```json
[
  [
    "let busy=false,quarantined=false,retainedLock=null,retainedSnapshots=[];",
    "let busy=false,quarantined=false,retainedLock=null,retainedSnapshots=[],diagnostic=null;"
  ],
  [
    "  inspectAll(){",
    "  diagnostic:()=>diagnostic,\n  inspectAll(){"
  ],
  [
    "   busy=true;let result=unavailable(),opening=false,preparing=false,beginAttempted=false,cleanupUncertain=false;",
    "   busy=true;diagnostic=null;let stage='scope',cleanupStage='snapshot-close',primary=null,cleanup=null;let result=unavailable(),opening=false,preparing=false,beginAttempted=false,cleanupUncertain=false;"
  ],
  [
    "    authority();check(typeof documentUri",
    "    authority();stage='document-path';check(typeof documentUri"
  ],
  [
    "    check(sqlite.defaultDatabaseDirectory",
    "    stage='database-directory';check(sqlite.defaultDatabaseDirectory"
  ],
  [
    "    const presence=new Map",
    "    stage='source-presence';const presence=new Map"
  ],
  [
    "    opening=true;retainedLock=",
    "    stage='lock-open';opening=true;retainedLock="
  ],
  [
    "    const lockFile=raw.getFirstSync",
    "    stage='lock-file-identity';const lockFile=raw.getFirstSync"
  ],
  [
    "    if(!lockExists){preparing=true;",
    "    stage='lock-bootstrap';if(!lockExists){preparing=true;"
  ],
  [
    "    authority();beginAttempted=true;",
    "    stage='lock-acquire';authority();beginAttempted=true;"
  ],
  [
    "    resolveClockAdmissionEpoch(lockDb,",
    "    stage='lock-registry';resolveClockAdmissionEpoch(lockDb,"
  ],
  [
    "    const snapshots=new Map",
    "    stage='snapshot-open';const snapshots=new Map"
  ],
  [
    "    const all=Object.fromEntries",
    "    stage='slot-inspection';const all=Object.fromEntries"
  ],
  [
    "    // Optional startup UI-only import,",
    "    stage='settings-bootstrap';// Optional startup UI-only import,"
  ],
  [
    "    check(exclusive(),'menu lock lost');result=all;",
    "    stage='final-authority';check(exclusive(),'menu lock lost');result=all;"
  ],
  [
    "   }catch(error){if(opening",
    "   }catch(error){primary=stage;if(opening"
  ],
  [
    "}catch{cleanupUncertain=true;}}\n    try{",
    "}catch{cleanupUncertain=true;cleanup='snapshot-close';}}\n    try{"
  ],
  [
    "     if(cleanupUncertain)throw",
    "     cleanupStage='retained-resource';if(cleanupUncertain)throw"
  ],
  [
    "     authority();\n     if(retainedLock){",
    "     cleanupStage='cleanup-authority';authority();\n     if(retainedLock){"
  ],
  [
    "retainedLock.execSync('ROLLBACK');",
    "cleanupStage='lock-release';retainedLock.execSync('ROLLBACK');"
  ],
  [
    "}retainedLock.closeSync();",
    "}cleanupStage='lock-close';retainedLock.closeSync();"
  ],
  [
    "    }catch{quarantined=true;result=unavailable();}",
    "    }catch{cleanup=cleanup??cleanupStage;quarantined=true;result=unavailable();}"
  ],
  [
    "    busy=false;\n   }",
    "    diagnostic=Object.freeze({primary,cleanup,outcome:quarantined?'quarantined':Object.values(result).every(s=>s.state==='absent'||s.state==='ready')?'classified':'unavailable'});busy=false;\n   }"
  ]
]
```

**Reproduction:** evaluate exact menu and nativeInspectionFileInfo after stripping import/export to inject functions. Stub openInspectionSnapshot throws if called (all source files absent); inspectTrustedV4MenuSlot returns absent, readLegacyKvSnapshot unused, resolveClockAdmissionEpoch throws only in registry case. Directory /data/user/0/com.godseed.p02review/files, SDK directory plus /SQLite; file.info returns exists false + exact file URI except lock exists after open and source-presence fault omits URI. Fake private lock handle reports journal_mode delete, canonical database_list except identity fault, isInTransactionSync modeled; BEGIN IMMEDIATE sets tx true except acquire failure, ROLLBACK false; close tracks event and clears opened except injected close failure. prepareHostLock stub no-op except bootstrap failure. Scope false in scope fault only; preparePreferences throws only settings fault; platform idle. For each listed fault compare original vs patched (except diagnostic field) result/state/events/tx/opened; validate primary/cleanup enum and no injected raw message. 11/11 observed. Test actual snapshot failures and lost acknowledgement separately in existing full runner; do not sum with native app suite.

**Recommended integration**: expose menu.diagnostic through existing factory read-only getter (e.g. menuDiagnostic:menu.diagnostic); surface fixed codes in isolated review blocked/unavailable screen and/or release-safe log captured by existing workflow. Do not expose private paths, content, stack, save keys, IDs or raw exception strings. For scope stage add bounded classification of actual OS/release flag, document root family and SDK root family (allowlisted canonical review package alias labels only, equality flags; unknown rather than raw values), and for lock-file identity stage same bounded PRAGMA path classification. Do not change authorization result. Capture diagnostic immediately after real failing inspection; do not call another inspection merely to obtain diagnostics. Extend existing native runner to assert first fault and cleanup distinction and no changed behavior, and UI acceptance to save code before menu assertion. Independently review actual safe root-cause correction only after real device evidence, then re-run one targeted Android gate on pinned successor. Prior #108 7575456645 asked for diagnostic first; this experiment supplies reproducible stage-preserving delta. Existing #108 7574306326 delayed settings hydration, #315 alias correction, DR-UI-RECOVERY-02 remain separate reviewed adoption tasks; prioritize startup blocker, bundle coherent reviewed fixes only with explicit regression tests. No second host, no untested APK, no historical package migration.

**Self-prompt amendment:** when Android execution contradicts simulated acceptance, treat the real device evidence as higher priority. Verify actual build/test stage and artifact before claiming readiness. Separate a failed UI selector from the underlying application state. Preserve first failure and cleanup failure independently; instrument the narrow existing path before modifying security or persistence checks. Use fixed diagnostic codes, not private user data. Test instrumentation for unchanged behavior, then obtain actual native evidence and correct the confirmed root cause. Do not repeatedly build the same failing source or fabricate a fix for a plausible alias. Preserve prior decisions and supersede only on new evidence. Next action: existing P02 editor adopt/refine diagnostic and collect first actual failing guard on disposable emulator, correct that guard without weakening scope, then execute the existing New Game/WAIT/close/Continue gate. No runtime branch edits, APK, new CI or gameplay completion credit in this cycle.

## 2026-12-10 — AUD-CONT-11 / DR-ANDROID-DIAGNOSTIC-02: executable diagnostic packet and original artifact readback

Live P02 remains afc1652fffd0655d874c2b8b2aa05a7b725a28bc; no later Android run or adoption observed. Original run 48467480097 still failed UI. This cycle independently downloaded actual diagnostic ZIP artifact 16363578489, verified SHA-256 cb3627603ee8cea443a62cf4d8276a2290f0aae90f2aef9600e0936236784afb; exact source d64c0e7d02d9694f8cc6b7e201b8f67e383ab703 in source-commit.txt, tested APK recorded SHA-256 1af8ae70dc05a7d385cb7e9201d9cbbc2d3052c53fc44048172491466d11858b agrees with archived SHA256SUMS (APK bytes NOT present, not independently hashed). Actual XML: GODSEED / Saved world unavailable / Storage authority or closure could not be verified. Existing files and retained state are preserved. No automatic retry or reset is available. Package dump records com.godseed.p02review, appId=10209, x86_64, dataDir=/data/user/0/com.godseed.p02review, versionName 0.2.15-p02-review; manifest package and allowBackup=0x0 confirmed, no explicit sharedUserId, android:process or debuggable attributes found in archived dump. No actual runtime document/SQLite/PRAGMA path pair or primary failing guard in evidence; logcat has no relevant captured app exception. Alias still hypothesis, not established cause. Screenshot and archive inspected locally. Local Node22.16.0 available, no adb, GitHub network checkout DNS unavailable.

Decision: turn previous diagnostics into a single executable patch packet instead of another prose-only proposal. Reservation #108 7587088322. New QA-only branch review/godseed-p02-startup-diagnostic-packet based exactly afc1652f, commit d8094d5799c3ccd9eb71af8f8a6c61c15fc1d092, one added file docs/qa/prepare_p02_startup_diagnostic.mjs, blob d01962f2bfff02a9d4131e17971d766d2ced23f9. No peer or runtime file touched. Tool verifies six exact Git blobs, validates unique replacements, executes parity checks, optionally writes a new full-context git patch (exclusive create) for five runtime paths. CLI: node docs/qa/prepare_p02_startup_diagnostic.mjs --patch-output /tmp/p02-startup-diagnostic.patch ; in designated checkout at pinned source, inspect and run git apply --check /tmp/p02-startup-diagnostic.patch before actual reviewed adoption. Generator does not change runtime. Refuse stale source, do not bypass hash guard. Actual 39/39 assertions executed twice in V8 on exact source and committed function readback: 18 menu parity cases including after-effect open/BEGIN/release/close; 19 unchanged scope decisions/label checks including malformed input and mixed aliases; one actual native app wrapper injected-port routing; one static factory/JSX check. No React rendering, actual SQLite or Node CLI execution this cycle. Full-context patch generation CLI not yet exercised locally; source files newline terminated verified. Candidate retains original guards, distinguishes first/cleanup stages, captures only allowlisted native path family labels and agreement (no raw paths), surfaces last menu check on blocked/unavailable UI, never calls inspection again for diagnostics. No new engine. Limitation: menu diagnostic is last attempt, not live gameplay error diagnosis; scope labels from last authority invocation, not cryptographic proof or actual device data; source inspector's internally returned unavailable may have null primary; original safe behavior preserved only in tested cases. Snapshot and installed native execution still unverified. Independent review and actual test required before adoption.

Self-prompt amendment: when another agent's integration is stalled and an earlier proposal remains unadopted, deliver a pinned executable patch plus actual regression evidence, not another explanation. Preserve designated editor ownership and use separate QA artifact only. Read the original artifact, compare its manifest/package/source/checksum records, and explicitly distinguish archived checksum from actual APK-byte verification. Do not infer native runtime paths from package dataDir. Request qualified independent review/transfer if designated editor unavailable; capture actual stage on disposable emulator before fixing authority. Next: P02 editor reviews/apply-checks packet, runs Node CLI and existing native tests, captures real startup stage in same isolated Android workflow, corrects confirmed cause, then runs New Game/WAIT/close/Continue. No new CI, APK publication or gameplay completion credit. 

## 2026-12-10 — AUD-CONT-12 / DR-ANDROID-DIAGNOSTIC-03: actual review commit, no authority bypass

Verified P02 still afc1652fffd0655d874c2b8b2aa05a7b725a28bc, no newer Android job; previous packet unadopted. Rather than generate another proposal, reservation #108 7594058168 extends own existing review branch only. Materialized exact five-file diagnostic delta from packet d8094d5799c3ccd9eb71af8f8a6c61c15fc1d092 into atomic commit e33370e068b45aaecc224fdd4e46e0f87e94d460 (parent d8094d57). Re-executed exact committed packet prepare/verify functions on six pinned source bodies in V8: 39/39 assertions, same categories as AUD-CONT-11, not additional coverage or native tests. Readback all five candidate bodies exactly equal generated patch, compare confirms only five intended files. Blob pins: native_menu_inspection_candidate.mjs 6086b0be6274080b56e023f9b51e474448309acd; p02_review_scope.mjs 5c624a6d284216a714a70e5ed6ec7e3a3cdb365c; native_platform_composition_candidate.js 8ad63ccb4dde9bc4fd1fc873d1efe3ade908b6fd; native_p02_review_app.js ce162c2d5dba8cc092b00cf2ea64a94fe6540c07; index.js 7afa9ea0cbcd5ebd0decbb65c3f008e61e36466f. All under mobile/. Existing scope guard unchanged, diagnostic-only menu/cleanup stages and bounded path-family labels exposed to actual JSX. No new host. First atomic multi-tool attempt exceeded tool-call cap; no branch move. Retried split create/readback/ref operations. Expected-head update returned error; refreshed exact parent and live head, ordinary non-force fast-forward succeeded, head read back e33370e0. Draft PR creation tool failed internally; lookup returned no open PR. Review via compare https://github.com/jbob-coder/The-idle-open-world-universe/compare/afc1652fffd0655d874c2b8b2aa05a7b725a28bc...e33370e068b45aaecc224fdd4e46e0f87e94d460 ; cherry-pick exact review commit only after affected review in designated branch. QA generator retains original input pins: run on ORIGINAL pinned checkout, not already patched branch. Local Node22.16.0/Git2.47.3 available; attempted raw source download failed DNS, no adb; actual CLI/React/SQLite/device tests not run. No CI dispatch or P02/main modifications, no merge, APK, or gameplay credit. Do not claim actual root cause yet.

Self-prompt amendment: if a verified executable proposal is stalled, remove manual handoff dependencies by materializing one atomic review commit on the existing owned branch; verify precise tree delta, source readback, and non-force ref update. Never repeatedly audit the same unchanged failing app. Separate review-branch implementation from adoption and deployment. If a PR action fails, verify state and give immutable commit/compare links rather than claiming creation. When source fetch fails locally, do not fabricate native execution. Next designated P02 editor independently reviews e33370e0, adopts diagnostic-only change, executes existing Android gate with stage evidence, fixes confirmed root cause and proceeds to gameplay. If owner-designated editor unavailable, explicitly coordinate qualified transfer, not silent takeover. No further diagnostics variant unless actual evidence reveals a gap.

## 2026-12-10 — AUD-CONT-13 / DR-ANDROID-DIAGNOSTIC-04: review integration and first-failure provenance

P02 editor opened draft PR #318 from our existing branch to P02, not main, after detached adoption expected-head update failed. Actual P02 c40f5dd7660173ca045948c08e135fce5a170a19 only docs delta since afc1652f; no diagnostic device run yet. Last original Android failure remains 48467480097, root cause unobserved. Independent reviewers 7594141700 and 7594167163 confirmed scoped diagnostic behavior parity (10 and 7 injected scenarios respectively, overlapping coverage not summed). Peer 7594183274 identifies actual first-evidence overwrite after startup menu calls app.settings(): later scope sample can conceal earlier mismatch or property-read exception. This is a diagnostic integrity issue, not authority bypass. Existing P02 request 7594209736 explicitly asks packet owner to align native runner dependency and stage assertions. Reserved #108 7595036974.

Implemented exact peer provenance replacement from 157d0ed29e9db87680f37128cf98cff0bf26bede, regression blob 1b2ad25b637546f0ce593cb131d16d9aedb98d14. Actual source wrapper retains firstDeniedScope and separate lastScopeEvidence; getter exception captures bounded native-scope-read-failed and rethrows; authorization unchanged. Do not infer live device root cause. First native factory initialization itself can read Paths.document before authority; this patch covers failure within authority, not all constructor failures. Peer exact test function executed independently in V8 on three pinned source bodies: original 1/3 -> corrected 3/3 stable mismatch/transient mismatch/getter failure, all cases two scope reads, zero DB opens, quarantine unchanged. Separately executed actual extracted modified full-app test factory lines using actual patched wrapper and scope/menu with injected denied-retirement port; 1/1 correct first-denied and last-scope labels, no raw /tmp path. No actual React/Expo/SQLite in those checks.

Updated existing full native runner mobile/check_full_app_admission_review.mjs: imported real reviewScopeEvidence and isolatedReviewScope; corrected new Function dependency and argument (missing binding would previously only be caught and produce diagnostic-unavailable); added stage assertions in existing orphan-sidecar, denied authority, foreign registry, successful caller and denied caller tests. Added two targeted tests for mixed alias privacy/authorization and menu lock-close quarantine with repeat inspection refusal. Native suite NOT RUN here; these are pending exact-source Node/SQLite gate, no claims of test count increase. Existing synthetic retirement remains test-only. Existing packet generator/peer regression retain historical input pins, not expected to run against updated patched branch.

Atomic two-path commit 2c967ba27352660f7e95e7dd40e1c8e8b815c0bf, parent e33370e0, wrapper bca6d03d6a143a4014823decf7089d1dabd81a40 and runner e115ee7abf200a5654ad282eaf26491f7768af5f. Verified exact two-path compare/readback and expected-head non-force update succeeded; draft PR #318 current head verified 2c967ba27352660f7e95e7dd40e1c8e8b815c0bf, base 8e8d6a0d65504973ac6ca84c4d72dd56acab6e96; no merge. No changes to peer P02/main, CI dispatch, APK, or gameplay credit. Existing peer review of earlier diagnostic does not approve this changed head; request affected independent review and actual native suite, then P02 editor adopt exact reviewed delta and use one isolated diagnostic Android run. 
Self-prompt amendment: respond to concrete integration review requests with code and test-harness updates, not duplicate candidate architecture. Preserve first-failure provenance even when later samples succeed; distinguish current and historical evidence. Test actual dependency injection contracts so silent catch blocks cannot hide missing bindings. Mark pending native suites explicitly and keep previous input pins historical. Use current draft PR and exact changed-head review; after adoption capture actual startup stage and correct only verified cause. No parallel diagnostic branches or repeated unchanged tests. 

## 2026-12-10 — AUD-CONT-14 / DR-UI-RECOVERY-02b: adoption confirmed and actual UI callback regression

Verified PR #318 closed/merged into P02 only, final live P02 32602196508dd91b6866609ca6476770d1f01ba7; peer diagnostic branch 2c967ba2 retained. Exact test source a97ef0f07fbf986d17bf829fdc3a1f744eec3a57 -> current only docs/qa/p02_app_execution_prompt.md delta. Job 149377004366 / run 48609325340 source preflight, affected native application/entrypoint checks and harness evidence retention steps completed success; original log retrieval while running returned 404 BlobNotFound; no exact counts claimed. Latest observed job status: in_progress no conclusion; Set up job=completed/success; Run actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683=completed/success; Verify exact source and select installed tools=completed/success; Execute affected native application and entrypoint checks=completed/success; Verify first-denial evidence retention against actual harness functions=completed/success; Assemble signed isolated review APK and verify static manifest=in_progress/; Prepare disposable offline emulator=pending/; Install exact isolated APK and exercise real offline UI=pending/; Capture runtime diagnostics=pending/; Preserve evidence even on failed acceptance=pending/; Post Run actions/checkout@11bd71901bbe5b1630ceea73d27597364c9af683=pending/. No new CI dispatch, duplicate diagnostic branch, or speculative authority change. Reconcile existing job logs/artifact before next build. Current independent evidence does not establish actual startup cause.

While existing editor owns Android diagnostic execution, addressed previously identified actual player-visible lost-projection recovery (AUD-CONT-09). Current actual index 7afa9ea0cbcd5ebd0decbb65c3f008e61e36466f still has reportActionFailure sets actionRecovery/current true and model=null on failed state read, retained-session screen always routes Retry initialization to retryRetainedInitialization, which is wrong for post-action lost projection. Earlier controller API experiment was useful but would add unnecessary surface; minimal existing act('refresh') routing preferable. No new controller method. Exact JSX unique replacement in retained screen:
```jsx
<Control label={actionRecoveryRequired&&!reviewRef.current.initializationPending()&&sessionRef.current?"Recover session":"Retry initialization"} primary disabled={busy} onPress={actionRecoveryRequired&&!reviewRef.current.initializationPending()&&sessionRef.current?()=>act("refresh"):retryRetainedInitialization}/>
```
Replace only exact old control <Control label="Retry initialization" primary disabled={busy} onPress={retryRetainedInitialization}/>. Existing blocked branch remains first and unchanged. Existing act guard prevents submission during recovery and clears latch only on clean refresh. Do not call publishOpened for ordinary action recovery. Static entrypoint test /Retry initialization/ still matches. This does not change initialization/remount semantics without action latch, or create recovery proof for uncertain physical close.

Executed new actual UI callback body test in V8, not merely previous controller test. Fetched exact index; extracted reportActionFailure + act between reportActionFailure and publishOpened, and retryRetainedInitialization between its declaration and const locked; actual onPress expression from exact retained JSX row (replace unique old control with above). Injected live UI state setters, refs, session and controller; adapt model?.recoveryRequired to getModel()?.recoveryRequired to model React rerender snapshots in test only. Six scenarios baseline 2/6 -> correction 6/6: clean post-action refresh, pending refresh (latch retained), failed refresh (latch retained/model null), failed first then successful second refresh, genuine initial refresh (existing handler retained), blocked quarantine (no retry). Every post-action case submits exactly once, no initial retry or publishOpened, 1 refresh except second-retry 2; busy/lock reset, clean clears latch, pending/failure retains. Genuine init invokes initial retry and publish once, no refresh from UI handler; quarantine zero refresh. Baseline four post-action cases wrong initial retry (1 or 2), zero refresh; init/quarantine pass. Injected model, no actual React rendering, persistence, native or Android. No test coverage for remount, rapid clicks, or physical close; actual integrated callback test and device regression needed. Root-cause startup remains higher priority. No runtime writes while P02 editor owns index and active job; hand off exact one-control correction for reviewed successor after diagnostic capture. Existing delayed preferences peer fix remains independent pending task. 
Self-prompt amendment: when a real device job is already executing, do not dispatch a duplicate or change its pinned source. Resolve the next known player-facing defect with exact current caller tests if possible, rather than re-auditing the same storage design. Prefer routing existing verified operations to adding API surface. Distinguish simulated UI callbacks from actual rendering and persisted recovery. Preserve initialization, failure latch and quarantine. Reconcile original Android job, then correct actual observed startup guard and integrate reviewed player-facing fixes on one successor. Do not give gameplay completion credit until installed player flow succeeds. 

## 2026-12-10 — AUD-CONT-15 / DR-ANDROID-STARTUP-03: actual alias rejection confirmed; native proof handoff

Actual original job149377004366/run48609325340 logs reconciled (not command echoes): checkout a97ef0f07fbf986d17bf829fdc3a1f744eec3a57, Node22.23.5 affected native+entrypoint 29/29, zero fail/cancel/skip/todo, separate harness retention 4/4 persistent/transient/ready/foreign, Gradle BUILD SUCCESSFUL in 6m5s, com.godseed.p02review 0.2.15-p02-review, streamed install Success, installed dataDir=/data/user/0/com.godseed.p02review. Actual initial menu FAIL, both emitted XML diagnostic lines exactly: Last menu check: quarantined; primary=scope; cleanup=cleanup-authority; first-denied-scope=os=android;release=yes;document=user-zero;sqlite=data-alias;agreement=no; last-scope=os=android;release=yes;document=user-zero;sqlite=data-alias;agreement=no. Artifact16436481370 unexpired at lookup, archived digest d019068e39aaa66dfaa83a40f69dc459d950cd6a8d0ee80d2038c7595895924a, metadata and upload log agree; bytes not downloaded this cycle. Diagnostic-only, no APK publication. Live P02 32602196508dd91b6866609ca6476770d1f01ba7. Prior hypothesis now demonstrated literal scope mismatch on actual installed device, NOT yet native proof both aliases resolve to same physical directory. Alert #108 7599915225. No need more diagnostic builds of unchanged source.

Dependency closure: exact native menu 6086b0be compares SDK defaultDatabaseDirectory to decoded documentUri+'/SQLite', lock PRAGMA file exact. native_host_connections_candidate.mjs 95da876c84149db6c43eb7a546429cd71a195de6 checks doc===canonical SDK root and actual PRAGMA file equality. ui_preferences_bootstrap_candidate.mjs aa57d5bd7c83ad07a02719386c0db8a5b5b04485 likewise exact native document/SDK root and file identity. Native factory 8ad63ccb uses raw Paths.document.uri for menu, gameplay and exclusive creation; native UI settings wrapper dfc9d8b2 independently reads raw Paths.document.uri. Changing isolatedReviewScope alone will leave next guard failing. Keep existing strict internal guards and pass ONE proven canonical document URI to both native wrappers. Platform/legacy KV/import/snapshot contracts stay unchanged; all actual file and PRAGMA identity tests still required. Do not spoof PRAGMA or replace raw evidence with normalized paths.

Existing SDK54 native canonicalization capability verified at pinned Expo source 12d6ea8d413e5bc80e8808cca52f47b146d44a90: SQLiteModule.kt ac800ac162c8c061381a97f39059f3e381cfc81e lines32-34 obtains defaultDatabaseDirectory from context.filesDir.canonicalPath + /SQLite; lines87-92 exports ensureDatabasePathExistsSync, lines327-338 parses URI path, calls ensureDirExists(parent), returns java.io.File.canonicalPath. No database open in that function, but it CAN create a missing parent. Use only allowlisted app files root itself as argument (not lock/world/settings file or arbitrary path), verify parent already exists as directory with exact native URI before invocation. This is a conditional alternative to a custom read-only native module, NOT a guarantee of no mutation under a parent-removal race, and not installed proof. Native method accessible via existing Expo requireNativeModule('ExpoSQLite') (ExpoSQLite.ts bc7047f054a759504d2fe89f49770ed00a45f464), not public expo-sqlite index.ts 751f8366e13329d2559b374f11c20aa971727116; pinned dependency/API compatibility and actual runtime return must be checked. SQLiteDatabase.ts f9932432146f552c49007d26e318cfd810d107c4 lines554-567 discards resolver return in public openDatabaseSync; call native resolver directly without opening DB. FileSystemModule.kt 0db62000 uses Uri.fromFile(persistentFilesDirectory); FileSystemFile.kt e6fb78ad returns file URI representation, not physical canonical proof. Prefer dedicated pure native canonicalizer if review rejects ensureDirExists side effect, or parent existence cannot be established. Do not use a fake JS alias mapping, suffix-only acceptance, or arbitrary caller-supplied resolver.

Proposed bounded pure decision helper (inject trusted native proof ports only, never accept untrusted input as authority):
```js
function proveReviewDocumentUri(input,resolveNativePath,verifyParent){
 if(input?.os!=='android'||input.development!==false||typeof input.documentUri!=='string'||!input.documentUri.startsWith('file:///')||typeof input.databaseDirectory!=='string'||typeof resolveNativePath!=='function'||typeof verifyParent!=='function')return null;
 try{
  const roots=['/data/user/0/','/data/data/'].map(p=>p+P02_REVIEW_PACKAGE+'/files');
  const doc=decodeURIComponent(input.documentUri.slice(7)).replace(/[/]+$/,'');
  const db=input.databaseDirectory.replace(/[/]+$/,'');
  if(!roots.includes(doc)||!roots.some(root=>db===root+'/SQLite'))return null;
  const canonical=db.slice(0,-7);
  for(const root of new Set([doc,canonical])){
   const parent=root.slice(0,-6);
   if(verifyParent(parent)!==true||resolveNativePath(root)!==canonical)return null;
  }
  return 'file://'+canonical+'/';
 }catch{return null;}
}
```
Exact actual scope module 5c624a6d evaluated with helper in V8; 19/19 expected outcomes, successful output also passes unchanged isolatedReviewScope using canonical documentUri. Cases: observed user-zero->data-alias and reverse only with native equality, matching each root, distinct physical roots, foreign canonical destination, canonical root itself disagrees, missing parent, native resolver throws, parent probe throws, old package, wrong user, traversal, wrong database directory, development, nonAndroid, nonfile URI, malformed escape, truthy nonboolean parent. All resolver arguments exact allowlisted root, no arbitrary paths. 4 accept (conditional proof), 15 deny. Native proof mocked; actual resolver/Directory.info/URI/PRAGMA behavior not executed. Do not call this a device root fix.

Integration recommendation for designated P02 editor: resolve raw input through actual native proof port, pin canonical root for lifetime of composition, require fresh proof to agree with pinned root before storage authority; expose bounded raw and proof result diagnostics separately. Construct existing native factory and settings with explicit canonical documentUri (parameter with existing raw default only for injected test compatibility); use that same URI in native createExclusive/inspect/host/settings. On proof failure, preserve current blocked UI; avoid constructor exception before diagnostic screen and do not call storage. Existing factory builds ports but no opens before authority; verify this in actual source. Reject unexpected native resolver output, changed proof, old package and unsupported user; do not broaden allowlist. Prove actual installed scope/manifest and SDK identity; verify no file creation outside existing private root, no pre-lock DB open, sidecar/PRAGMA and settings identity remain strict. The raw diagnostics should still show original alias families, not imply raw strings agreed. Add targeted test for observed alias and actual injected native wrapper with all consumers receiving canonical URI, denied proof zero database opens. Then use one existing isolated Android gate; verify main menu, age-free creation, WAIT select/Continue +5s, normal exit/relaunch/settings. Delayed settings and action recovery fixes separate reviewed tasks; no repeated unchanged build. 
Self-prompt: actual Android diagnosis outranks previous hypotheses. Trace EVERY consumer of a failing identity contract, correct common boundary with trusted native evidence and preserve strict downstream validation. Never substitute a plausible string rewrite for native proof. Prefer existing pinned SDK capability if its side effects and contract are acceptable; otherwise use reviewed pure native proof. Record exact tested environment and limitations, capture installed result before claiming resolution. Do not change peer-owned P02 or dispatch a competing build. Existing editor should implement and independently review the root proof and canonical URI handoff now, then actual player-flow acceptance. No runtime edits or new CI this cycle.

## 2026-12-10 — AUD-CONT-16 / DR-ANDROID-STARTUP-04: read-only native identity proof candidate

Live P02 32602196508dd91b6866609ca6476770d1f01ba7 unchanged since actual alias-denial run48609325340. No later Android execution or root correction observed. Prior AUD-CONT-15 helper using ExpoSQLite.ensureDatabasePathExistsSync was conditional; it may create a parent. Chose a narrowly scoped pure read-only native observation instead of modifying authority or using a database API for proof. Reservation #108 7603699081. Existing editor retains P02 integration/build ownership. New review branch review/godseed-p02-native-identity-proof based on exact P02, commit b7bf027a52ba4abc6aa7ed147093741d246ee521, tree bce23593cbd9699f6af06552f52c2c6f2036bcd9, nine added paths only under modules/godseed-review-identity/. Branch readback verified; P02 unchanged. No existing runtime path, package lock, app config, owner save, CI or APK modified.

Implementation: native module GodseedReviewIdentity (65e0a4443b7459a9be9514310e6d44a904ebe0fc) takes NO caller paths; obtains applicationInfo.dataDir, packageName, app UID and Process.myUid; stat/lstat + File.canonicalPath for two fixed package/user-zero roots, compare app-parent and files-dir device/inode/UID and type, require canonical string agreement. Existing SQLite child must be real owned directory with equal native identity across aliases; absent accepted only if both ENOENT. Deny other errors, non-directory, symlink child, other package/user/UID, changed observation. Recheck parent/root/child at end. No mkdir/DB opens/permissions in verifier. Uses dataDir + files rather than potentially directory-creating filesDir getter. Strict dual-alias requirement may reject a valid device layout; don't relax without actual evidence. Not an atomic filesystem lease or full proof of every DB file path; keep existing lock and per-file identity checks. Native Android wrapper itself not compiled/executed. Package UID source is native; UID is not proof of manifest isolation on its own.

Local actual Kotlin JVM 1.9.0/OpenJDK21.0.12 Linux test 14/14 compiled and ran: real disposable root and symlink alias, actual unix dev/inode/type, absent SQLite child/no creation, present directory, package/process UID mismatch, wrong dataDir, injected foreign uid/distinct inode/native failure/canonical disagreement, actual nested symlink and regular file rejection, changed root, one child absent. UID/path family translation/fault ports injected; NOT Android Os/Expo or physical device. Locally compiled exact core blob b3dd141592cc1be86596bc1fc80b9eba60bfdd13 and test fe4bb5b495be70b54adcf1245970a3b5fac33895; GitHub readback matched both local git hashes exactly. JS pure scope selector 9f2f2090bd5892944533ada4acd4e8d3a7b5b927 + exact original isolatedReviewScope executed V8 12/12 expected outcomes: observed mixed aliases with trusted proof, absent/existing child, null/mismatched/foreign/unknown proof, dev/nonAndroid, wrong user/traversal/wrong db/malformed URI. No Android proof input simulated as real. Native module bridge f71ae7b769eef37eb4d20e7029435cf22722b173 denies unavailable module/error; actual requireOptionalNativeModule export verified pinned Expo.ts d117a50707ff2d4034e1f622ec6c371fb04ed0af. SDK54 local modules discovery defaults ./modules (autolinkingOptions.ts 8a709679; findModules.ts 77c2779f); Gradle pattern existing expo-application 36f85c00. Config 661bf894b27433062fc915a3314930eef8b35693. Actual autolinking, Android compilation, package/UID checks, Os behavior on actual emulator, canonical root, nested symlink rejection remain unverified. No local adb/Android SDK; no native compilation claim. Local fixture command and design/risk/self-prompt in module README.

Integration path: editor review this module vs previous SDK alternative (choose one, never both), wire trusted proof into existing native_p02_review_app and pin canonical URI for composition lifetime; reverify same URI before authority use, keep raw path families and bounded proof status; pass explicit URI to native platform and UI settings wrappers, preserve strict downstream menu/host/PRAGMA/file guards, fail closed without DB access when proof absent. Actual Java/Kotlin/Expo autolinking and wrapper execution first, then existing isolated Android gate with source pins, no duplicate build. Existing UI recovery and settings corrections pending separately. 
Self-prompt: implement a real narrow verification capability when prior diagnostic proposal remains stalled, not another redundant audit. Avoid write-capable filesystem proof when a read-only native observation is feasible. Verify actual filesystem behavior with disposable fixtures, pin exact committed evidence, explicitly label injected ports and unexecuted platform code. Preserve existing ownership and integrate through affected review. If device disproves assumptions, revise verifier only with evidence. No extra diagnostic-only builds or completion credit until actual Android player flow passes.

## 2026-12-10 — AUD-CONT-17 / DR-ANDROID-STARTUP-05: single canonical handoff implemented in draft PR #319

Live P02 32602196508dd91b6866609ca6476770d1f01ba7, previous actual Android job48609325340 failed confirmed raw document=user-zero/sqlite=data-alias at scope; no newer Android run at cycle start. Existing standalone proof module b7bf027a unadopted. Reservation #108 7603824715 extends only existing review/godseed-p02-native-identity-proof; no edits to designated P02 or main refs, no new competing host/branch. Materialized seven-path atomic successor 6e509a3ee52af26e9efe10cf5025651acf825cae (parent b7bf027a), total PR 16 paths incl earlier nine-file module. Exact tree compare/readback and expected-head non-force branch update verified. Draft PR #319 open, not merged, base 32602196508dd91b6866609ca6476770d1f01ba7, head 6e509a3ee52af26e9efe10cf5025651acf825cae, mergeable=true, mergeable_state=clean. Initial mergeability false is not proof of conflict; reverify before adoption, do not bypass review/protection.

Implementation: existing native_p02_review_app.js (7f1456857b10c91a99f3d85bade3a018897709d6) obtains native proof through existing module index and exact scope selector. Pin a single canonical document URI at composition creation; reprove on existing authority calls, enforce unchanged canonical URI with existing strict isolatedReviewScope (raw evidence captured separately). Failed initial proof or later missing/changed proof is sticky for this app singleton; later success cannot clear authority. No fake raw fallback; null passed explicitly to factory, authority denies before file access. Existing native platform wrapper cda56891e217ccc04ac28d5ea652ad7bd91ef6b9 and preferences wrapper 91e56b2f60d3e665265a8e0c502d97340d6dbdd7 accept explicit URI; raw defaults remain for existing isolated test/direct callers only, actual P02 app always supplies it. Existing menu, native host, settings bootstrap internal strict comparisons unchanged. Existing diagnostic string grammar unchanged; separate bounded native identity diagnostic string on blocked/unavailable screens, first-denied, last proof sample, retained status. Future Android evidence collector should whitelist this new separate line in addition to original diagnostic fullmatch, not weaken existing parser or menu predicate. Diagnostic output does not expose private path strings. Existing full native app harness injected proof dependency aligned with disposable test retirement fixture and explicit settings URI, adds denial proof assertion; static entrypoint reachable graph includes both module bridge and selector. Actual Node/SQLite suite NOT RUN.

New executable regression modules/godseed-review-identity/tests/check_handoff.mjs, blob dcfccb239bf57501d09e8ef0e1050543da6f8b96. Execute from repo root with node. Exact committed function body executed twice in V8: 10/10, using actual app, bridge, scope selector, native factory, menu inspection, file-info, host connection constructor and preferences bootstrap constructor. Injected native module result, SDK fake lock/SQLite/files and domain ports; simulated settings prepare and gameplay platform, not a full native admission or actual storage write. Four initial valid handoffs (absent/present child proof, later loss, changed root) reached one modeled lock open with canonical URI, all three consumer URIs identical, actual host/settings constructors accepted, later loss/changed root remain denied after later valid proof. Six denied initial cases (missing module, native exception, raw read exception, foreign proof, wrong user, development) zero modeled DB opens/probes/settings/host, remain denied after later proof restoration. No raw injected error leaked. Earlier 14/14 Kotlin local JVM and 12/12 JS selector results historical, not new native coverage. No Android bridge/Gradle registration, physical identity, actual SQLite/React execution or acceptance claim.

Critical limitations: the proof pins canonical URI, not a lifetime filesystem inode capability. Native core independently checks root/parent/child equality within each observation; a coordinated same-path replacement between observations is not ruled out by URI alone. Existing private UID, per-file identity, lock and transaction safeguards remain required; consider native stable root token (not private inode values in UI) if actual threat model/review requires cross-observation continuity. Strict dual-alias native proof may fail on devices with different path/canonicalization behavior. Full synchronous proof on frequent authority checks can increase startup/gameplay latency; measure on actual Android and reduce redundant checks only with a verified equivalent security boundary, not cached unconditional true. Native module is not compiled here. Scope proof cannot authorize historical package or migration. No device or APK work initiated this cycle.

Self-prompt amendment: do not leave a tested capability disconnected from its real caller when the project remains stalled. Prepare a single atomic reviewable wiring change on the existing owned branch, preserve the designated integration editor's ref, and make its regression executable. Recheck proof loss, raw diagnostic provenance, strict downstream identity and all consumers. Distinguish constructor/port tests from gameplay and actual device persistence. Review exact PR head, verify mergeability and native module autolinking/compilation, run existing affected Node/SQLite + handoff gate, adopt through legitimate P02 review, then execute one isolated Android acceptance. Capture bounded proof and actual first/last screen evidence; do not infer success from test counts. If actual device denies, fix demonstrated guard only. No additional competing verifier or diagnostic-only variant absent new evidence. Retain delayed settings and action recovery tasks for reviewed successor; gameplay completion unchanged.

## 2026-12-10 — AUD-CONT-18 / DR-ANDROID-STARTUP-06: retain native physical identity across observations

Live P02 32602196508dd91b6866609ca6476770d1f01ba7; no newer Android execution or root correction adoption at cycle start. PR #319 remains draft, not merged, latest head abf19ed97a4a256719d44c40fc6f2984f958b619, base 32602196508dd91b6866609ca6476770d1f01ba7, mergeable=true. Previous AUD-CONT-17 limitation and independent peer v2.6 (actual #108 comment 7603910371, note 7148491d) showed same-path root/child replacement is invisible to projected Proof. Independent local leaf primitive characterization #108 7603859699 also notes hardlink/symlink limitations; no actual Android storage tampering assumed. Do not label these as actual app exploits.

New actual local SQLite evidence: Python SQLite 3.46.1 disposable files, exact fixture check_lock_identity.py blob 65a85ffc1e2acf5e9efd95ed812d0ef038c49147 (local git hash matched remote readback). Original same-inode rival BEGIN IMMEDIATE denied; normal root rename/recreate while first transaction held permits distinct lock inode and second transaction even when both PRAGMA database_list paths equal. 2/2 expected observations, original and new transactions rolled back and closed normally, no forced process termination or owner saves. This proves textual path equality plus SQLite locks alone cannot establish continuity under directory replacement in this model. Does NOT prove actual Android threat or full integrated host bypass.

Decision: strengthen existing owned native module rather than introduce new implementation; reservation #108 7604031365. Native ReviewIdentitySession retains exact root/parent device+inode+UID+type and bound SQLite child across observations within module lifetime; allows first absent->verified directory transition (existing application lock controls creation), rejects later replacement/disappearance, sticky denial after null/exception. No JS numeric fingerprint, no raw inode exposed. Original Proof shape and caller wiring unchanged. Native wrapper uses one session instance, no new DB open/mkdir. Distinguish path identity from physical identity; not an atomic filesystem lease, not cross-process continuity, cannot eliminate same-inode reuse or between-observation races. Existing strict file/PRAGMA, lock/transaction and private package/UID guards remain mandatory. No observed real save replacement. If affected review finds threat model excludes this failure or actual device invalidates assumptions, explicitly supersede without delaying isolated startup gate.

Actual exact Kotlin core/test copied from locally verified previous blobs b3dd1415 and fe4bb5b4; revised local Kotlin JVM 1.9.0 / JRE21.0.12.1 Linux compile and execution 30/30 = prior 14 +16 new lifecycle assertions, real temp filesystem dev/ino/type and directory moves, injected Android UID/path mapping. Verified local hashes exactly match committed core 18a3ff90ef9f0c979541282d2b912adf9c13219c and fixture 340eb279e8aba0902e938b13a0fe46026d97c033. Actual root and child replacement rejected; legitimate initial child creation accepted; repeated stable proof, lost child, changed parent and null/exception sticky failure tested. Wrapper ac06d5a372b1fd34089b4f5e8ac24e20e0767321 Android DSL not compiled. README f6975f3eab831b00eea502f020e84d4b312cd48f retains historical test evidence and latest recipe. Exact five-path delta readback and expected-head non-force update verified on existing #319 branch. No new competing module, P02/main writes, CI/APK. Local checkout still DNS failure (git ls-remote github.com), no adb/Gradle/Android SDK. Native wrapper, autolink, full native Node suite, performance and installed app remain NOT RUN. Prior 10/10 injected JS caller tests historical, unchanged JS; not new coverage this cycle.

Self-prompt amendment: when peer review identifies a limitation, test whether existing safeguards actually cover it before adding code. Compare canonical address and physical identity, retain the minimal native authority observation, allow legitimate bootstrap transition and refuse silent rebind. Keep proof values private, preserve recovery and ownership boundaries, and never confuse a disposable primitive characterization with an Android vulnerability. Verify local executed source hashes against commit. Stop additional speculative hardening now: independent affected review of current #319 head, existing native/Android compile and acceptance are the shortest path. If reviewer unavailable, coordinate qualified transfer; do not self-approve or start another host. Capture actual proof on device, fix only demonstrated further blockers, verify normal gameplay and persistence. Revisit any earlier decision when stronger evidence warrants.
