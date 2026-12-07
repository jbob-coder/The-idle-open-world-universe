# GODSEED — Full UI map and native asset overlay standard (v0.4)

Owner feedback 2026-12-06: title must fill the screen without gaps; native buttons must match the illustrated layout; main menu and entire interface should follow the existing references. Owner now authorizes reuse of the illustrated title/menu composition. Do not interpret that as authorization to invent world scenery, mechanics, map content or player state.

Base: PR #313 `54a437829175a00ae3f5106ed326e0088598ad26` on the still-review-only #291 shared host. This registry is the source-backed map of all current screens plus clearly marked future presentation surfaces. Visual references: [Google Drive folder](https://drive.google.com/drive/folders/1vidceAK6yVr5xtFz0Q2D_YRDttZ-bxGY). The preview JPEG is a layout concept, not an APK screenshot. Existing assets remain available; do not discard originals.

```mermaid
flowchart TD
 T["UI-01.title"] --> M["UI-01.menu"]
 M --> C["UI-05 creation"]
 C --> I["UI-13 introduction"]
 I --> G["UI-02 story and actions"]
 M --> S["UI-11 saved worlds"]
 S --> G
 M --> P["UI-12 settings"]
 M --> W["UI-14 test worlds"]
 W --> C
 W --> G
 G --> H["UI-04 phone home"]
 G --> ST["UI-03 character status"]
 H --> ST
 H --> MAP["UI-06 Maps"]
 H --> WH["UI-04.whisper"]
 H --> TH["UI-04.threadline"]
 H --> SH["UI-04.streethop"]
 H --> D["UI-04.dayframe"]
 H --> N["UI-04.pulsewire (pending)"]
 H --> J["UI-04.chronicle"]
 G --> M
 M --> T
```

## Screen and component registry

| ID | Source / live state | Asset and overlay target | v0.4 status |
|---|---|---|---|
| UI-01.title | index.js: title | Full-bleed illustrated background, gold/violet native Enter | Implemented; phone test pending |
| UI-01.menu | index.js: menu | Same background; New Game, Continue, Saved Characters, Settings, Test Worlds, Return to Title | Implemented; phone test pending |
| UI-02.header | index.js: game header | Ornate frame; native date, time, character, health, balances, location | Existing; restyle pending |
| UI-02.toolbar | index.js: game toolbar | Extracted status/phone/menu icon frames; native navigation | Existing; restyle pending |
| UI-02.story | index.js: game FlatList | Dark readable frame, authored native paragraphs, unchanged reading anchor | Existing; restyle pending |
| UI-02.choices | index.js: game actions | Native choice rows, selection, consequence, Continue and recovery/alert; no fixed list in background | Existing; restyle pending |
| UI-03.profile | CharacterPanels.js | Native identity, current HP, initial human stats, live stats, alignment, mastery, ranks, history | Existing; restyle pending |
| UI-04.home | PhonePanel.js | Eight extracted icon assets; native grid and availability labels | Existing; restyle pending |
| UI-04.status | PhonePanel/CharacterPanels | Shared UI-03 layout | Existing |
| UI-04.maps / UI-06 | ApprovedMapPanel.js | Approved map only, native pins, location/route history and current options | Existing |
| UI-04.whisper | PhonePanel.js | Native history, prepared message selection/Send/recover; no fabricated replies | Existing |
| UI-04.threadline | PhonePanel.js | Native contact permissions and actions | Existing |
| UI-04.streethop | PhonePanel.js | Walking icon and native route info; story Continue boundary owned by navigation agent | Existing; no transport claim |
| UI-04.dayframe | DayframePanel.js | Native calendar/time | Existing |
| UI-04.pulsewire | PhonePanel.js | Native unavailable state; no fictitious published news | Pending game connection |
| UI-04.chronicle | PhonePanel.js | Native optional objectives and committed history | Existing |
| UI-05.name | CharacterPanels.js | Native text input | Existing |
| UI-05.age | CharacterPanels.js legacy only | Remove via age-free integration; never style as a target feature | Blocked by shared migration |
| UI-05.alias | CharacterPanels.js | Native optional text and skip | Existing |
| UI-05.background | CharacterPanels.js | Native choices/custom description | Existing |
| UI-05.mastery | CharacterPanels.js | Native allocation/budget/reset | Existing |
| UI-05.alignment | CharacterPanels.js | Native path selection | Existing |
| UI-05.review | CharacterPanels.js | Native profile confirmation and error handling | Existing; age-free target pending |
| UI-07.inventory | Future | Native items and details from authoritative state only | Not connected |
| UI-08.abilities | Future | Native one-core status, techniques and mastery gates | Not connected |
| UI-09.combat | Future | Native authored text/choices; no unapproved dice or statistics | Not connected |
| UI-10.economy | Future | Native verified balances, employment and transactions | Not connected |
| UI-11.saves | index.js: saves | Native slot/recovery cards; preserve actual isolation and availability | Existing |
| UI-12.settings | index.js: settings | Native text size, alignment, menu motion and defaults | Existing |
| UI-13.intro | index.js: intro | Native authored pages and Continue | Existing |
| UI-14.test-worlds | index.js: clock-preview | Native developer-world selection and back | Existing |

## Implementation contract

- One image background per visual surface where helpful; separate raster/vector ornaments and icons, never flatten actual interactive UI to a single screenshot. Native overlays own data, labels, disabled/pressed/selected state, hit targets, scroll and accessibility. All text must remain readable with enlarged system font.
- UI-01 background is 1024x2240, top art is exact crop from source to y=714 with a newly composed dark field and retained footer. Menu button texture is extracted from the original first button; baked label/icon removed; alpha outside frame. Use cover geometry with top alignment, safe area controls, no letterboxing. Background is decorative except its accessible GODSEED wordmark. Button frame does not own actions. Preserve 48dp minimum targets and scroll on short screens.
- Avoid copying mockup scene illustrations into the gameplay story without explicit world approval. Avoid baking example values or actions into images. Preserve existing reduced-motion and reading preferences. Never add fake news/transport, health or age.
- Next implementation order: UI-02 header/action/story skin, UI-04 phone icon grid, UI-03 status, UI-05 creation, UI-11/12/13/14, then future game systems only when actual contracts are admitted. Review source changes against navigation/recovery peers before adoption.
- Each slice: verify current refs, preserve behavior/other edits, unit test responsive geometry/handlers, compile Android, inspect real device screenshots, back/recovery/scroll checks, then document and adopt into the existing host. No new host or gameplay engine. This is a UI review branch, not the integrated release.

## Current evidence

Source edit checked all six original menu action lines unchanged and the entire non-title/menu screen block byte-for-byte unchanged. Asset Git blobs: background `fc24481e7b1ea59574f1381b15095ffd8a052799`; frame `9107470fec4192544d58af9b1a3c4135ca70b75f`. New geometry and source guards added; native CI and actual APK acceptance pending at commit time. Do not treat conceptual preview as screenshot.
