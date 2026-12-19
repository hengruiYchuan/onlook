# Fork modifications

This fork (**Onlook Source**) is based on [onlook-dev/onlook](https://github.com/onlook-dev/onlook) and is
distributed under the Apache License 2.0 (see `LICENSE` and `NOTICE`, both kept unchanged from upstream).

The table below lists every file that differs from upstream `main`. Each modification is noted here per
Apache License 2.0 §4(b); source files additionally carry a one-line notice at the top of the file.

Keep this list in sync when new fork changes land, and re-check it after every upstream merge.

## PR #1 — `fix(source): draw no update entries in a build with no updater`

Branch `agent/agent/f4f8b2a87641`, commit `033191d4`, 2026-12-20.

Reason: a Source build (`STUDIO_CLOUD_BUILD` unset) has no updater, so the three "Check for updates"
entries were still drawn and failed silently when clicked. Each entry is now drawn only when the build
actually offers updates, so the official cloud build behaves exactly as before.

| File | Change | Date | Reason |
|---|---|---|---|
| `apps/studio/src/main/app-commands/index.ts` | `availableAppCommands()` takes an `isUpdateOffered` argument (defaults to `capabilities().updates`) and no longer reports `check-for-updates` unconditionally. | 2026-12-20 | Hide the update entry in the Logo menu / Windows title-bar menu of a build with no updater. |
| `apps/studio/src/main/app-commands/index.test.ts` | Added cases for the new `isUpdateOffered` behaviour. | 2026-12-20 | Cover the change above. |
| `apps/studio/src/main/menu/index.ts` | `template()` draws the check / restart update items only when `capabilities().updates` is true, and drops the About separator it no longer needs. | 2026-12-20 | Hide the update items in the application menu of a build with no updater. |
| `apps/studio/src/main/menu/help.test.ts` | Added a case asserting the conditional update items. | 2026-12-20 | Cover the change above. |
| `apps/studio/src/main/app-name.test.ts` | Added a case asserting the About separator rule. | 2026-12-20 | Cover the menu change above. |
| `apps/studio/src/renderer/src/projects/ProjectsSidebar.tsx` | The Projects "Beta" badge becomes a plain label instead of a button with a "Check for updates" tooltip when `capable('updates')` is false. | 2026-12-20 | Remove a permanently visible, silently failing update entry from the Projects screen. |
| `apps/studio/src/renderer/src/projects/ProjectsSidebar.test.tsx` | Added cases for the badge in both states. | 2026-12-20 | Cover the change above. |

## Documentation

| File | Change | Date | Reason |
|---|---|---|---|
| `README.md` | Added a fork notice at the top; the rest of the upstream README is unchanged. | 2026-12-20 | Apache-2.0 §4(b) / brand clarity: state that this is a fork named Onlook Source and that Onlook trademarks belong to Onlook. |
| `FORK_MODIFICATIONS.md` | Added (this file). | 2026-12-20 | Central register of fork modifications per Apache-2.0 §4(b). |

## Not modified

`LICENSE`, `NOTICE`, `compliance/dependencies.json`, `ASSETS.md` and all brand assets are kept exactly as
upstream ships them.
