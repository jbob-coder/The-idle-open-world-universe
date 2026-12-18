# Android preview dependency lock

These are the exact npm dependency bytes verified by code18, not a dependency upgrade. They match the lock in Actions artifact 15537688271 (SHA-256 `a10043d24d6d643178a123fe834aa1ef5e6ee7c58c23759f4632a238b14332c9`, Git blob `ecf89dae51c8addcedfb3b81826e526105f0022f`). All lock entries with a resolved address use the public npm registry and include an integrity hash.

For a reproducible preview bundle from this branch on Linux:

```sh
bash mobile/prepare-preview-lock.sh
npm ci --no-audit --no-fund
npm run bundle:android
```

The helper rejects mismatched dependency bytes rather than overwriting an existing lock. Adopt it in the next reviewed APK workflow in place of the expiring artifact download. It does not edit any published workflow, version, signing setup, or gameplay. This is not approval to release a candidate that still includes character age.
