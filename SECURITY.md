# Security

What this plugin can reach on the machine it runs on, what it guarantees, what it does not,
and how to report a problem. Written for someone deciding whether it may run on their
organization's source code. For a locked-down way to run it, see
[docs/RESTRICTED-PROFILE.md](docs/RESTRICTED-PROFILE.md).

## Reporting a vulnerability

Report privately through GitHub's
[private vulnerability reporting](https://github.com/CodeBlackwell/crg-debug/security/advisories/new)
on this repository. Please do not open a public issue for a security problem. Problems in the
graph engine belong on
[code-review-graph-codeblackwell](https://github.com/CodeBlackwell/code-review-graph-codeblackwell).

Only the latest release is supported. A fix ships as a new release, not as a patch to an old one.

## What the plugin is made of

| Part | What it is | Runs as |
|---|---|---|
| Skills, methodologies, agents | Markdown prompts | The Claude Code session |
| Workflows (`workflows/*.js`) | Orchestration scripts | Claude Code's Workflow sandbox: no filesystem and no imports; everything they do goes through an agent |
| Tool cores (`lib/*`) | Node CLIs, zero npm dependencies | `node`, started by an agent's shell |
| Enabler (`bin/crg-deterministic`) | 70 lines of bash | You, once; it only copies files into `~/.claude/workflows/` |
| Graph engine | The PyPI package `code-review-graph-codeblackwell`, pinned to one exact version in [.mcp.json](.mcp.json) | A local MCP server over stdio, started by `uvx` |

The plugin ships no hooks, asks for no elevated agent permissions and opens no listening port.

## Where data goes

- **Model calls.** Every agent is a Claude Code agent. Source code, issue text and tool output
  reach the model through the Claude Code session you are already running, and through nothing
  else. The plugin adds no second model provider.
- **GitHub.** `/crg-farm` and `/crg-agentsmd` call the `gh` CLI with your login: searching
  issues, reading PRs and review threads and, for `/crg-farm`, pushing a fix branch and opening
  a **draft** PR from it. `/crg-debug --issue` reads one issue. The other commands do not call
  GitHub.
- **Local HTTP.** `/crg-build`, `/crg-ui` and `/crg-ui-prep` probe the dev server URL named in
  your own profile. `/crg-ui` reads a Figma file through the Figma MCP server you configured.
- **The graph engine stays on the machine** in the default install. Its optional embedding
  providers (MiniMax, any OpenAI-compatible endpoint, Google) would send code text to a remote
  API. They are off unless you install the embedding extras *and* set that provider's API-key
  environment variables; the plugin does neither.
- **No telemetry.** Nothing in this repository reports usage anywhere.

## What it writes

| Where | What |
|---|---|
| `<repo>/.code-review-graph/` | The graph database. The engine writes a `.gitignore` containing `*` inside it. |
| `<repo>/.crg-debug/`, `.crg-build/`, `.crg-integrations/`, `.crg-ralph/`, `.crg-ui/`, `.crg-agentsmd/` | Per-run ledgers and profiles. Add them to the swept repository's `.gitignore`. |
| Local branches `crg-debug/fix-*`, `crg-ui/fix-*`, `crg-integrations/fix-*`, `crg-ralph/build-*` | Fix commits, off your current HEAD. Never pushed. |
| `~/.claude/workflows/` | The installed workflows and tools (the enabler). |
| `~/.claude/crg-farm/` | `/crg-farm`'s append-only history, its local-only security advisories, and its clones of the repositories it farms (`repos/`). |
| `~/.code-review-graph/registry.json` | The graph engine's list of registered repositories. |

## Guarantees, and where each is enforced

| Guarantee | Enforced by |
|---|---|
| Seven of the eight commands never push | Their workflows and tools contain no push; fixes land on local branches |
| `/crg-farm` pushes only a fix branch, and only to open a draft PR | The push follows the `GATE-DIFF` approval; `--auto-bypass` grants that approval in advance for at most three candidates |
| A PR is never taken past draft | PRs are opened with `gh pr create --draft`, and no skill or workflow has a step that marks one ready for review |
| A security finding is never transmitted | Advisories are written to local disk only; disclosure is the user's act |
| Committed files are a subset of a declared allowlist | Checked in JS after every commit; strays are un-committed |
| Repo source, issue bodies and design payloads cannot steer a run | `fence()` wraps every such text as data and strips forged fence markers; parity-tested across workflows |
| An existing test is never rewritten unattended | The fix phase refuses a change to a test file that existed when its wave began |
| The graph engine version cannot move without a commit here | Exact pin in `.mcp.json`, asserted by `test/mcp-pin.test.mjs` |

## Threat model: what it does not protect against

- **It runs the target repository's code.** Every command that builds a baseline runs the
  repository's own build and test commands on the host, with your user's permissions and
  whatever credentials your shell can reach. `--detect-only` stops edits, not execution: the
  baseline still runs, and `discover: 'units'` runs individual functions. Sweeping a repository
  is as safe as running its test suite, and no safer.
- **Untrusted repositories need the container.** `/crg-farm` clones repositories you have never
  read. Its default, `--env container`, builds and tests each one in a dedicated Docker
  environment. `--env none` runs them on the host and should not be used on a machine that holds
  credentials you care about.
- **Agents have a shell.** `fence()` keeps hostile text from being read as instructions; it is a
  strong mitigation, not a proof. Claude Code's own permission mode is the control that bounds
  what an agent may run, and this plugin never changes it.
- **The dependency tree is trusted as resolved.** The graph engine is pinned, but its own
  dependencies (about 70 packages) are resolved by `uvx` inside the ranges the engine declares.
  CI audits that resolved set against known advisories on every push and weekly; it does not
  lock it. An organization that needs a locked set should mirror the engine and its
  dependencies internally.
- **Compiled grammars are not reviewed here.** The tree-sitter language pack ships native
  binaries from its own maintainers.

## Updating the graph engine pin

1. Read the engine's changelog between the two versions.
2. Change the version in `.mcp.json` and in the three docs that quote it
   (`README.md`, `docs/crg-ui/perfect-user.md`, `docs/crg-ui/implementation-plan.md`).
3. Run `node --test`; the pin test fails on anything but one exact version.
4. Let CI audit the newly resolved dependency set before merging.
