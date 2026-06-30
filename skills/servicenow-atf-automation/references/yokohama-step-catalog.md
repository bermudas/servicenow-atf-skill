# Yokohama ATF step-type catalog (ground truth from a live instance)

This catalog is **not estimated** — it was extracted from a live ServiceNow instance running
`glide-yokohama-12-18-2024__patch12-hotfix2b` (i.e. **Yokohama Patch 12**) by reading
`sys_atf_step_config` (the step-type registry) and joining it against `sys_atf_step` (the 25,182
real steps across 980 tests) to get **actual usage counts**. Tenant-specific values in examples
are replaced with generic placeholders.
It answers three questions the rest of the skill leaves to per-instance discovery:

1. **What actions/step types does ATF offer?** (the full registry)
2. **Which ones do real teams actually use, and how often?** (usage frequency)
3. **How does this differ by ServiceNow version?** (the version-delta note)

> **Use this as the map, not the territory.** Step availability varies by release *and* by
> installed plugins. Before authoring against any instance, confirm a step exists with
> `scripts/discover_steps.sh` — never assume. The counts below are this instance's truth and a
> strong prior for any Yokohama instance.

## The shape of the catalog

| Dimension | This instance (Yokohama P12) |
|---|---|
| Step types in registry (`sys_atf_step_config`) | **128** |
| Categories | **16** |
| Types actually used in the 980-test corpus | **89** (39 available-but-unused) |
| Deprecated types | 1 — `Record Query (Deprecated)` (still used 61×; migrate to `Record Query`). Both variants render **identical** description text — distinguish them by `step_config` sys_id, not by the description. |
| Inactive types | 1 — `Validate enrollment status` |
| Scope | 120 Global + 8 `Integration Commons for CMDB` (the Service Graph steps) |
| Every type's `type` field | `Test Step` (all 128 — there are no suite-only step configs here) |

### Three execution environments (`step_env`) — this drives batching

Every step config declares **where it runs**. This is the single most important property for
sequencing, because it is the root of the **universal batching rule** (see SKILL.md and
`fluent-sdk.md` §6):

| `step_env` | Count | Runs… | Touches `g_form` / DOM? |
|---|---|---|---|
| **UI** | 68 | in the browser test-runner session | **Yes** — a UI batch |
| **Server - Independent** | 49 | server-side, no browser | No |
| **Server - REST** | 11 | server-side, issues REST calls | No |

A `Server - *` step dropped **between** two `UI` steps **ends the UI batch and destroys
`g_form`** → the next UI assertion fails *"g_form is not defined"*. Keep UI steps contiguous;
push server steps to before/after the UI block.

### `can_mutate_page` and `batch_order_constraint`

Each config also declares whether it can change the page (`can_mutate_page`: **45 true / 83
false**) and where it may sit in a batch (`batch_order_constraint`):

| Constraint | Count | Meaning |
|---|---|---|
| Run in the middle of a batch execution | 55 | ordinary mid-batch step |
| (none) | 47 | unconstrained (all server steps) |
| **Start a batch execution** | 14 | must open a batch — navigation/open-form/open-portal steps |
| **Stop a batch execution** | 12 | must close a batch — submit/order/checkout steps |

Practical reading: an **"Open … / Navigate to …"** step starts a UI batch; a **"Submit / Order"**
step stops it. A faithful UI test is therefore a sequence of *open → (set/validate/click)\* →
submit* blocks, with server setup/assertions hoisted out of the middle.

## Full registry by category (with real usage)

**Bold** = used in the corpus; plain = available but unused here. `(n)` after a name = times used.

### Form (12) — classic (non-portal) record form
- **Set Field Values** (3282) · **Click a UI Action** (2773) · **Open an Existing Record** (2256)
- **Field Values Validation** (2214) · **Submit a Form** (1049) · **Field State Validation** (765)
- **UI Action Visibility** (632) · **Open a New Form** (384) · **Click Modal Button** (163)
- **Add Attachments to Form** (19) · Click a Declarative Action (0) · Declarative Action Visibility (0)

