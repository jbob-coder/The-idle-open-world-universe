# Narrative, controls and presentation

[Home](../GODSEED_BIBLE.md) · [Owner decision register](decisions.md) · [Task record template](record-template.md)

## Historia del juego

[Visión narrativa del propietario en párrafos](story.md). Recoge la vida cotidiana en una sociedad activa (noticias, política, trabajo, pagos, crimen, accidentes, pandillas, policía, animales, mascotas y comercio diverso), la historia construida por decisiones del jugador, la progresión por capítulos y etapas hasta la etapa de superpoderes y la combinación de acciones con pasajes de novela pura. Los capítulos avanzarán según la edad (un año por 365 días ficticios) durante el tramo de cero a doce años; después de ese tramo combinarán edad y acontecimientos, vinculados al calendario del mundo. El primer hito personal planificado se sitúa a los seis años con el acontecimiento educativo «Preparativos para aprender», adaptable a la situación familiar y económica; se propone a los doce años «Nuevos intereses y responsabilidades» como hito de transición, y a los trece «Primeras decisiones propias» como primera referencia de adolescencia, con situaciones relevantes además de la edad; no hay transición automática ni misión obligatoria. Los acontecimientos del mundo y las noticias tendrán presencia durante los primeros doce años; algunas noticias marcarán los límites de capítulos (la primera propuesta delegada es un boletín sobre una revisión del presupuesto público la segunda propuesta es un boletín policial sobre denuncias de robos en comercios a los nueve años, y la tercera trata de lluvias y cambios en actividades cotidianas al cumplir doce años) y ciertos tipos de crimen podrán repetirse con distintos personajes; los acontecimientos personales dependerán también del origen familiar asignado al azar (pobre, rico o intermedio) y de las circunstancias vinculadas al calendario; la muerte del personaje sigue siendo posible. La decisión de edad es nueva y requiere reconciliación con la referencia anterior sin edad. La edad inicial fija será de cero años y la fecha fija de nacimiento inicial aprobada por el propietario es el 1 de enero de 2000 (día cero de vida). El propietario confirmó que la onda cósmica llega y el personaje inicial adquiere su poder a los dieciocho años (6 570 días ficticios desde el nacimiento); 2018-01-01 es una referencia condicional a un calendario de años de 365 días. La onda es única en la cronología mundial; la adquisición personal no es una regla universal de cumpleaños. La implementación, el método de adquisición, la identidad del poder, las demás fechas y umbrales, la cantidad de capítulos, los acontecimientos concretos y el ritmo de los pasajes siguen abiertos. Consultar el registro de versiones antes de desarrollar una escena concreta.

## Rules

Original, text-only RPG. Authored, versioned conditional prose, never runtime AI. Narrative dominates; offer compact meaningful choices. Use second-person player viewpoint and natural direct dialogue. The player reads/selects, then Continue commits once. Maintain history and reading position. Artwork is disabled until explicit owner restoration; no arbitrary decorative changes or UI-created world facts.

## Observed state and limits

Review host, B2 novel, session, action catalog, status and history exist at the candidate. Some opening/transition prose is brief; the actual novel-like player experience and installed Android layout need validation. No approved rigid word count or action-to-text ratio.

## Authority and design sources

- [`docs/GAMEPLAY.md`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/GAMEPLAY.md)
- [`docs/NARRATIVE_VARIATION.md`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/NARRATIVE_VARIATION.md)
- [`docs/INTERFACE.md`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/INTERFACE.md)
- [`docs/qa/GODSEED_FIRST_PLAYABLE_DECISION_REVIEW_20261215.md`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/qa/GODSEED_FIRST_PLAYABLE_DECISION_REVIEW_20261215.md)
- [`docs/qa/PLAYER_FLOW_APK_ACCEPTANCE.md`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/docs/qa/PLAYER_FLOW_APK_ACCEPTANCE.md)

## Code and data entry points

- [`mobile/index.js`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/mobile/index.js)
- [`mobile/b2_novel.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/mobile/b2_novel.mjs)
- [`mobile/b2_introduction.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/mobile/b2_introduction.mjs)
- [`mobile/scoped_action_catalog.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/mobile/scoped_action_catalog.mjs)
- [`mobile/reading_anchor.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/mobile/reading_anchor.mjs)
- [`mobile/approved_status_model.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/mobile/approved_status_model.mjs)
- [`tools/m1a_player_session.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/m1a_player_session.mjs)
- [`tools/narrative_player_flow.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/narrative_player_flow.mjs)
- [`tools/b2_chronicle.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/b2_chronicle.mjs)

These links pin the inspected review source, rather than granting approval to replace or activate it. Read the corresponding actual files at the exact target HEAD before editing.

## Tests to consider

- [`tools/check_m1a_player_session.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/check_m1a_player_session.mjs)
- [`tools/check_narrative_player_flow.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/check_narrative_player_flow.mjs)
- [`tools/check_b2_discovered_map.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/tools/check_b2_discovered_map.mjs)
- [`mobile/check_current_narrative_coverage.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/mobile/check_current_narrative_coverage.mjs)
- [`mobile/check_reading_anchor.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/mobile/check_reading_anchor.mjs)
- [`mobile/check_scoped_action_catalog.mjs`](https://github.com/jbob-coder/The-idle-open-world-universe/blob/6d436be68865b022c0de3c256e262711e76afb4f/mobile/check_scoped_action_catalog.mjs)

Inspect the runner and prerequisites first. Use Node for portable suites and native SQLite/device tooling when the scope requires it. These are existing runner references, not new test results.

## Connected areas

- [Clock, calendar and travel](01-clock-travel.md)
- [World, events and NPCs](02-world-events-npcs.md)
- [Character creation and natural attributes](03-character-attributes.md)
- [Health, injury and combat](04-health-combat.md)
- [Superhuman abilities, mastery and progression](05-abilities-progression.md)
- [Economy, work and inventory](06-economy.md)
- [World storage, identity and recovery](08-persistence-recovery.md)
- [Platform, QA and release](09-delivery-qa.md)

## Acceptance focus

Choices grounded in live actor scope; selection read-only; prose agrees with receipt; no private facts or replay rewriting; readability, scroll, history, pending-state handling and device accessibility.

Record the task under [records](records/README.md). Link affected cards, exact sources, changed paths and executed evidence.
