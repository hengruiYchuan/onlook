---
"@studio/app": patch
---

Onlook no longer asks you to sign in to Claude when your own Claude Code is already set up with a gateway. The check that decides whether Claude is ready now reads the environment your Claude settings hold, so a setup that works in Claude Code works in Onlook too. Your hooks, MCP servers and permission rules still take no part in the check.