### Server (29) — server-side setup & assertions (the spine of most tests)
- **Impersonate** (1244) · **Create a User** (990) · **Record Query** (680) · **Record Insert** (601)
- **Run Server Side Script** (270) · **Record Update** (251) · **Create Incident for Incident Management** (124)
- **Record Validation** (70) · **Record Query (Deprecated)** (61 ⚠) · **Get Incident number** (55)
- **Get JIRA Issue Key** (35) · **Sleep** (22) · **Create Incident** (17) · **Get Incident ID** (13)
- **Record Delete** (12) · **Log** (11) · **Get RITM number** (6) · **Get UR number by Incident** (6)
- **Get Change number** (4) · **Add Attachments to Existing Record** (3) · **Get Problem number** (1)
- **Validate enrollment status** (1, inactive) · **Get UR number by RITM** (1) · **Custom Scripted StepConfig** (1)
- unused: Set Output Variables · Replay Request Item · Search for a Catalog Item · Checkout Shopping Cart · Create Knowledge Base

> The `Get <X> number` / `Create Incident for Incident Management` steps are **custom steps the
> tenant authored** (Global scope, `sys_package=Global`, created by tenant admins — *not* the OOTB
> `Automated Test Framework` package that ships `Impersonate`, `Set Field Values`, etc.). They
> are NOT OOTB and won't exist on another instance. They illustrate that any team can ship its
> own step configs in Global; treat unfamiliar names on a new instance as possibly-local and
> discover them.

### Custom UI (8) — Next Experience / workspace / portal components (the modern UI surface)
- **Assert Text on Page (Custom UI)** (1497) · **Click Component (Custom UI)** (1354)
- **Component State Validation (Custom UI)** (831) · **Set Component Values (Custom UI)** (578)
- **Open Service Portal Page** (170) · **Component Value Validation (Custom UI)** (51)
- **Click UI Element (Custom)** (48) · **Execute customModal dialog** (5)

### List and Related List (6)
- **Validate List UI Action Visibility** (574) · **Click a List UI Action** (334) · **Apply Filter to List** (265)
- **Validate Record Present in List** (143) · **Open a Record in List** (95) · **Validate Related List Visibility** (71)

### Application Navigator (3)
- **Navigate to Module** (413) · **Application Menu Visibility** (113) · **Module Visibility** (37)

### Service Catalog in Service Portal (19) — `(SP)`-suffixed catalog steps
- **Set Variable Values (SP)** (194) · **Order a Catalog Item (SP)** (61) · **Open a Catalog Item (SP)** (60)
- **Submit Record Producer (SP)** (54) · **Open a Record Producer (SP)** (28) · **Validate Variable Values (SP)** (15)
- **Variable State Validation (SP)** (7) · **Open an Order Guide (SP)** (5) · **Set Catalog Item Quantity (SP)** (3)
- 10 unused: Add Item to Shopping Cart (SP) · Validate Price and Recurring Price (SP) · Navigate within Order Guide (SP) · Review Order Guide Summary (SP) · Review Item in Order Guide (SP) · Add Order Guide to Shopping Cart (SP) · Submit an Order Guide (SP) · Save current row of multi-row variable set (SP) · Add row to multi-row variable set (SP) · Validate Order Guide Items (SP)

### Service Catalog (10) — classic (non-portal) catalog
- **Set Variable Values** (5) · **Order Catalog Item** (5) · **Open a Catalog Item** (4) · **Open a Record Producer** (2)
- **Validate Variable Values** (1) · **Set Catalog Item Quantity** (1) · **Submit Record Producer** (1)
- unused: Variable State Validation · Add Item to Shopping Cart · Validate Price and Recurring Price

### Service Portal (8) — generic SP pages/forms
- **Open a Form (SP)** (23) · **Submit a Form (SP)** (5) · **Field Values Validation (SP)** (2)
- unused: UI Action Visibility Validation (SP) · Add Attachments to Form (SP) · Click a UI Action (SP) · Field State Validation (SP) · Set Field Values (SP)

### REST (11) — test your own scripted REST APIs
- **Send REST Request - Inbound** (5) · **Assert JSON Response Payload Element** (4) · **Assert Status Code** (3) · **Assert Response Payload** (1)
- unused: Assert Status Code Name · Assert XML Response Payload Element · Assert Response Time · Send REST Request - Inbound - REST API Explorer · Assert Response Header · Assert Response JSON Payload Is Valid · Assert Response XML Payload Is Well-Formed

### Service Graph (5) + Service Graph Operations (3) — CMDB/IRE (scoped: Integration Commons for CMDB)
- **Software Query** (23) · **Run Cleanse Serial Number Operation** (19) · **Run Transformation** (10) · **Call IRE** (9) · **Call ADM** (1)
- **Cleanse MAC Address Operation** (9) · **Cleanse Hardware Model with Model number Operation** (5) · **CI Lookup Operation** (3)

### Configurable Workspace (2)
- **Test Page** (7) · **Open Workspace Page** (4)

