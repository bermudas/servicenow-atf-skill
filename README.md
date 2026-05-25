# servicenow-atf-skill

A skill / plugin for **Claude Code**, **Cursor**, **Windsurf**, and **Gemini CLI** that lets an AI agent create, run, and inspect **ServiceNow Automated Test Framework (ATF)** tests programmatically.

It covers **two proven paths** — both land in `sys_atf_test`:

- **Fluent SDK** (`@servicenow/sdk`) — `.now.ts` source files, `now-sdk build` / `now-sdk install`, OAuth (works with MFA), version-controlled tests. Use when tests should live in source control.
- **Path B** — a zero-install **Scripted REST API** the skill bootstraps onto the instance. It runs server-side `GlideRecord` to write `sys_atf_step.inputs`, bypassing the platform's `glide_var` Table-API filter. Use for Global-scope tests, Open-Workspace / Custom-UI steps, manual-runner dispatch, or AI-emitted JSON specs.

> ⚠ **Universal batching rule** (applies to both paths): a server-side step (`log` / `record*` / `impersonate`) placed *between* UI steps ends the UI batch and destroys `g_form` — the next UI assertion fails *"g_form is not defined"*. Keep UI steps contiguous; batch server steps strictly before / after.

## Why this exists

`sys_atf_step.inputs` is a `glide_var` field. ServiceNow's public Table API **silently filters** both reads and writes on those dynamic columns — by deliberate architectural choice, not by ACL. This means:

- A `POST /api/now/table/sys_atf_step` creates the row but **drops the inputs** — the step is functionally empty.
- A `GET` returns `inputs: ""` even with `admin`.

Server-side GlideRecord (`step.inputs.user = '<sys_id>'`) writes the real `var__m_*` column. This skill exposes that capability through a custom Scripted REST API that takes a JSON test spec — one-time setup, every subsequent test is a single REST POST.

## Install

### Claude Code (plugin marketplace)

```bash
# from the Claude Code CLI
/plugin marketplace add bermudas/servicenow-atf-skill
/plugin install servicenow-atf-automation@servicenow-atf-skill
```

### Manual / any compatible host

Drop the `skills/servicenow-atf-automation` directory into your project's skills folder (e.g. `.claude/skills/`, `.cursor/skills/`, or wherever your tool loads skills from).

```bash
git clone https://github.com/bermudas/servicenow-atf-skill.git
cp -r servicenow-atf-skill/skills/servicenow-atf-automation .claude/skills/
```

The skill is self-contained — `SKILL.md`, references, scripts, and example specs all live under `skills/servicenow-atf-automation/`.

## Quick start (5 minutes from zero to first passing test)

```bash
cd skills/servicenow-atf-automation

# 1. Credentials — copy the slot block from .env.example into your project's .env
#      SN_ATF_INSTANCE=https://your-instance.service-now.com
#      SN_ATF_USER=your.admin.username       # needs admin or atf_test_admin
#      SN_ATF_PASSWORD=your-password         # gitignored

# 2. Install the Path B builder API on the instance (one-time, idempotent)
./scripts/bootstrap_builder.sh

# 3. Build a minimal test from a JSON spec
./scripts/build_test.sh assets/example-specs/minimal-impersonate-log.json

# 4. Run it (wraps in a suite, triggers, polls, prints per-step results)
./scripts/run_suite.sh "<test_sys_id>"
```

After step 3 you'll see step descriptions auto-render with the actual values you passed (e.g. `"Impersonate the user: Jane Smith"`) — that's the signal `var__m_*` writes worked. After step 4 you'll see green/red per step.

## What's in the skill

```
skills/servicenow-atf-automation/
├── SKILL.md                          # main entry point — AI agents read this first
├── references/
│   ├── api-cheatsheet.md             # copy-pasteable curl for every endpoint
│   ├── architecture.md               # why glide_var needs Path B
│   ├── ci-cd-integration.md          # GitHub Actions / GitLab CI patterns
│   ├── fluent-sdk.md                 # @servicenow/sdk + now-sdk build/install
│   ├── gotchas.md                    # known pitfalls (batching, MID server, etc.)
│   ├── poc-bench-patterns.md         # field-tested step compositions
│   ├── roles-and-access.md           # required roles, ACLs, OAuth setup
│   ├── spec-schema.md                # JSON test-spec schema for Path B
│   ├── step-types-reference.md       # every ATF step type + its inputs
│   └── test-data-factory.md          # seeding users/records for tests
├── scripts/
│   ├── bootstrap_builder.sh          # install Path B Scripted REST API
│   ├── build_test.sh                 # JSON spec → sys_atf_test row
│   ├── builder_operation.js          # server-side GlideRecord builder
│   ├── run_test.sh / run_suite.sh    # trigger + poll execution
│   ├── inspect_test.sh               # show what's actually in sys_atf_step
│   ├── discover_steps.sh             # learn step_config input element names
│   ├── explore_tests.sh              # list tests / suites on instance
│   ├── find_components.sh            # locate UI components for selectors
│   ├── capture_components.sh         # record live components for replay
│   ├── whitelist_error.sh            # per-test error suppression
│   └── sdk_wipe_steps.sh             # clean a test before rebuilding
└── assets/
    ├── example-specs/                # JSON test specs you can build from
    └── fluent-examples/              # .now.ts examples for the Fluent path
```

## Transport priority (per `SKILL.md`)

When an agent runs this skill it checks in order:

1. **MCP tools** (`mcp__<server>__*`) — if a ServiceNow MCP server is wired up.
2. **Bundled scripts** (`scripts/*.sh`) — the Path B builder. Primary path for `glide_var` writes.
3. **Raw REST** — `curl` against ServiceNow endpoints. Reserved for debugging / exotic step types.

## Requirements

- A ServiceNow instance URL, username, and password
- Roles: `admin` (or at least `atf_test_admin`, `atf_test_designer`, `atf_ws_designer`)
- Network reach to `/api/now/table/*` and `/api/sn_cicd/*`
- A logged-in ATF Test Runner agent on the instance to **execute** tests (creation works without it)
- `bash`, `curl`, `jq` for the bundled scripts; `node` + `@servicenow/sdk` for the Fluent path

If any of those are missing, see [`references/roles-and-access.md`](skills/servicenow-atf-automation/references/roles-and-access.md) before going further.

## License

MIT — see [LICENSE](LICENSE).

## Author

Alexander Bychinskiy — <https://github.com/bermudas>
