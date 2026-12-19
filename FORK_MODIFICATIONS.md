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

## PR #3 — `fix(claude): read the person's own gateway block when verifying Claude`

Branch `fix/merc-129-claude-verify-user-env`, 2026-12-20.

Reason: the Claude availability check ran its verification turn with `settingSources: []`, so it never read
the `env` block of the person's own `~/.claude/settings.json`, while a chat session does. A machine whose
Claude Code is set up through a third-party gateway (`ANTHROPIC_BASE_URL` plus a token) therefore failed the
check with "Not logged in · Please run /login" and Onlook stayed on "Sign in to Claude", even though chat
itself worked. The check and the connection probe now read that `env` block — and nothing else from the
file — so a gateway setup is certified as usable, while the user's hooks, MCP servers and permission rules
still take no part in either.

| File | Change | Date | Reason |
|---|---|---|---|
| `apps/studio/src/main/claude/env.ts` | Added `userClaudeSettingsEnv(env)`: reads only the `env` block of the person's `settings.json` (the pinned `CLAUDE_CONFIG_DIR`, else the home directory the child is handed), keeping string values and nothing else. | 2026-12-20 | Give the check and the probe the gateway a chat session would use, without loading any other setting. |
| `apps/studio/src/main/agent-host/claude-verify.ts` | The verification turn's `env` is now the caller's env with the user's own block layered over it. `settingSources: []`, `disableAllHooks`, `strictMcpConfig` and the empty tool set are unchanged. | 2026-12-20 | Stop certifying a gateway setup as signed out; the user's hooks and MCP servers still never run in a verification. |
| `apps/studio/src/main/agent-host/connection.ts` | The probe's `env` is layered the same way; `settingSources: []` is unchanged. | 2026-12-20 | Keep the probe consistent with the check and with the chat session. |
| `apps/studio/src/main/agent-host/claude-verify.test.ts` | Added cases for the gateway block reaching the turn env, for an unreadable or absent block leaving the env alone, and for an OAuth-only machine reading nothing. | 2026-12-20 | Cover the change above. |
| `apps/studio/src/main/agent-host/connection-gateway.test.ts` | Added (new file): the probe carries the block, loads no setting source, and is unchanged when the block is absent or unreadable. | 2026-12-20 | Cover the probe change above. |
| `.changeset/claude-gateway-verification.md` | Added (new file). | 2026-12-20 | Changeset for the user-facing fix. |

## Documentation

| File | Change | Date | Reason |
|---|---|---|---|
| `README.md` | Added a fork notice at the top; the rest of the upstream README is unchanged. | 2026-12-20 | Apache-2.0 §4(b) / brand clarity: state that this is a fork named Onlook Source and that Onlook trademarks belong to Onlook. |
| `FORK_MODIFICATIONS.md` | Added (this file). | 2026-12-20 | Central register of fork modifications per Apache-2.0 §4(b). |

## Not modified

`LICENSE`, `NOTICE`, `compliance/dependencies.json`, `ASSETS.md` and all brand assets are kept exactly as
upstream ships them.
