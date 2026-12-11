# Restricted profile

A way to run the plugin on source code an organization owns, with the smallest reach that
still finds bugs. [SECURITY.md](../SECURITY.md) describes what the plugin can touch; this page
is the short list of settings that narrow it. Nothing here is enforced by the plugin: it is a
policy a team adopts, and the last section says what each rule relies on.

## The profile

| Rule | How |
|---|---|
| Find, do not fix | Run `/crg-debug --detect-only`, scoped to a path. The result is a ledger at `.crg-debug/ledger.json` and no edits. |
| A person picks what gets fixed | Fix from the reviewed ledger: `/crg-debug --from-ledger .crg-debug/ledger.json`. Fixes land on a local `crg-debug/fix-*` branch; a person reviews and pushes. |
| Only repositories whose test suite you would run anyway | Every run executes the repository's build and test commands on the host. `--detect-only` does not change that. |
| No farming | Do not run `/crg-farm`. It is the one command that clones repositories you have not read, pushes a branch and opens a PR. |
| No cloud embeddings | Install the graph engine without extras (the plugin's `.mcp.json` does), and leave `CRG_OPENAI_API_KEY`, `CRG_OPENAI_BASE_URL`, `MINIMAX_API_KEY` and `CRG_ACCEPT_CLOUD_EMBEDDINGS` unset in the shell that starts Claude Code. (`GOOGLE_API_KEY` is read too, but only by an extra the plugin does not install.) |
| No remote model code | Leave `CRG_ALLOW_REMOTE_CODE` unset. |
| Stdio only | Do not start the graph engine with `serve --http`. The plugin never does. |
| Run state stays out of commits | Add `.crg-debug/`, `.crg-build/`, `.crg-integrations/`, `.crg-ralph/`, `.crg-ui/` and `.crg-agentsmd/` to the repository's `.gitignore`. |
| A reviewed engine version | Keep the exact pin in `.mcp.json`. Move it only through the steps in SECURITY.md. |
| Model calls stay on the approved route | The plugin adds no model provider. Whatever route the organization approved for Claude Code is the only one used. |

## What a first run looks like

```
/crg-debug path/to/package --detect-only
```

Read the ledger. Each confirmed row carries the file, the symptom, the root cause, a severity
and why it reproduces. Nothing has been edited, committed or sent anywhere except
through the Claude Code session.

## What each rule relies on

- **Enforced in this repository's code:** fixes on local branches only for `/crg-debug`,
  allowlist-checked commits, fenced untrusted text, the exact engine pin (tested).
- **Enforced by the graph engine:** cloud embeddings need both an installed extra and an API
  key; `trust_remote_code` is off unless `CRG_ALLOW_REMOTE_CODE` is set; HTTP mode is opt-in and
  binds to `127.0.0.1` by default.
- **Relies on the person or on Claude Code's settings:** not running `/crg-farm`, choosing
  `--detect-only`, the scope of a run, and the permission mode that bounds what an agent's
  shell may do. An organization that wants these enforced rather than agreed should set them in
  its managed Claude Code settings.
