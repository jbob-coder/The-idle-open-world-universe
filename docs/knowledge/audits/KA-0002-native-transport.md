# KA-0002 — Resolve the native source transport blocker
Status: scoped execution initiated; no result claimed until exact job logs are inspected.
Scope: owned UI03 recovery lineage 6ce36df2b30e6696c289356263ce9855eecfe829; existing P02 candidate f881164110ad83fbc5e7ef0d12fef30af62665bd; shared continuity #316 head 2de8376b89fb58ced7ec05732c269f18e4b0300f.
Question: can the required full app admission gate run against its real dependency tree rather than a substituted fixture?

Evidence: live P02 head advanced from 1eb44bde to f881164110ad83fbc5e7ef0d12fef30af62665bd; exact runner blob c52349ab53f35ec81c7956d7642055942e13b522, preference runner 1782645377f27dfd96b4cc086c310667200c90a1. #297 comment 7570851103 records native 3/3 preference-order cases and strengthened WAIT assertion, but full native gate NOT RUN. #108 comment 7570883445 records 5 additional scoped SQLite checks, not full host. #316 reports local DNS and recursive source transport blocked. Actual branch query returned no runs. Do not reuse old 3/3 or 5/5 as full acceptance.

Decision: use one existing-authorized GitHub native runner on the owned recovery review branch, checkout exact peer commit with read-only permissions, verify exact runner hashes, use cached Node22, run the actual full test. No new branch, no npm install, no Android build, no changes to peer sources, no user saves. Reservation #108 comment 7571005429. This is a qualified execution transfer, not an integration or formal review approval.

Alternatives rejected: repeat unchanged local DNS fetch; reconstruct a large unverified partial tree; write another mock; manually mutate P02 editor branch. A single pinned native CI gate removes the actual source transport obstacle at bounded runner cost. Do not repeatedly rerun failures; inspect first failing invariant, send exact reproduction to designated editor, and make only compatible authorized corrections.

Limitations: full runner uses actual game modules and real disposable SQLite, Expo-shaped ports and test-only legacy retirement authority. It cannot prove production retirement, real SDK startup ordering, cold crash takeover, or Android acceptance. Next action is inspect exact job logs and classify failures; no gameplay completion increase from runner setup.