### Email (6) · Reporting (1) · Responsive Dashboards (2) · Virtual Agent (3)
- Email: **Validate Outbound Email Generated by Notification** (1) · unused: Validate Outbound Email Generated by Flow, Generate Random String, Validate Outbound Email, Generate Inbound Reply Email, Generate Inbound Email
- Reporting: **Report Visibility** (2)
- Responsive Dashboards: **Responsive Dashboard Visibility** (2) · **Responsive Dashboard Sharing** (2)
- Virtual Agent: **Start topic** (1) · unused: Receive Message, Send Message

## What the corpus actually exercises (the 80/20)

Eight step types account for the bulk of all 25,182 steps (top-8 ≈ 62%). If you only learn the
grammar for these (see `interaction-patterns.md`), you can read or mirror most tests:

| Rank | Step type | Uses | Share |
|---|---|---|---|
| 1 | Set Field Values | 3282 | 13.0% |
| 2 | Click a UI Action | 2773 | 11.0% |
| 3 | Open an Existing Record | 2256 | 9.0% |
| 4 | Field Values Validation | 2214 | 8.8% |
| 5 | Assert Text on Page (Custom UI) | 1497 | 5.9% |
| 6 | Click Component (Custom UI) | 1354 | 5.4% |
| 7 | Impersonate | 1244 | 4.9% |
| 8 | Submit a Form | 1049 | 4.2% |

Tests are large: **mean 25.7 steps, p50 23, p90 49, max 134.** Real ATF tests are long
impersonate→navigate→set→submit→validate chains, not 3-step toys.

The corpus is **ITSM-centric**: top targeted tables are `incident` (5149 step refs),
`change_request` (2944), `problem` (2051), `sys_user` (948), `universal_request` (729),
`sc_req_item` (506). Plan your test data and impersonation roles around those domains.

## Version differences — the question to actually answer

The user asked to "mind the difference between Yokohama and this instance version." **This
instance _is_ Yokohama (Patch 12).** So the catalog above _is_ the Yokohama ATF step set as
shipped + this tenant's plugins. Concretely, differences you will see across instances come from
two axes, not one:

1. **Release baseline.** The ATF registry grows release over release. The previous draft of this
   skill cited "~102 step types across 13 categories" (an older/leaner instance); this Yokohama
   instance has **128 across 16**. Expect newer releases (Zurich+) to have *more*, and older
   ones *fewer* — especially in the **Custom UI / Configurable Workspace** families, which expand
   as Next Experience matures. Treat any `(Custom UI)`, `Open Workspace Page`, or `Test Page` step
   as **version-sensitive**: present here, but verify on older targets. (The `Declarative Action`
   steps are older than they look — this skill's own `poc-bench-patterns.md` / `gotchas.md` trace
   declarative-action workspace steps to Washington DC, Feb 2024 — so the verification concern is
   really the broader Custom UI / Configurable Workspace growth, not Declarative Action specifically.)
2. **Installed plugins / scoped apps.** 8 of the 128 here come from *Integration Commons for
   CMDB* (Service Graph). A tenant without that plugin simply won't have those 8. Custom steps
   (`Get Incident number`, `Create Incident for Incident Management`, `Get JIRA Issue Key`) are
   **this tenant's own** — they won't exist anywhere else.

**Operational rule:** never hardcode a `step_config` sys_id across instances and never assume a
step type exists. Resolve by name → sys_id per instance with `discover_steps.sh`, and gate
authoring on the result. The families most worth double-checking on any non-Yokohama target are
**Custom UI**, **Configurable Workspace**, and the `(SP)` Service-Portal catalog set — these are
where the registry has grown most across recent releases.

## Discover the exact inputs for any type

This catalog gives names, categories, environments, and usage — **not** the per-type input
element names (those live in `atf_input_variable`, which the Table API also exposes). To author a
step you still need its input element names:

```bash
./scripts/discover_steps.sh                      # full registry on THIS instance, by category
./scripts/discover_steps.sh <step_config_sys_id> # input variables (element name, type, mandatory) for one type
```

Then map the type into `STEP_CONFIGS` in `scripts/builder_operation.js` (Path B) or author it in
`.now.ts` (Fluent SDK). See `step-types-reference.md` for the step types Path B pre-maps and
`interaction-patterns.md` for how each family's inputs render as the human-readable `description`.

> Raw extraction lives outside the skill in the repo's gitignored `extracted-test-cases/`
> (raw JSON + `analysis/` reports). Regenerate against any instance with the CDP method in
> `sso-cdp-session-extraction.md`.
