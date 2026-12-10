# DR-LOCATION-01 — Map retirement and narrative-owned travel

Date: 2026-12-09. Status: owner map retirement is authoritative; replacement presentation is a review candidate, not final UI approval. Scope: existing #315 branch only. No new canon, world geometry, save format or gameplay host.

## Question and reason

The owner stopped illustrated Port Meridian map production and redirected effort to playable Godseed. The prior UI displayed an imported map, approximate markers, and a second travel submission path in StreetHop. Map artwork is not needed to execute authoritative walking actions. Maintaining two submission paths increases inconsistency risk and makes it harder to verify one committed action.

## Decision

Preserve old art and data as historical references. Remove the imported illustrated panel from the active location screen candidate. Keep read-only location history, prepared destinations and StreetHop; return to Story to select an admitted travel action and Continue through the existing gameplay session. Retain stable location IDs, route authority, recovery and save behavior. Do not infer that retiring artwork removes geography or authorizes new movement options.

Alternatives: keep the map (rejected by owner); build a new location graph UI now (deferred until gameplay and final design); create a parallel travel engine (rejected, duplicates authority). Existing textual projections are sufficient for the first functional milestone.

## Exact evidence

- [Review PR #315](https://github.com/jbob-coder/The-idle-open-world-universe/pull/315); exact code revision 9c99d9d6b72ca5429147c4e71ec1fc6add26b325; base 744aafa708d9d34745b1df12f1703e9c8bdfb503.
- PhonePanel.js blob cb49e682154c23294218bb6ee1934fb9da58bf52; index.js blob d4558cafe1b7b7ca3f0dac8f6aa17a5e57897c70; tools/check_m1_nav_story_boundary.mjs blob 525cc4c01107505ae91463107394208a0490e0ee.
- Prior scoped V8 test execution on this source: 5/5 navigation acceptance callbacks, 7/7 earlier StreetHop projection checks. Historical results, not rerun for this document. Neither is Android execution.
- [Compatibility handoff](https://github.com/jbob-coder/The-idle-open-world-universe/pull/314#issuecomment-7570186307): fresh V4 candidate needed the corrected PhonePanel and one prop removal in newer index, not wholesale replacement. Reverify exact source before applying.
- At inspection the Android review APK 0bc9ce9d does not contain #315. Device acceptance of the replacement remains NOT RUN.

## Acceptance and rollback

Adopt only reviewed changes into the designated application; prove displayed choices match authoritative availability, selection does not commit, Continue commits exactly once, pending recovery remains accessible, and normal reopen retains correct route/time/receipts. Exercise partial travel and return. Use the existing full-app gate and device lane, not a new host or duplicate CI. If a regression appears, revert the specific reviewed presentation change on its owned lineage without deleting map assets or changing world/save state. Never restore retired map production as an implicit rollback.

## Revisable engineering rationale

Future agents may improve the location interface or reject this implementation if new evidence shows a better compatible design. Record date, exact source, problem, alternatives, selected change, test evidence, compatibility/rollback and affected peer review; link or supersede this decision instead of erasing history. Owner map retirement and existing one-transaction authority remain binding unless legitimately superseded. Consult [continuity index](https://github.com/jbob-coder/The-idle-open-world-universe/tree/docs/godseed-continuity-index/docs/continuity) (review branch), GAS-01 #312, #297 and #108. Start with targeted audit when important evidence is uncertain; do not repeat an unchanged audit.

Next executable action: existing UI editor adopts #315 with typed recovery into reviewed application and runs combined acceptance. This documentation-only increment does not improve gameplay completion.

## Follow-up — consistent current movement projection

2026-12-09. Audit of exact prior #315 head eb008a6352cd787c1e3cb816e6b53189b26d684c: the location history screen still used raw map.movement and map.remaining_mm while StreetHop used projectStreetHop to reject contradictory/stale choices. This could display unavailable movement as valid even though Story remained the sole execution authority. Reuse the existing validated projection in both views rather than create another validator. Preserve committed history and do not infer new travel rights. A valid empty list is distinct from an unavailable projection. No new map artwork or world change.

Verification: original acceptance runner plus two added checks executed in V8 using exact source strings and actual projectStreetHop, with filesystem/assertion adapters. Baseline 6/7 (new source-binding test failed); correction 7/7. Source-structure and pure-projection evidence only; React Native rendering and Android NOT RUN. Rollback: revert this narrow UI/test delta; retain historical record and map retirement. Reassess if a later reviewed typed projection supersedes this design.

Execution prompt supplement: after full native P02 gate success (run 48443601967, exact f881164110ad83fbc5e7ef0d12fef30af62665bd, 2/2 Node22.23.5 with test-only native wrappers), stop re-running unchanged component gates. Existing designated editor must converge recovery, typed session, preference bootstrap and location UI in the actual Android entrypoint. Verify same epoch/profile/receipt across real app reopen and actual travel. Do not equate this native milestone or #315 correction with Android acceptance. If uncertainty arises audit the exact changed source, preserve evidence, revise prior reasoning with justification, and avoid duplicate branches or docs.

## Follow-up — recovery integration compatibility and next-cycle prompt

2026-12-09. Reinspect live refs before using these dated pins. Recovery review head c29cd4abdcf5ef2c461c791a607c0411f6e6d60a includes actual retained-process close proof (runtime source eae5dd2152017b110c649cad7b83b3f7febe1984). Independently retrieved original CI logs: [run 48451474759](https://github.com/jbob-coder/The-idle-open-world-universe/actions/runs/48451474759), job 148828513908, Node 22.23.5, 69/69 native tests passed, zero failed/skipped/cancelled. Actual controller + SQLite, injected React setters, not rendered Android. Older v0.2.14 still lacks this correction.

**Exact adoption recipe for existing designated recovery/UI editor:** recovery PhonePanel blob 3483239dd2afb3da29c3b90584034587569e8c12 is the pre-pivot file. Substitute exact PhonePanel f16e1982acbaa362e50f58f124a0c59a22f366af from 1ab347750b63399764ecec010d022b838e95b485. Recovery index blob 93a856977da7922f4bca9666985682e3a2819672: delete only the unique literal ` onMove={id=>act('move',id)}`; do not replace whole index with older #315. Adopt existing runner blob 6a514393e0b0629ccb769c2f28b928fb54ea6d5f at tools/check_m1_nav_story_boundary.mjs. Reuse current StreetHop blob cdfa3a5a4e96339a90660b546ecc90df8a649397 unchanged. Recheck source and reservations if any hash changes.

Scoped independent V8 test bodies using actual projection and source/assert adapters: recovery baseline 4/7, proposed combined 7/7. Six additional source-preservation assertions passed: close-proof callback, Menu close and openReview sections unchanged byte-for-byte; exceptional recovery control retained; Status and message-send wiring retained; no imported illustrated map panel. Existing recovery controller and front-layout runner inspected for direct retired navigation dependencies, none found. This is compatibility review, not a new native run, React render, Android acceptance or formal PR approval. No recovery branch changes made here.

**Critique:** the last repeated review cycles did not close adoption. Existing fixes now have enough scoped evidence to converge, subject to independent affected-peer review and exact-head combined acceptance. Request designated editor ACK the above three-file integration; if unable, use GAS-01 scoped transfer rather than invent a new host or keep repeating unchanged tests. Typed recoveryRequired, fresh epoch and safe settings import remain separate required integration gates.

**Supersession:** prior suggestions to initialize default SDK preferences before inspection must not be used as unconditional bootstrap. The existing source audit and guarded migration evidence (#316 AUD-20261209-04 and #297 comment 7572186263) show default KV reads may create/migrate missing recovery storage. Prefer reviewed settings isolation, read-only validated source, insert-if-absent atomic import, and preserve existing recovery evidence. This is a proposed engineering correction, not owner canon; revise if better verified behavior exists.

**Next ♾️ instruction:** load docs/continuity/STATE.json and current owner/GAS-01 records; refresh exact branch heads. Do not repeat 2/2 full native or 69/69 retained-close tests on unchanged sources. Integrate the approved existing slices into one designated app; resolve actual retirement/bootstrap authority, typed session/epoch, settings isolation/migration and the above map-free change. Run the combined applicable native/device gate on that successor. Only after actual foundation acceptance, implement authoritative age-free character initialization and the first coherent work/wage/purchase/rest day. Audit new uncertainty only; preserve dated rationale, counterevidence, exact refs, tests and rollback in existing folders. If a previous note is wrong, explicitly supersede it with evidence. Do not alter other agents' branches, real saves or review gates. Record actual implementation/adoption and tests separately from proposed changes.

## Follow-up — tutorial movement authority

2026-12-09. Audit exact prior #315 fa83b50031cccaf04dc97814b2417f70a872d6ed: openingGuide fallback accepted stale TRAVEL/RESUME IDs; its paused-travel test accidentally used RESUME-1 with revision 0. Even the known-objective path allowed wrong phase and ambiguous duplicates. Story still validates actual actions, but contradictory tutorial instructions undermine the one-path experience.

Decision: both guide paths use one unique current revision choice, TRAVEL when at an anchor and RESUME in transit, nonblank label. Known journal objective additionally requires available status and exact instruction. Keep general instructions and historical no-journal fallback (not proof of objective direction or additional travel rights). No new commands, map art, preference key, world mutation or quest state. Correct test fixture to revision 1 rather than preserve accidental stale acceptance. Four additional adverse tests: stale fallback, wrong phase even with matching journal, duplicate choice, blank label. Exact actual source/test bodies executed in V8 with assertion adapter: 9/13 baseline -> 13/13 corrected. Native Node/Android NOT RUN. Existing editor adopts this narrow guide/test delta with #315 after affected review; check all applicable integration tests. Rollback specific UI helper/test delta only, preserve decision history.

Native integration checkpoint: original P02 run 48455313135 job 148841728139 verified 0/6 old strict-probe cases and 10/10 corrected native tests, Node22.23.5, zero fail/skip. Actual SDK-shaped ports, not rendered Android. #317 migration component 13/13 peer reported; true native read-only acquisition remains open; query_only after writable open cannot substitute. Existing continuity index is useful but dated; refresh live refs instead of adding another index.

Next self-instruction v1.7: do not repeat green native gates unchanged. Audit only the first material unresolved boundary, choose actual integration or a bounded compatible correction, preserve the evidence and critique prior decisions. Existing editor must establish real native inspection/retirement and settings migration, then adopt tested typed recovery, close proof, text navigation and guide on one application lineage. If ownership blocks progress, obtain explicit scoped transfer under GAS-01, not another disconnected implementation. Run combined native/device acceptance; no completion credit before actual adoption. No arbitrary stat or gameplay values; proceed to authoritative character genesis and day loop after M0. Update dated pointers through existing record owners.

## Follow-up — shared movement validator (peer review correction)

2026-12-09. Independent peer review [#315 comment 7573044073](https://github.com/jbob-coder/The-idle-open-world-universe/pull/315#issuecomment-7573044073) disproved completeness of previous guide fix: a valid TRAVEL-7 can hide stale RETURN-6, wrong-phase RESUME-7, or noncanonical RETURN-07. StreetHop already rejected these mixed lists. Accept the peer's finding; do not merely add a second copy of its validation.

Decision: extract currentMovementChoices(view) from existing StreetHop module and reuse it in the guide. Validate all movement-prefixed rows for exact revision, unique ID, phase and nonblank label; retain the separate map location/distance/order agreement in projectStreetHop. Valid current RETURN does not suppress a valid forward recommendation. The guide keeps its journal and general-instruction rules. Neither projection grants or commits commands. No new gameplay contract or world data.

Exact source/test-body execution in V8 with assertion/filesystem adapters: extended guide tests 15/18 before, 18/18 after; existing navigation source/projection tests 7/7 before and after. Peer independently ran native characterization 1/4 to 4/4 on a disposable alternative, not this shared implementation. Native/Android for this exact correction not yet run. Rollback the two helper changes together and related regression additions if new evidence warrants; preserve owner map retirement and separate gateway authority. Previous guide reasoning is superseded only for complete-list validation.

Self-instruction v1.8: inspect counterevidence and update actual code instead of defending old notes. When two consumers must obey the same invariant, prefer a small shared pure validator while retaining independent cross-checks. Avoid repeated isolated improvements once this accepted slice is ready. Latest foundation strict native 10/10 remains historical to tested 695645ab; #317 snapshot 508fe526 reports 21/21 with injected memory deserializer, not actual Expo. Verify live continuity refs and existing editor reservations, adopt reviewed UI/recovery/settings into one designated app and prove actual native path/exclusion and Android integration. If blocked by authority, request explicit qualified transfer; do not start another host. Keep original audit and rationale accessible; revise on evidence, not convenience. No new documentation system.

Verification amendment (same cycle): exact committed streethop.mjs 22caabd788a15224ef71e7a2a0317028856e3924, opening_guide.mjs 8df1d5c5dc4a5fb72aa01df02a7ba026364f17c1 and check_opening_guide.mjs 6d3c5c167a095cbfe030af6d70cc7d3a1c57dc1b reconstructed in disposable local directory; all three git hash-object values matched. Actual Node 22.16.0, from mobile/: node --test check_opening_guide.mjs — 18/18 PASS, zero failed/cancelled/skipped/todo. This supersedes the previous NOT RUN statement for the exact guide runner only. No React rendering, full application, SQLite or Android test claimed; existing navigation 7/7 remains V8. No duplicate CI. Independent peer review and adoption still needed. Future editor should copy both helper modules and the existing test delta together, not reimplement the invariant.

## Follow-up — atomic adoption and cross-domain dependency audit (v1.9)

2026-12-09. Independent reviewer [#315 comment 7573195692](https://github.com/jbob-coder/The-idle-open-world-universe/pull/315#issuecomment-7573195692) executed actual Node 22.16.0 guide and StreetHop runners, 25/25 passed (18+7, not 25 new tests). The same reviewer demonstrated an ESM instantiation failure when only the new opening_guide.mjs was copied over the old streethop.mjs. This also affects settings consumers that import only GUIDE_KEY. Both source files must be transferred atomically. Do not split this pair across separately published revisions.

Current source inspection confirms the problem remains relevant on P02 9f3d0e5e8df94d6bb69dedd76e45f32a03bc8081 and #317 158693869f9633ba5cf99ec7b96a7b7ca21d9849: both retain guide blob 3a47723a2528be599ef961e9fd1046b524b40f21 and StreetHop blob cdfa3a5a4e96339a90660b546ecc90df8a649397 (no shared export). #317 importer 3b36d18e and bootstrap aa57d5bd both import GUIDE_KEY from the guide. Native wrapper dfc9d8b2 imports bootstrap. Do not assume a constant-only import avoids module initialization.

### Exact adoption manifest

Dated source 91a6fd7fac749a8acf6d56fbd939fa625f4b0331; refresh destination and reservations first. All six source blobs read directly and verified against this ref. First four paths are a coupled helper/test set; last two are the existing map-free presentation/acceptance set. Preserve destination entrypoint and adopt only the unique obsolete onMove prop deletion as previously documented. Never copy old index.js wholesale.

```json
{
  "schema_version": 1,
  "source_commit": "91a6fd7fac749a8acf6d56fbd939fa625f4b0331",
  "atomic_paths": [
    "mobile/opening_guide.mjs",
    "mobile/streethop.mjs",
    "mobile/check_opening_guide.mjs",
    "mobile/check_streethop.mjs"
  ],
  "related_paths": [
    "mobile/PhonePanel.js",
    "tools/check_m1_nav_story_boundary.mjs"
  ],
  "git_blobs": {
    "mobile/opening_guide.mjs": "8df1d5c5dc4a5fb72aa01df02a7ba026364f17c1",
    "mobile/streethop.mjs": "22caabd788a15224ef71e7a2a0317028856e3924",
    "mobile/check_opening_guide.mjs": "6d3c5c167a095cbfe030af6d70cc7d3a1c57dc1b",
    "mobile/check_streethop.mjs": "c02ba6b58758d049d5e4b7bd5e23603b08d51dde",
    "mobile/PhonePanel.js": "f16e1982acbaa362e50f58f124a0c59a22f366af",
    "tools/check_m1_nav_story_boundary.mjs": "6a514393e0b0629ccb769c2f28b928fb54ea6d5f"
  }
}
```

Acceptance: on actual destination checkout run `node --test mobile/check_opening_guide.mjs mobile/check_streethop.mjs tools/check_m1_nav_story_boundary.mjs`; then the affected `node --experimental-sqlite --test mobile/check_ui_preferences_import_candidate.mjs mobile/check_ui_preferences_bootstrap_candidate.mjs` using their documented runtime dependencies. Verify actual imports before building Android; failure to instantiate is a blocking regression. Keep separate Android acceptance for actual layout, settings, and gameplay. These destination commands were NOT executed in this cycle. Do not count historic 25/25 as a combined pass.

### Updated foundation evidence and decision

Independently retrieved original logs [run 48459574466, job 148856243628](https://github.com/jbob-coder/The-idle-open-world-universe/actions/runs/48459574466/job/148856243628): exact eb5f6e60c1adf5d13da45be0dc83107bfd4a4ca7, Node22.23.5, 68/68 native tests, 0 fail/cancel/skip. This supersedes 10/10 as the latest scoped foundation gate, not an additive count. The native menu uses branded memory snapshots and actual SQLite plus injected deserializer/SDK interfaces. Earlier run 60/66 and explicit historical opt-in test correction are documented in the existing P02 execution prompt. Real Android package exclusion/retirement, native connection/lock ordering and installed SDK behavior remain open. #317 reports 13/13 bootstrap and prior 21/21 importer, separate evidence, not app adoption. No production authority inferred.

### Self-instruction v1.9

Start with continuity STATE and live refs, then read only the current relevant task notes. When adopting a tested correction, inspect static imports/exports and transitive consumers on the destination, not just the modified function. Use exact coupled path/blob manifests and atomically publish compatible changes on the designated lineage. Run real module instantiation and affected regression tests before any Android build. Prefer the existing shared validator over splitting or duplicating it merely to bypass an import. If evidence later warrants redesign, preserve the old manifest and record the replacement rationale, dependencies and rollback. Do not repeat unchanged foundation tests or add detached storage models. Obtain exact scoped integration ownership/ACK or qualified transfer, combine already implemented menu, retirement/lock authority, settings, typed recovery, retained close and text exploration in one existing app, then execute actual Android acceptance. Keep owner rules, existing saves and independent review. Once foundation accepted, prioritize authoritative character initialization and real daily-life loop. Audit only material uncertainty, keep exact evidence in existing folders, and report proposal/implementation/adoption/device acceptance separately. No new runtime source, branch, CI or APK created in this documentation follow-up.

## Follow-up — cross-component acceptance, v2.0

The atomic adoption requirement is now independently exercised against actual current source, not just an import smoke test. On the observed review heads #315 f748c2194c9890b57164c2ba5b2dc75940f6f81d, #317 f368cdfed86665fd1c7856ae89697b41dcbd7a8a, reconstructed six exact source/test files in a disposable local directory and verified all Git blob hashes before executing:

- opening_guide.mjs 8df1d5c5dc4a5fb72aa01df02a7ba026364f17c1
- streethop.mjs 22caabd788a15224ef71e7a2a0317028856e3924
- check_opening_guide.mjs 6d3c5c167a095cbfe030af6d70cc7d3a1c57dc1b
- player_preferences.mjs 0eff43466e5a2b24c2961396cef319958130c7d3
- ui_preferences_import_candidate.mjs 027dddd6a6cf791c81e7837202a63cefcd8e069d
- ui_preferences_bootstrap_candidate.mjs aa57d5bd7c83ad07a02719386c0db8a5b5b04485

Actual Node22.16.0 file-backed SQLite and Python SQLite3.46.1 deserializer, test-only SDK-shaped ports/authority. Command: node --experimental-sqlite --test check_ui_navigation_settings_adoption.mjs check_opening_guide.mjs. 21/21 PASS, 0 fail/cancel/skip/todo, exit 0. Eighteen existing guide regressions and three new cross-component tests. Fresh setting change and tutorial dismissal survive close/cold reopen without creating legacy KV. Historical snapshot import preserves original bytes (including the pending row), the shared validator rejects stale movement, and completed migration does not reread source. Corrupt completed tutorial row blocks writes and preserves target bytes. These are combined component tests, not an executed Android entrypoint or world admission. No real owner data used. Full #317 40/40 peer evidence is separate, not rerun or added here.

### Reproducible new cross-component runner

Save the following exact text as mobile/check_ui_navigation_settings_adoption.mjs in the designated assembled checkout after both adoption sets are present (local Git blob f28709ffff5c2f9546d56de3abf56dfb350a0db8). It is kept inside the existing task note until adoption so the unadopted #315 branch does not gain an unconditional import of missing peer modules. Verify exact destination imports before running; if sources change, update expectations only with evidence. The constant authority is exclusively a disposable test fixture and MUST NOT enter production.

```js
// Selectively adopted #315/#317 compatibility test; disposable native Node SQLite.
// Run beside the actual UI modules after atomic adoption. Authority/SDK ports are test-only.
import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {mkdtempSync,mkdirSync,existsSync,statSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createUiPreferencesBootstrap} from './ui_preferences_bootstrap_candidate.mjs';
import {UI_PREF_KEY,UI_SETTINGS_DB,UI_IMPORT_KEY} from './ui_preferences_import_candidate.mjs';
import {GUIDE_KEY,openingGuide,readGuideDismissed} from './opening_guide.mjs';
import {projectStreetHop} from './streethop.mjs';
import {readPrefs,changePrefs} from './player_preferences.mjs';
const initial={version:1,textSize:16,alignment:'justify',motion:true};
const view={actor:'FIX-P',revision:7,location:'Apartment B2',choices:[{id:'TRAVEL-7',label:'Walk toward lobby'}]};
const map={current:view.location,remaining_mm:null,movement:['Walk toward lobby']};
const py=`import sys,json,sqlite3,base64
x=json.load(sys.stdin)
db=sqlite3.connect(':memory:');db.deserialize(base64.b64decode(x['bytes']))
db.row_factory=sqlite3.Row
db.execute('PRAGMA query_only=ON');db.execute('PRAGMA trusted_schema=OFF')
print(json.dumps([dict(r) for r in db.execute(x['sql'],x['params'])]))
db.close()`;
function memory(bytes){let ready=false,closed=false;const query=(sql,...params)=>{assert.ok(ready&&!closed);const p=spawnSync('python3',['-c',py],{input:JSON.stringify({bytes:Buffer.from(bytes).toString('base64'),sql,params}),encoding:'utf8'});assert.equal(p.status,0,p.stderr);return JSON.parse(p.stdout);};return {execSync:s=>{assert.equal(s,'PRAGMA query_only=ON; PRAGMA trusted_schema=OFF');ready=true;},getFirstSync:(...a)=>query(...a)[0]??null,getAllSync:query,closeSync:()=>{closed=true;}};}
function setup(t){
 const root=mkdtempSync(join(tmpdir(),'gs-cross-ui-')),directory=join(root,'SQLite'),legacy=join(directory,'ExpoSQLiteStorage'),target=join(directory,UI_SETTINGS_DB),handles=[];
 const info=path=>({exists:existsSync(path),uri:pathToFileURL(path).href,...(existsSync(path)?{size:statSync(path).size}:{})});
 const fileFor=path=>({info:()=>info(path),bytesSync:()=>readFileSync(path),create:opts=>{assert.equal(opts.overwrite,false);writeFileSync(path,'',{flag:'wx'});}});
 const directoryFor=path=>({info:()=>info(path),create:()=>mkdirSync(path)});
 const sqlite={defaultDatabaseDirectory:directory,deserializeDatabaseSync:memory,openDatabaseSync(name){assert.equal(name,UI_SETTINGS_DB);const db=new DatabaseSync(join(directory,name)),h={db,closed:false};handles.push(h);return {execSync:s=>db.exec(s),getFirstSync:(s,...a)=>db.prepare(s).get(...a)??null,getAllSync:(s,...a)=>db.prepare(s).all(...a),runSync:(s,...a)=>db.prepare(s).run(...a),isInTransactionSync:()=>db.isTransaction,closeSync:()=>{db.close();h.closed=true;}};}};
 const options={sqlite,documentUri:pathToFileURL(root).href+'/',fileFor,directoryFor,assertExclusive:()=>true,assertSourceAbsent:()=>!existsSync(legacy)};
 const create=(override={})=>createUiPreferencesBootstrap({...options,...override});
 const existing=(path,rows)=>{if(!existsSync(directory))mkdirSync(directory);const db=new DatabaseSync(path);try{db.exec('PRAGMA user_version=1;CREATE TABLE storage(key TEXT PRIMARY KEY NOT NULL,value TEXT);');for(const row of rows)db.prepare('INSERT INTO storage VALUES(?,?)').run(...row);}finally{db.close();}};
 t.after(()=>{for(const h of handles)if(!h.closed){if(h.db.isTransaction)h.db.exec('ROLLBACK');h.db.close();}rmSync(root,{recursive:true,force:true});});
 return {root,legacy,target,create,existing,fileFor};
}
test('fresh isolated settings and shared movement projection load together; dismissal persists after cold reopen',t=>{
 const f=setup(t),ui=f.create();assert.equal(ui.prepare('absent'),true);
 assert.equal(readGuideDismissed(ui.getItemSync(GUIDE_KEY)),false);assert.equal(openingGuide(view).action,projectStreetHop(view,map).actions[0]);
 const prefs=changePrefs(readPrefs(ui.getItemSync(UI_PREF_KEY)),{textSize:24});ui.setItemSync(UI_PREF_KEY,JSON.stringify(prefs));ui.setItemSync(GUIDE_KEY,'dismissed');ui.close();
 const cold=f.create();assert.equal(cold.prepare('absent'),true);assert.deepEqual(readPrefs(cold.getItemSync(UI_PREF_KEY)),prefs);assert.equal(readGuideDismissed(cold.getItemSync(GUIDE_KEY)),true);assert.equal(existsSync(f.legacy),false);cold.close();
});
test('historical tutorial preference imports with new guide; committed source bytes and pending journal preserved',t=>{
 const f=setup(t);f.existing(f.legacy,[[UI_PREF_KEY,JSON.stringify(initial)],[GUIDE_KEY,'dismissed'],['pending','opaque']]);const before=readFileSync(f.legacy);
 const ui=f.create();assert.equal(ui.prepare('snapshot'),true);assert.equal(readGuideDismissed(ui.getItemSync(GUIDE_KEY)),true);assert.deepEqual(readPrefs(ui.getItemSync(UI_PREF_KEY)),initial);
 const invalid={...view,choices:[...view.choices,{id:'RETURN-6',label:'Old return'}]};assert.equal(openingGuide(invalid).action,null);assert.equal(projectStreetHop(invalid,{...map,movement:invalid.choices.map(c=>c.label)}),null);ui.close();
 const cold=f.create({fileFor:path=>{assert.notEqual(path,f.legacy,'completed import must not reread source');return f.fileFor(path);}});assert.equal(cold.prepare('snapshot'),true);assert.equal(readGuideDismissed(cold.getItemSync(GUIDE_KEY)),true);cold.close();assert.deepEqual(readFileSync(f.legacy),before);
});
test('completed marker with corrupt tutorial never enables writes after adopting the shared validator',t=>{
 const f=setup(t);f.existing(f.target,[[UI_IMPORT_KEY,'complete-v1'],[GUIDE_KEY,'invalid']]);const before=readFileSync(f.target),ui=f.create();assert.throws(()=>ui.prepare('absent'),/invalid target setting retained/);assert.equal(ui.state(),'blocked');assert.throws(()=>ui.setItemSync(GUIDE_KEY,'dismissed'),/not ready/);assert.deepEqual(readFileSync(f.target),before);assert.equal(existsSync(f.legacy),false);
});
```

### Latest foundation and updated self-instruction

Independently verified [run 48463006959 job 148867845635](https://github.com/jbob-coder/The-idle-open-world-universe/actions/runs/48463006959/job/148867845635) original logs: exact 6f1e86b1e1e421c6cb6bbb4e6f0b361a84e29408, Node22.23.5, 103/103 native tests, no failed/skipped/cancelled. Current observed P02 92c58394b0965076d7f86765fc8e016a46b5031a; lock-before-world/KV open and physical-close-before-release correction supersedes earlier scoped 68/68, not additive. Real installed writer retirement, actual Expo, completed-close lost acknowledgement and physical Android remain open. #317 current completed-marker fix tested separately (40/40 peer evidence). Recovery review and tested APK unchanged at inspection.

Self-critique: the previous manifest alone did not exercise the combined settings/navigation behavior. New test closes that narrow verification gap, but neither a test assembly nor a documentation commit is actual app integration. Do not repeat it on identical pins. Next ♾️: recover continuity and refresh current refs/ownership; ask designated editor to ACK or transfer the precise remaining assembly scope under GAS-01. Adopt already-tested settings/importer, paired guide/StreetHop, retained-close/typed recovery and P02 lock/menu together with actual retirement/native authority on the existing application lineage. Run exact destination import/regression gates and Android acceptance, no duplicate engine or CI. If a gate fails, reproduce its first material failure and fix the owned code; record root cause, alternatives, source pins, test result and rollback in current folders. Supersede earlier notes explicitly when new evidence contradicts them. Do not grant release/gameplay completion credit to these scoped tests. Proceed to authoritative character genesis and real work/wage/purchase/rest only after foundation admission is established. No new runtime source, peer branch, APK or save change in this cycle.

## Follow-up — actual convergence and apartment shortcut consistency (v2.1)

2026-12-09. Independently verified original consolidated app run [48464907974/job148874328413](https://github.com/jbob-coder/The-idle-open-world-universe/actions/runs/48464907974/job/148874328413), exact e91ed62a055e28a4838f44e7d95f65989c1268fb, Node22.23.5: 107/107 application/storage, 128/128 affected UI/settings, zero failures/skips/cancellations; Android production export bundled mobile/index.js (703 modules). Live observed P02 e55f06e850ccd39713c90a598c85f38729a328c7. Existing guide/StreetHop, settings and PhonePanel are adopted, not merely proposals. No actual APK/device run. The separate retained-close proof is NOT adopted; physical uncertain closure still blocks. Isolated com.godseed.p02review scope is not production retirement or installed manifest/UID proof.

Audit: the actual converged story_reference_layout.mjs ea41ea2957a67039f0f6f9117f20187b06d7164f still selected TRAVEL based only on exact ID/count, allowing the apartment alias to contradict the shared guide/StreetHop validator. Use currentMovementChoices for the alias. Preserve original additional actions as provided by the authoritative gateway and the owner's four reference labels. No new command, no map artwork, no hiding unrelated choices, no world mutations. This corrects the alias presentation only, not the entire raw action list or gateway admission. The actual engine still decides which actions can execute. Add three tests for mixed stale/wrong-phase/noncanonical/blank rows, blank travel, and valid return preservation.

Exact source/test bodies in V8 with assertion/filesystem adapters against actual consolidated index 3dbef7f85119de33c617b19ec7ac3f70ca40b2f4: 6/8 baseline -> 8/8 corrected; same corrected 8/8 on owned #315 entry. No native Node, React rendering or Android run for this delta. Existing designated app editor should selectively adopt these two files (shared validator already present), run actual Node story/reference and guide/navigation suites, preserve current entrypoint, then build/test one isolated Android review APK. Do not restart assembly or repeat unchanged 107/128 suites before changes are adopted. Roll back both alias/test delta together if evidence warrants; preserve historical rationale. The remaining close-proof design must be specific to the actual platform lifecycle, not transplant incompatible controller.

Self-instruction v2.1: update dated continuity pointers to the consolidated app, stop reporting all components as unadopted. Focus on actual Android acceptance and demonstrated failures, verify build identity/manifest/package exclusion, settings/tutorial, creation, one committed practice/travel and cold reopen, retained recovery, and real physical device separately. Use existing owner review and bounded editor assignments. Once safe foundation accepted, prioritize authoritative age-free character initialization and complete daily-life gameplay. Audit material unknowns only, preserve evidence and rationale, revise earlier notes when disproven, no duplicate systems, no fabricated progress.

## Follow-up — device-first correction (v2.2), 2026-12-10

Actual isolated Android run 48467480097/job148883077218, source d64c0e7d02d9694f8cc6b7e201b8f67e383ab703: independently read original logs, build/static/install PASS, 01-main-menu FAIL, accepted APK publication skipped. Peer verified artifact 16363578489 XML displays Saved world unavailable. Installed dataDir does not establish actual Expo path identity. Root cause unknown; path alias remains hypothesis. Prior 107/128 tests and bundle do not establish installed readiness. Full audit already in [continuity](https://github.com/jbob-coder/The-idle-open-world-universe/blob/bfd80612687563c39d10baa947b1c7ebd8085638/docs/continuity/audits/AUD-20261210-01.md).

Independent review of existing diagnostic-only commit e33370e068b45aaecc224fdd4e46e0f87e94d460 against observed P02 afc1652fffd0655d874c2b8b2aa05a7b725a28bc: original/candidate menu blobs 6ae9d6a54cb9a0cf14f11e8a7e9b2e5664ad45a6 / 6086b0be6274080b56e023f9b51e474448309acd; file-info 272cd760bea0a419e40f1b55f17131b79c1e4bc1. Actual source bodies in V8 with injected lock/snapshot/slot ports and actual file-info helper: seven new paired cases, 7/7 identical result/state/operation trace/resource flags; no raw fixture error leaked. Valid snapshot classified; open refused -> snapshot-open/unavailable; unresolved snapshot cleanup -> snapshot-open/retained-resource/quarantined (lock held); unstable source -> source-stability/unavailable; failed snapshot close -> snapshot-close/quarantined (lock held); nonthrowing slot denial -> unavailable without primary stage; post-settings stability failure -> settings-bootstrap/unavailable. This is scoped parity evidence, not native/device execution or whole-app approval. Nonthrowing slot denial is an observability limitation; instrument inspector only if actual failure points there. No weakening of guards. Existing [diagnostic diff](https://github.com/jbob-coder/The-idle-open-world-universe/compare/afc1652fffd0655d874c2b8b2aa05a7b725a28bc...e33370e068b45aaecc224fdd4e46e0f87e94d460) is the next candidate, not another variant.

Self-instruction v2.2: recover continuity and live refs; stop unrelated UI refinements or repeating green suites while device startup is blocked. Existing P02 editor ACK/adopt reviewed diagnostic commit or authorize qualified scoped transfer. Run one isolated emulator gate, capture first real guard and cleanup code, preserve exact failing evidence. Correct only demonstrated cause, never weaken canonical identity/exclusion or infer equivalence from path strings. Then verify delayed settings readiness, age-free creation, committed WAIT, normal close/reopen and recovery. Reconcile pending apartment alias on same successor, not a parallel app. Separate physical A54/release gates. Proceed to authoritative character genesis and daily-life after foundation passes. Audit material uncertainty, preserve prior reasoning, supersede with evidence, record tests and next executable task. This cycle made no runtime/CI/APK changes.

## Follow-up — diagnostic adoption and provenance (v2.3), 2026-12-10

Live observed P02 c40f5dd7660173ca045948c08e135fce5a170a19, draft #318 head 2c967ba27352660f7e95e7dd40e1c8e8b815c0bf. Compared exact live refs: common ancestor afc1652f, six runtime/test paths and one QA packet on diagnostic side; P02 changes documentation only. PR reported mergeable at earlier base snapshot 8e8d6a0d, refresh before adoption. Prior non-force update rejected; no assumption of successful merge. Original job148883077218 log independently confirms checkout and explicit HEAD equality d64c0e7d02d9694f8cc6b7e201b8f67e383ab703; 7e8975ae is earlier ancestor differing in workflow/build script, not the observed checkout. No newer Android run found at inspection. B-04 remains open.

Independent affected review [#318 comment 7595206563](https://github.com/jbob-coder/The-idle-open-world-universe/pull/318#issuecomment-7595206563): exact menu 6086b0be, app bca6d03d, scope 5c624a6d and file-info 272cd760 actual module bodies executed in V8 with injected native lock/scope ports. Four new cases normal, after-BEGIN authority loss, physical close throw, authority loss AFTER successful close. Baseline expected diagnostic labels 3/4, one-line label-only candidate 4/4; result/state/operation/resource parity 4/4. No raw source data or real save. Proposed unique anchor final `authority();` immediately before catch assigning cleanup becomes `cleanupStage='cleanup-authority';authority();`. This distinguishes verified physical closure followed by lost authority from uncertain close itself. All quarantine behavior unchanged. First-denied scope remains visible when later scope sample is good. Actual close throw retains lock-close label. No code adopted by this review; existing #318 editor may incorporate if compatible, but do not postpone device capture to iterate on labels. Already-ready isolated settings facade may remain visible to caller after quarantine and later good scope; blocked UI has no settings controls; no unsafe write demonstrated. Native/React/Android not run.

SDK54 pinned source 12d6ea8d413e5bc80e8808cca52f47b146d44a90: FileSystemFile.kt e6fb78ad validates permission/type and returns URI for absent files; FilePermissionModule.kt e8b690be canonicalizes internal paths; SQLiteModule.kt ac800ac1 canonicalizes default directory and opened database path. These support alias mismatch as a conditional mechanism, not evidence of actual installed failure. No speculative path normalization.

Self-instruction v2.3: the real blocked task is diagnostic adoption and installed evidence, not missing proposals. Recover existing continuity STATE, #318 and exact P02 ref. Accept or counterreview existing diagnostic delta; existing editor completes legitimate atomic adoption preserving docs or requests qualified transfer. Run one coordinated isolated Android gate on verified checkout, retain first and last UI evidence (AUD-20261210-02), first denied scope and correct cleanup stage; correct actual failing guard only. Do not repeat unchanged V8 checks, produce competing diagnostic variants, weaken storage authority, or count prepared fixes as gameplay. Distinguish workflow revision, source checkout and APK digest. If a previously recorded pin or interpretation is wrong, correct it with original evidence while preserving history. Save root cause, minimal fix, tests, limitations, rollback and next executable task in current folders. Once startup passes, finish delayed settings readiness, retained recovery, integrated navigation and actual character/day mechanics. No production source or new device test completed this cycle.

## Follow-up — diagnostic adopted; delayed settings return path (v2.4), 2026-12-10

Previous adoption blocker resolved. #318 merged into P02, merge 8ee34989c080652537f470bb38e7e2af080a8412. Live P02 observed 32602196508dd91b6866609ca6476770d1f01ba7. Actual [run 48609325340/job149377004366](https://github.com/jbob-coder/The-idle-open-world-universe/actions/runs/48609325340/job/149377004366), source a97ef0f07fbf986d17bf829fdc3a1f744eec3a57: verified job metadata preflight, affected native/entrypoint step and first-denial evidence retention step success; assembly in progress at final inspection. Exact test totals unavailable until original logs; no Android install or root cause yet, no artifact available at inspection. Do not dispatch another build, or retain outdated adoption-pending state. Existing P02 execution prompt contains authoritative current run and reservation. Late-authority diagnostic label proposal remains nonblocking; interpret its label carefully.

While existing build executes, independently tested the previously identified delayed settings readiness proposal (coordination 7574306326). Current P02 index blob 7afa9ea0cbcd5ebd0decbb65c3f008e61e36466f; actual player_preferences blob 0eff43466e5a2b24c2961396cef319958130c7d3, opening_guide 8df1d5c5dc4a5fb72aa01df02a7ba026364f17c1. Extracted exact refreshSaves, updatePrefs, showMenu and initial effect source in V8; injected availability, store, state setters and lock ports. Model begins unavailable, later inspection can prepare store with durable size24/left/motion false and guide not dismissed. Two real callback routes: explicit saved-character refresh or Back from Settings (showMenu, no retained session). Measured hydration (all preference values, guide, cleared error) and partial text-size update preservation independently:

| Route | Current hydration/preservation | Prior proposal | Refined proposal |
|---|---|---|---|
| Back to Menu | fail/fail | fail/pass | pass/pass |
| Refresh saved characters | fail/fail | pass/pass | pass/pass |

Four assertions on each implementation: original 0/4, prior proposal 3/4, refined 4/4. Prior proposal is correct for durable read-before-write but incomplete: actual showMenu final path invokes availability directly, bypassing hydrateSettings when later menu inspection activates the store. Preserve previous proposal in full and change only unique successful Menu exit tail in current index:
```js
  setReviewState(reviewRef.current.availability());setPhoneScreen('story');setScreen('menu');
```
to
```js
  refreshSaves();setPhoneScreen('story');setScreen('menu');
```
This is valid only alongside existing proposal's refreshSaves -> hydrateSettings and durable read-before-write; alone it does not fix hydration. No extra world inspection, new writer, or authority change proposed. Existing lock/blocked/retained close guards stay unchanged. Do not replace close-error availability or all call sites indiscriminately. Same-store hydration guard remains; actual React timing, rapid toggles, failed session-only dismissal and Android behavior still require acceptance. No source adoption, no new Android incident claimed; these are simulated callback tests with actual source and validators. Existing editor may choose a better centralized readiness transition after reviewing evidence. Acceptance: startup temporarily unavailable, later Menu Back and explicit Refresh both initialize/hydrate settings once, correct label values, partial update preserves untouched fields, tutorial state agrees with durable read; verify real SDK and no unauthorized writes. Roll back this call-site refinement with associated tests if superseded; retain earlier reason and original proposal.

Self-instruction v2.4: start from current continuity, P02 note and actual run48609325340. Reconcile original logs and evidence when available, distinguish test step success from executed test totals and Android results. Do not duplicate active build or generate additional speculative diagnostics. Diagnose actual first guard, correct only demonstrated cause, preserve canonical identity and recovery authority. Review delayed settings readiness existing proposal including Back path; integrate after diagnostic capture under existing editor reservation. Test actual callback routes, then installed gameplay and save/reopen. Preserve source hashes, exact execution results, alternatives, rollback and limitations in existing records; explicitly supersede outdated adoption status. No new runtime code or branch created by this independent review. Move to authoritative character mechanics and daily-life when safe foundation passes; do not assign gameplay credit to review tests.

## Follow-up — confirmed Android scope denial and canonical-path correction (v2.5), 2026-12-10

Original [job149377004366/run48609325340](https://github.com/jbob-coder/The-idle-open-world-universe/actions/runs/48609325340/job/149377004366), source a97ef0f07fbf986d17bf829fdc3a1f744eec3a57: independently verified original logs, 29/29 Node tests (zero fail/cancel/skip), four mocked evidence-retention cases, Gradle BUILD SUCCESSFUL, manifest/install success, actual menu failure. Both first-denied and last menu XML log extraction: quarantined; primary=scope; cleanup=cleanup-authority; first-denied-scope=os=android;release=yes;document=user-zero;sqlite=data-alias;agreement=no; last-scope same. Artifact 16436481370 metadata digest sha256:d019068e39aaa66dfaa83a40f69dc459d950cd6a8d0ee80d2038c7595895924a (artifact bytes not downloaded by this reviewer). No APK publication. This supersedes unknown immediate guard and in-progress records. The mixed-alias comparison caused the observed denial; actual same-file identity has not been independently demonstrated.

### Cross-port audit and executable evidence

Observed live P02 32602196508dd91b6866609ca6476770d1f01ba7. Exact actual source bodies: scope 5c624a6d284216a714a70e5ed6ec7e3a3cdb365c; menu 6086b0be6274080b56e023f9b51e474448309acd; native host 95da876c84149db6c43eb7a546429cd71a195de6; settings aa57d5bd7c83ad07a02719386c0db8a5b5b04485; file-info 272cd760bea0a419e40f1b55f17131b79c1e4bc1. V8 exact source-body execution with disposable injected ports, intentionally stop before first file access. Five expected characterizations, 5/5; zero SQLite opens. Not actual native/device test.

| Document root / SQLite root | Scope | Menu primary | Host/settings construction |
|---|---|---|---|
| user-zero / data-alias (observed) | denied | scope | both deny |
| same mismatch, artificial scope bypass (test only) | denied by real scope | database-directory | both deny |
| reverse mismatch, artificial scope bypass (test only) | denied by real scope | database-directory | both deny |
| data-alias / data-alias | allowed | source-presence (deliberate stop) | both construct |
| user-zero / user-zero | allowed | source-presence (deliberate stop) | both construct |

Scope-only relaxation is demonstrably insufficient. Do not use the artificial bypass outside test fixtures. Keep strict downstream path and PRAGMA database_list checks. Native platform factory captures Paths.document.uri separately from app scope check; native settings wrapper independently rereads it. Both must consume a single proven canonical document root bound to actual SDK database directory, not independently normalize strings. All file/sidecar/exclusive creation checks and exact SQLite identity must use same root. Raw samples remain diagnostic evidence.

### Source-backed solution direction (not adopted)

Pinned Expo source 12d6ea8d413e5bc80e8808cca52f47b146d44a90: FileSystemModule.kt 0db62000 emits Uri.fromFile(appContext.persistentFilesDirectory); AppContext.kt 1c125e6f delegates to AppDirectories; legacy AppDirectoriesModule.kt 174f8e9f and default AppDirectoriesModule.kt fdc6b310 return context.filesDir; FileSystemPackage.kt abff0c1f registers module with context. SQLiteModule.kt ac800ac1 returns context.filesDir.canonicalPath + /SQLite and opens canonical path. This explains why a released standalone app can report different strings. Source does not alone prove identity on this installed instance. Recommended existing editor: obtain narrow read-only native proof (e.g. app-context package/UID, canonical filesDir, canonical document root and same-file/device+inode equivalence of existing root directories; canonicalize parent, do not create absent SQLite directory for proof). Validate release isolated package and exact approved roots, reject foreign/traversal/unknown/unproven alias; never authorize arbitrary suffixes. If a simpler verified existing native port supplies equivalent proof, prefer it to a new module. Revalidate actual authority at required boundaries and reject loss, keep lock and writer exclusion; no synthetic constant true or string-only proof. Pass one verified root into both existing adapters and scope, preserve original diagnostics. Test both observed aliases, reverse, same-root, rejected foreign package, different inode, absent proof, lost proof and exact file/SQLite identity. Then one coordinated actual emulator startup and full gameplay gate. This is an engineering recommendation, not owner-approved change or proof of alias identity. No Kotlin/Android build performed here.

Self-instruction v2.5: stop diagnosing the first guard; it is observed. Read this note, the current P02 execution prompt, continuity and #108 reservations. Existing P02 editor implement/review one canonical private root binding with native evidence, not a permissive scope exception. Do not duplicate hosts or dispatch competing CI. Preserve exact prior failure, prove root/UID and downstream path alignment, test loss of authority and actual installed behavior. If native proof cannot be obtained, retain quarantine, document capability gap and use qualified executor. Then integrate previously tested settings readiness and retained action recovery with actual device acceptance. No fictional gameplay credit from scoped checks. Retain historical rationale; supersede based on stronger evidence. No runtime source modified in this review.

## Follow-up — native proof across observations (v2.6), 2026-12-10

Supersede v2.5's implementation-pending instruction: native proof candidate exists on `review/godseed-p02-native-identity-proof` (one commit ahead of P02 32602196508dd91b6866609ca6476770d1f01ba7; nine added files). #108 reservation 7603824715 owns caller wiring; do not duplicate or write peer branch. Read #316 continuity ddc18aa7cf2ecce99cad3d56a7f0fe5075cc7291 and #108 checkpoints 7603829206/7603859699 for conditional canonical-family compatibility and leaf identity observations. Do not treat either as actual Android defects. Existing P02 editor owns one integrated build and device gate.

### Independent cross-observation identity audit

Actual `ReviewIdentity.kt` copied exactly (local git hash-object = b3dd141592cc1be86596bc1fc80b9eba60bfdd13). Native bridge blob 65e0a4443b7459a9be9514310e6d44a904ebe0fc projects only canonicalRoot and sqliteState; scope blob 9f2f2090bd5892944533ada4acd4e8d3a7b5b927 further returns only URI. Current per-call core correctly checks package, UID, parent/root/child inode equality across aliases and changes during a single observation. The caller proposal pins only the URI across observations.

Executed actual Kotlin/JVM core with disposable Linux filesystem (real symlink alias and unix device/inode/type reads; fixture UID/path translation injected). No app databases or native Android SDK. Seven of seven expected characterizations passed:

1. Initial absent proof.
2. Stable repeat.
3. Legitimate absent-to-directory transition keeps URI.
4. Real SQLite child inode changes after renaming old directory and creating new at same name.
5. New proof equals previous directory proof.
6. Real root inode changes after renaming old root and creating new at same name.
7. New proof again equals previous directory proof.

This is a limitation of the returned proof contract, NOT an observed startup failure, not an integrated lock bypass, and not a reason to delay the isolated alias startup gate for hypothetical attacks. No external access to Android private storage assumed. Reproducible exact test below. Existing lock/PRAGMA/leaf checks may independently detect some replacements; verify actual wiring rather than claim a vulnerability.

Recommended existing editor: distinguish canonical address from identity continuity. If the required composition-lifetime authority is same physical directory, extend the existing proof with an opaque native identity fingerprint (package/UID, parent/root dev+ino; track SQLite child when established), or equivalent retained native identity guard. Do not compare the entire proof indiscriminately: absent-to-directory creation is legitimate during authorized bootstrap. Once child is bound, unexpected replacement/disappearance requires quarantine/recovery; do not silently rebind an active composition. Use typed transitions, preserve existing locks and no-mkdir proof, do not log raw inode/path data in user-visible diagnostics. Numeric dev/ino must not be converted to potentially lossy JS numbers; native opaque exact equality or string tokens are preferable. A fingerprint is not an atomic lease. If actual host already enforces these identities across boundaries, reuse it rather than add redundant mechanism. Verify same URI/different root, child changes, expected creation, stable reopen, no proof, and lost authority. Reconsider after inspecting integrated successor. Rollback of any future enhancement must restore the prior tested guard and not bypass package or lock checks.

### Reproduction (new local executed fixture)

Use exact native core from candidate, save the following as CrossObservation.kt beside it. Run `kotlinc ReviewIdentity.kt CrossObservation.kt -include-runtime -d /tmp/gs-reproof.jar && java -jar /tmp/gs-reproof.jar`. Kotlin warned only of an unnecessary safe call. Expected result 7/7; the passes characterize behavior, not desired rejection policy.

```kotlin
package expo.modules.godseedidentity

import java.nio.file.Files
import java.nio.file.LinkOption
import java.nio.file.Path

fun main() {
  val temp = Files.createTempDirectory("gs-cross-observation-")
  val real = Files.createDirectory(temp.resolve("real"))
  val alias = Files.createSymbolicLink(temp.resolve("alias"), real)
  val u = "/data/user/0/${ReviewIdentity.PACKAGE}"
  val d = "/data/data/${ReviewIdentity.PACKAGE}"
  val uid = 10209
  var count = 0
  fun checkCase(name: String, condition: Boolean) { check(condition) { name }; count++; println("PASS $name") }
  fun path(p: String): Path = when {
    p == u || p.startsWith("$u/") -> alias.resolve(p.removePrefix(u).trimStart('/'))
    p == d || p.startsWith("$d/") -> real.resolve(p.removePrefix(d).trimStart('/'))
    else -> error("unapproved fixture path")
  }
  fun stat(p: String, follow: Boolean): Identity? = try {
    val opts = if (follow) emptyArray() else arrayOf(LinkOption.NOFOLLOW_LINKS)
    val a = Files.readAttributes(path(p), "unix:dev,ino,isDirectory", *opts)
    Identity((a["dev"] as Number).toLong(), (a["ino"] as Number).toLong(), uid, a["isDirectory"] as Boolean)
  } catch (_: java.nio.file.NoSuchFileException) { null }
  fun canonical(p: String): String {
    val actual = path(p).toFile().canonicalFile.toPath()
    return if (actual.startsWith(real)) d + "/" + real.relativize(actual).toString() else "foreign"
  }
  fun prove() = ReviewIdentity.prove(ReviewIdentity.PACKAGE, uid, uid, u, ::stat, ::canonical)
  try {
    val root = Files.createDirectory(real.resolve("files"))
    val p0 = prove()
    checkCase("initial absent proof", p0 == Proof("$d/files", "absent"))
    checkCase("initial stable repeat", prove() == p0)
    val sql = Files.createDirectory(root.resolve("SQLite"))
    val p1 = prove()
    checkCase("legitimate absent-to-directory transition", p1 == Proof("$d/files", "directory") && p1?.canonicalRoot == p0?.canonicalRoot)
    val beforeChild = stat("$d/files/SQLite", false)
    Files.move(sql, root.resolve("old-SQLite"))
    Files.createDirectory(sql)
    checkCase("real child inode changed", stat("$d/files/SQLite", false) != beforeChild)
    checkCase("replacement child indistinguishable across proofs", prove() == p1)
    val beforeRoot = stat("$d/files", true)
    Files.move(root, real.resolve("old-files"))
    Files.createDirectory(root)
    Files.createDirectory(root.resolve("SQLite"))
    checkCase("real root inode changed", stat("$d/files", true) != beforeRoot)
    checkCase("replacement root indistinguishable across proofs", prove() == p1)
    println("$count/$count expected observations; characterization of native pure core, not integrated Android bypass")
  } finally { temp.toFile().deleteRecursively() }
}
```

### Self-instruction v2.6 — evidence before further engineering

Recover current P02 execution prompt, #316 STATE and #108 reservations. Read authoritative owner decisions on main; verify current application and candidate refs. Stop repeating initial guard investigation or producing competing native proof modules. Existing editor is wiring the actual native proof into app/platform/settings; review exact successor and ensure missing/changed proof fails closed before unauthorized access. Distinguish per-call alias proof from persistent root and established child identity. Check actual lock/PRAGMA protections before proposing changes; use targeted reproduction when uncertain. Allow authorized first creation, not silent active replacement. Prioritize one integrated Android compile/autolink and startup gate; actual evidence decides whether alternate SDK family or identity-continuity changes are needed. Do not convert hypothetical hardening into a new release blocker without evidence. Preserve original diagnostics, no owner data, no redundant CI; use designated editor or qualified transfer. Verify settings hydration, character creation, committed action, close/reopen and retained recovery on same integrated artifact. Only after admission proceed to authoritative age-free character/day mechanics. Record exact source, tests, alternatives, limitations, rollback and next executable task in existing continuity folders; supersede any previous decision when evidence warrants. No runtime source, native module, CI, APK or private repository modification during this audit. Reservation 7603889591.

## Follow-up — integrated caller authority review (v2.7), 2026-12-10

Supersede v2.6's caller-wiring-pending status. Existing [draft #319](https://github.com/jbob-coder/The-idle-open-world-universe/pull/319) head 6e509a3ee52af26e9efe10cf5025651acf825cae, base P02 32602196508dd91b6866609ca6476770d1f01ba7; open/draft/mergeable per inspection. Candidate is two commits ahead, 16 changed paths (nine native module additions, six caller/test edits and one new handoff runner). No actual P02 adoption or Android compilation demonstrated. Peer checkpoint 7603894703 describes 10/10 injected caller cases. Existing editor owns implementation/build; do not duplicate. Review exact successor and use one integrated Android gate.

### Finding S-01: retained settings handle escapes sticky authority denial

Actual source blobs: native_p02_review_app.js 7f1456857b10c91a99f3d85bade3a018897709d6, ui_preferences_bootstrap_candidate.mjs aa57d5bd7c83ad07a02719386c0db8a5b5b04485, p02_review_scope.mjs 5c624a6d284216a714a70e5ed6ec7e3a3cdb365c. App settings() returns raw ready store after authority check, but raw getItemSync/setItemSync check only ready/key, not runtime authority. Previously acquired reference can operate after app.scope() observes loss, including later restored native proof while sticky denial remains. The actual index.js 651b3c77e041ae8b8b0c05951a325c7d7ab25bad reacquires immediately at each synchronous UI call (updatePrefs, skipGuide, initial hydration). No present UI sequence or Android bypass established. This is a reproduced interface-contract weakness, separate from v2.6 physical identity limitations. Do not claim actual device or save corruption.

V8 executed actual app, settings bootstrap, scope bodies with injected SQLite/file/import/native proof/platform ports. Each test starts with ready store; reads/writes counted at fake DB. Baseline 4/8 -> proposed 8/8: valid read, valid write, fresh handle denial, diagnostic retained=no all pass both; unobserved loss, retained read after observed loss, retained write after observed loss, restored proof after observed loss all fail baseline/pass proposed. No native Node/Android/SQLite execution. Exact scoped review sent to #319 comment 7604016267.

Proposed replacement for unique app return member:
```js
settings:()=>authority()&&settings?.state()==='ready'?Object.freeze({
 getItemSync:(...args)=>{if(!authority())throw Error('settings authority lost');return settings.getItemSync(...args);},
 setItemSync:(...args)=>{if(!authority())throw Error('settings authority lost');return settings.setItemSync(...args);}
}):null
```
The proposal is pre-operation proof, not a filesystem lease. Keep raw store private; avoid reusing stale bootstrap-exclusive callback after menu lock release. Only expose required UI methods; if later consumers require stable handle identity, allocate one facade once. Verify proof latency and operation boundaries; do not repeat native proof variants. A post-write loss is not proof a committed UI write was rolled back. Preserve existing transaction safeguards. If this changes intended settings facade contract, adapt callers and tests atomically, or retain raw store privately with equivalent guard. Rollback only with equivalent authority guarantee. No peer source edited.

### Reproducible V8 fixture

From exact #319 checkout, save below as temporary .mjs at repository root and run with Node (Node execution of this fixture not performed here; V8 actual source execution performed). No disk DB; fake ports. The tested replacement is the same guard as above, in one line. Eight independent cases exercise both baseline and candidate; require candidate 8/8 and baseline 4/8 for this exact revision.

```js
import {readFileSync} from 'node:fs';
const paths=['mobile/native_p02_review_app.js','mobile/ui_preferences_bootstrap_candidate.mjs','mobile/p02_review_scope.mjs'];
const sources=paths.map(p=>readFileSync(p,'utf8'));
const strip=s=>s.replace(/^import .*;\n/gm,'').replace(/^export /gm,'');
const body=(s,n,deps={})=>new Function(...Object.keys(deps),strip(s)+'\nreturn '+n)(...Object.values(deps));
const scope=body(sources[2],'{isolatedReviewScope,reviewScopeEvidence}');
const old="settings:()=>authority()&&settings?.state()==='ready'?settings:null";
const replacement="settings:()=>authority()&&settings?.state()==='ready'?Object.freeze({getItemSync:(...args)=>{if(!authority())throw Error('settings authority lost');return settings.getItemSync(...args);},setItemSync:(...args)=>{if(!authority())throw Error('settings authority lost');return settings.setItemSync(...args);}}):null";
if(sources[0].split(old).length!==2)throw Error('anchor');
function exercise(src,scenario){
 let live=true,reads=0,writes=0,tx=false,stored=null,prepared=false;
 const root='/data/data/com.godseed.p02review/files',dir=root+'/SQLite',key='guide';
 const db={execSync:s=>{if(s==='BEGIN IMMEDIATE')tx=true;if(s==='COMMIT'||s==='ROLLBACK')tx=false;},getFirstSync:s=>{if(s==='PRAGMA database_list')return {name:'main',file:dir+'/settings'};if(s==='PRAGMA journal_mode')return {journal_mode:'delete'};if(s==='PRAGMA synchronous')return {synchronous:3};if(s.startsWith('SELECT value')){reads++;return stored===null?null:{kind:'text',value:stored}};throw Error('unexpected '+s);},runSync:(s,k,v)=>{writes++;stored=v;return {changes:1}},isInTransactionSync:()=>tx,closeSync:()=>{}};
 const sqlite={defaultDatabaseDirectory:dir,openDatabaseSync:()=>db,deserializeDatabaseSync:()=>{throw Error('unexpected')}};
 const fileFor=p=>({info:()=>({uri:'file://'+p,exists:p===dir||p===dir+'/settings',size:1024})});
 const bootstrap=body(sources[1],'createUiPreferencesBootstrap',{importUiPreferences:()=>{},UI_SETTINGS_DB:'settings',UI_PREF_KEY:'prefs',GUIDE_KEY:key,validatePrefs:()=>true});
 const app=body(src,'getP02ReviewApp',{Platform:{OS:'android'},Paths:{document:{uri:'file://'+root+'/'}},SQLite:sqlite,__DEV__:false,...scope,proveReviewDocumentUri:()=>live?'file://'+root+'/':null,createAndroidPlatformComposition:opts=>{opts.preparePreferences({assertExclusive:()=>true,assertSourceAbsent:()=>true,sourceMode:'absent'});prepared=true;return {menuDiagnostic:()=>null}},createAndroidUiPreferences:opts=>bootstrap({...opts,sqlite,fileFor,directoryFor:fileFor}),createP02UiController:()=>({})})();
 if(!prepared)throw Error('not prepared');
 const retained=app.settings();if(!retained)throw Error('not ready '+app.settingsError());
 const attempt=fn=>{try{fn();return true}catch{return false}};
 if(scenario==='valid-read')return attempt(()=>retained.getItemSync(key))&&reads===1;
 if(scenario==='valid-write')return attempt(()=>retained.setItemSync(key,'dismissed'))&&writes===1&&reads===1;
 live=false;
 if(scenario==='unobserved-loss')return !attempt(()=>retained.setItemSync(key,'dismissed'))&&writes===0;
 if(app.scope()!==false)throw Error('expected loss');
 if(scenario==='fresh-handle-denied')return app.settings()===null;
 if(scenario==='retained-read')return !attempt(()=>retained.getItemSync(key))&&reads===0;
 if(scenario==='retained-write')return !attempt(()=>retained.setItemSync(key,'dismissed'))&&writes===0;
 if(scenario==='restored-proof'){live=true;return !attempt(()=>retained.setItemSync(key,'dismissed'))&&writes===0;}
 if(scenario==='diagnostic')return app.nativeIdentityDiagnosticText().includes('retained=no');
 throw Error('unknown');
}
const cases=['valid-read','valid-write','unobserved-loss','fresh-handle-denied','retained-read','retained-write','restored-proof','diagnostic'];
const results=cases.map(c=>({case:c,baseline:exercise(sources[0],c),candidate:exercise(sources[0].replace(old,replacement),c)}));
console.table(results);
if(results.filter(x=>x.baseline).length!==4||results.filter(x=>x.candidate).length!==8)throw Error('unexpected regression result');
```

### Self-instruction v2.7

Read current #319, P02 execution prompt, continuity STATE and #108 reservations before any work. Caller wiring exists; stop designing replacements. Review actual successor for S-01 or equivalent per-operation authority; existing editor owns correction and affected native regression. Preserve sticky denial, proof diagnostics, lock/PRAGMA checks and legitimate absent-to-directory bootstrap. Do not treat current UI or physical Android bypass as observed; do not claim V8 is native verification. Prioritize one integrated Android build/autolink/startup gate, preserve exact logs and artifact identity. If first failure changes, investigate actual stage only, correct targeted cause. Include delayed settings hydration/read-before-write and retained recovery in existing acceptance. Once admission passes, verify creation, committed action, normal close/reopen, then actual character/day mechanics. No extra host, module, CI or needless docs. Save evidence, alternatives, rollback and limitations in existing folders; explicitly supersede older instructions with stronger evidence. Reservation 7604015693. No runtime/peer/main/CI/APK/private repo writes in this independent review.
