# GS-UX-02: preserve the story viewport on selection and Continue

The December 1 owner feedback supersedes the November 30 automatic first-new-passage anchor. Work against the consolidated Android candidate, #291 exact parent ccf752e5. Old helper/tests remain as historical regression evidence; the active app no longer mounts that helper.

Before: the app queued a new anchor when submitted data appended a passage, then called an imperative scroll after layout. After: the same gateway response updates the same keyed FlatList. Passage history remains, but the app does not command a scroll. Selection still stages; Continue still commits through the existing authority. The old anchor's artificial viewport-height footer is removed.

Verification: the targeted active-entrypoint regression failed before removal and passed afterward. Native checks cover the policy, historical anchor isolation, player session, and real B2 gateway/SQLite opening and return. They do not establish Android viewport behavior by themselves.

Device acceptance: on an identified Galaxy A54 build, read and scroll manually, select/change a choice, Continue once, and verify the prior paragraph stays in view while the new result is available below. Repeat around a long passage, after phone/status return, after opening the tutorial, and with a larger text size. Confirm old text remains and fictional time advances only on the committed action. Do not close the owner-reported issue until this passes on the device.
