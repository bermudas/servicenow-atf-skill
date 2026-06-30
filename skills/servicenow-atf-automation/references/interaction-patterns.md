# ATF interaction patterns & element grammars (from a 25k-step Yokohama corpus)

Every grammar block below mirrors a **real `description` string** read from `sys_atf_step` on a
live ServiceNow **Yokohama Patch 12** instance (980 tests / 25,182 steps), with all
tenant-specific values replaced by generic/OOTB-demo placeholders. ATF auto-renders each step's
config into this human-readable `description` (98.9% of steps carry one), so the description *is*
the faithful, machine-rendered shape of how the step targets and manipulates elements. Read this
to (a) understand how each element type is addressed, (b) reverse-engineer an existing test, and
(c) author a faithful mirror in Path B / Fluent / Playwright.

> Companion docs: `yokohama-step-catalog.md` (which step types exist + usage),
> `step-types-reference.md` (the step types Path B pre-maps + their input element names), and
> `step-recipes.md` — the **input side**: a copy-paste Path B JSON example per step type (this doc
> is the *rendered* side; recipes are the *input* side that produces these renderings).

> **The description shows display labels; ATF stores backing values.** You often **cannot**
> author a step from the description text alone — see §2 (choice/reference resolution) and §4
> (UI-action resolution). Treat the description as *what the step does*, then resolve the stored
> identifiers before writing the step.

## 1. Data passing between steps — `{{Step N: Type.Output}}`

The most important cross-step pattern: **20.6% of all steps (5,194)** consume an upstream step's
output by reference. Token format: `{{Step <N>: <Step Type>.<Output name>}}`:

```
Open the 'Incident' form with id '{{Step 30: Record Query.First record}}'
Impersonate the user: {{Step 4: Create a User.User}}
Validate that the record '{{Step 12: Submit a Form.Record}}' is present in the 'Knowledge' list
```

**What `N` means:** it is the producing step's **`order`** value as shown in the Test Designer
step list. In most tests `order` runs contiguously 1, 2, 3… (so `N` reads like a 1-based
position), **but it can be sparse** — 42 of 981 tests in the corpus have non-contiguous orders.
So `N` identifies a *specific upstream step by its order*, not necessarily its array index;
re-ordering steps rewrites these tokens, and inserting a step can shift them. Always confirm the
producer is the step type the token names before relying on it.

Common producer → output names:

| Producer step | Output(s) you reference downstream |
|---|---|
| `Create a User` | `.User` (the new sys_user) |
| `Record Insert` / `Submit a Form` | `.Record` (sys_id of the created/saved record) |
| `Record Query` | `.First record` (first matching sys_id) |
| `Impersonate` | `.User` |
| `Run Server Side Script` | `.Record` / any output the script's `outputs` sets |
| `Order a Catalog Item (SP)` / `Submit Record Producer (SP)` | `.Request` / `.Requested Item` / `.Record` (the generated request/RITM) |
| `Get <X> number` (custom) | the captured number/sys_id — **by output name only** |

> **Config-only steps still expose outputs.** `Get <X> number`, `Create Incident for Incident
> Management`, `Sleep`, and `Run Server Side Script` render an **empty description**, but several
> still emit outputs you reference by name downstream. You cannot discover those output names from
> the description — list them with `scripts/discover_steps.sh <step_config_sys_id>` (it reads the
> step config's `outputs`) or `read_step` on an existing step.

## 2. Choice & reference fields — labels in the description, values in storage (READ THIS)

Set/validate steps render the **display label**, but ATF stores the **backing value**. You cannot
reliably recover the value from the label, so resolve it before authoring:

```
# Description (what you READ):           # What ATF actually STORES:
State = Closed                            state = 3            (sys_choice value)
Type = Emergency                          type = emergency     (sys_choice value)
'Choice list <select>: Impact' = '1'      already a value      (here the label IS the value)
Assignment group = Service Desk           assignment_group = <sys_user_group sys_id>
```

Resolve before writing the step:

```bash
# choice field → stored value
curl -s -H "Cookie: $CK" -H "X-UserToken: $GCK" \
  "$INST/api/now/table/sys_choice?sysparm_query=name=incident^element=state^label=Closed&sysparm_fields=value"
# reference field → sys_id (query the referenced table)
curl -s -H "Cookie: $CK" -H "X-UserToken: $GCK" \
  "$INST/api/now/table/sys_user_group?sysparm_query=name=Service Desk&sysparm_fields=sys_id"
```

Pass the **stored value / sys_id**, never the label (see `step-types-reference.md` §choice
values and §references). Some choice descriptions already show the raw value (the Custom UI
`'… Impact' = '1'` form) — those need no lookup; the classic `State = Closed` form does.

## 3. The failure-timeout convention (validation steps)

Almost every UI/record validation ends with an explicit wait budget:

```
With a failure timeout of 5 Seconds      ← the corpus default
With a failure timeout of 60 Seconds     ← slow/async pages (Custom UI text asserts)
With a failure timeout of 90 Seconds     ← long server transitions (SLA / state changes)
```

The validator polls until the condition holds **or** the timeout elapses. Tune to real latency —
too low = flake, too high = slow red. Setup/action steps (Set/Click/Open/Submit) carry no
timeout; only **assertions** do.

## 4. Choosing the UI surface — match the step family to the surface

ATF addresses UI elements differently per surface. Pick the family that matches the surface, or
steps silently target the wrong DOM. **Six surfaces, mapped to families:**

| Surface under test | Step family (category) | Element addressing |
|---|---|---|
| Classic record form (`/nav_to.do` form view) | **Form** | field/UI-action **label** + table name |
| Classic list / related list | **List and Related List** | list/related-list **name** + UI-action label |
| Classic catalog (`/catalog`) | **Service Catalog** | item / variable **label** |
| Service Portal pages & forms (`/sp`, `/esc`, custom) | **Service Portal** | page name + variable **question label** |
| Service-Portal catalog items / record producers / order guides | **Service Catalog in Service Portal** `(SP)` | item/page + variable **question label** |
| Next Experience / Agent & Configurable Workspace / portal widgets | **Custom UI** + **Configurable Workspace** | **component descriptor** (see §6) |

> **Step *category* is not always the UI *surface*.** `Open Service Portal Page` is filed under
> the **Custom UI** category but opens a `/sp`-style portal page; `Open a Form (SP)` (Service
> Portal category) does too. To open a portal surface you may reach for either — resolve the step
> by what it *does* (its description grammar), not by its category label. The same logical action
> also exists in multiple families with different element names — *Set Field Values* (Form), *Set
> Variable Values (SP)* (portal), *Set Component Values (Custom UI)* (workspace). The `(SP)` and
> `(Custom UI)` suffixes are the disambiguators. **Classic Form steps will not find workspace or
> portal elements.**

### Batch direction is a per-step property — don't guess it

Whether a step **starts**, **stops**, or runs **in the middle** of a UI batch is a fixed property
of its step config (`batch_order_constraint`), and it is **not** guessable from the verb. Verified
values for the common navigation/submit steps (full table in `yokohama-step-catalog.md`):

| Step | Batch direction |
|---|---|
| Open a New Form · Open an Existing Record · Navigate to Module | **Start** a batch |
| Open a Catalog Item (SP) · Open a Record Producer (SP) · Open a Form (SP) | **Start** a batch |
| Submit a Form · Order a Catalog Item (SP) · Submit Record Producer (SP) | **Stop** a batch |
| **`Open Service Portal Page`** | **Stop** a batch (counter-intuitive — it ends the prior UI batch) |
| **`Open Workspace Page`** · Set/Click/Validate steps | run **in the middle** |

A faithful UI test is therefore *batch-start (open/nav) → mid-batch (set/validate/click)\* →
batch-stop (submit/order)*, with **server** steps hoisted entirely out of the middle (the
universal batching rule — a server step between UI steps destroys `g_form`).

## 5. Classic Form grammar (the most-used family)

```
# Open  (Start a batch)
Open a new 'Incident' form
Open the 'Incident' form with id '{{Step 30: Record Query.First record}}'

# Set fields — label = value; no save  (choice/ref values are LABELS here — resolve per §2)
Set the following values on the form:
Category = Inquiry / Help
Subcategory = Internal Application

# Click a UI action — by button label, scoped to the form's table
Click UI action 'Resolve' on 'Incident' form

# Submit  (Stop a batch)
Submit the current form
Submit the current form and confirm form submitted to server

# Validate field VALUES  (with timeout)
Validate that the form matches the following condition:
State = Closed
With a failure timeout of 5 Seconds

# Validate field STATE (visible / read-only / mandatory)
Assert the following:
The following fields are visible: Close notes
The following fields are mandatory: Close code, Close notes
With a failure timeout of 5 Seconds

# UI-action visibility (positive AND negative)
Confirm that the following UI actions are visible: Resolve
Confirm that the following UI actions are not visible: Start Work, Close Task

# Modal button — by element id within a named modal UI page
Click on the button with id 'ok_button' within the modal UI page 'change_close_reason'
```

Element-addressing facts: fields and UI actions are addressed by **display label** (not column
name), always scoped to a **table/form**, and choice/reference values render as labels but store
as backing values (§2). `Click a UI Action` stores a **`sys_ui_action` sys_id** — resolve the
label+table you read in the description to that sys_id before authoring:

```bash
# 'Resolve' on 'Incident' form  →  the sys_ui_action to put in the step input
curl -s -H "Cookie: $CK" -H "X-UserToken: $GCK" \
  "$INST/api/now/table/sys_ui_action?sysparm_query=name=Resolve^table=incident&sysparm_fields=sys_id,name,table"
```

Caveat: UI-action button labels can be set dynamically (script / `hint`), so the rendered label
may not equal `sys_ui_action.name`; if `name=^table=` returns nothing, widen the search (drop the
table filter, or match on `action_name`) and confirm the candidate.

## 6. Custom UI grammar — component descriptors (Next Experience / workspace / portal)

The modern surface, second-biggest family in the corpus. Elements are addressed by a **component
descriptor** `'<Role> <htmlTag>: <label>'`, optionally scoped by a **page area**:

```
# Click
Click the component: 'Button <button>: Save'
Click the component: 'Button <input>: Post', Page area: 'Post'

# Set values
Set the components on the page as follows:
'Text <input>: summary' = 'Test summary', Page area = 'default'
'Textarea <textarea>: description' = '', Page area = 'default'

# State validation (enabled / read only / visible)
Confirm that the 'Choice list <select>: Impact' component is read only, Page area: 'default'
Confirm that the 'Button <button>: Add Comment' component is enabled, Page area: 'default'

# Value validation
Validate the values as follows:
'Choice list <select>: Impact' = '1', Page area = 'Impact'

# Free-text assertion anywhere on the page (capture-free, robust)
Assert that the text 'Service offering' is on the page.
With a failure timeout of 60 Seconds

# Raw CSS-selector escape hatch (capture-free)
Click on the UI element that matches the query selector '#ok_button'.

# Open the portal/workspace surface (mind batch direction — §4)
Open Requests page in the Service Portal portal      # Open Service Portal Page → STOPS a batch
```

Descriptor anatomy: **Role** is the component's accessibility role (`Button`, `Text`, `Textarea`,
`Choice list`, `Checkbox`), **htmlTag** the underlying element (`<button>`, `<input>`, `<select>`,
`<textarea>`), **label** the visible/aria label. **Page area** disambiguates repeated components
(`'default'` = the main area) and is **optional** — omit it when the component is unique on the
page, supply the captured area otherwise. (Punctuation varies by step type: Click/State use
`Page area: '…'`; Set/Value-validate use `Page area = '…'` — copy whatever the capture emits.)

> **Do NOT hand-construct component descriptors.** The Role token and htmlTag are **emitted by
> ATF's component-capture flow** with exact casing/wording and may not equal the DOM role/tag you
> would guess by eye. Capture them from a live page (SKILL.md "The capture/replay layer" →
> `scripts/capture_components.sh` / `find_components.sh`), then paste the captured descriptor.
> When you have no snapshot, prefer the **capture-free** options: `Assert Text on Page (Custom
> UI)` and `Click UI Element (Custom)` (CSS selector). Note the known ceiling: synthetic clicks
> don't commit workspace **choice comboboxes** — see `gotchas.md`.

## 7. List & Related List grammar

```
# List UI action (banner button) — by label + list, optionally + parent form
Click the list banner button UI action 'New' in the 'Incident' list
Click the list banner button UI action 'Add' in the 'Affected CIs' related list on the 'Change Request' form

# UI-action visibility on a related list (positive/negative)
Confirm that the following UI actions on the 'Incident' related list on the 'Problem' form are visible: Add, Unlink

# Apply a filter, then assert match / no-match
Apply the following filter to the 'Tasks' related list on the 'Change Request' form:
Number starts with TASK
Assert that at least one record matches          # ← or: Assert that no records match

# Record presence / open  (tokens reference an upstream .Record / .First record)
Validate that the record '{{Step 42: Submit a Form.Record}}' is present in the 'Knowledge' list
Open the record '{{Step 23: Record Query.First record}}' in the 'Requested Items' list

# Related-list visibility
Confirm that the following related lists are visible on the 'Incident' form: Affected CIs
```

Lists are addressed by **list name** (+ parent form name for related lists); filters use
ServiceNow encoded-query *phrasing* ("starts with", "contains") rendered from the real condition.

## 8. Server grammar (setup, assertions, identity)

Server steps carry identity and data setup. No DOM, no timeout on actions (only on validations),
and must sit before/after UI blocks (batching rule).

```
# Identity  (roles by name; groups optional)
Create and impersonate user with the following values:
First name = Abel
and Last name = Tuter
With roles: itil
With groups: Service Desk, Hardware
Impersonate the user: {{Step 1: Impersonate.User}}

# Record CRUD (table by name; field assignments by label — resolve choices/refs per §2)
Insert a record into 'sys_user_has_role' with the following values:
User = Abel Tuter
and Role = knowledge
Confirm the record was successfully inserted
Update a record in 'incident' with the following values:
State = On Hold
and On hold reason = Awaiting Change
Confirm the record was successfully updated

# Query / validation (encoded-query phrasing + timeout)
Validate there is at least one record in 'sys_user_group' matching query:
Name starts with Service
With a failure timeout of 5 Seconds
Validate record from table 'incident' matches the following condition:
State = Resolved
With a failure timeout of 5 Seconds

# Misc
Run Server Side Validation Script            # Run Server Side Script — body NOT in the description
Sleep / Log / Get <X> number                 # config-only steps: NO description text
```

`Run Server Side Script`, `Sleep`, and the `Get <X> number` helpers render **empty descriptions**
— their config (script body, duration) is in `inputs`, which the Table API hides (the `glide_var`
filter, see `gotchas.md`). To read those you need Path B `read_step`, the Fluent SDK, or the Test
Designer UI — the description alone is not enough for script-bearing steps.

## 9. Catalog & Service Portal grammar

```
# Open  (Start a batch)
Open "Standard Laptop" in the "Service Portal" portal           # catalog item (SP)
Open "Create Incident" in the "Employee Center" portal          # record producer (SP)
Open Order Status page in the Service Portal portal             # generic SP page

# Answer variables (by question label)
Answer the questions on the form as follows:
Building = 400 Main Street
Floor = 3rd

# Submit / order  (Stop a batch)
Order item and confirm that ordering is successful
Submit the Record Producer and confirm submission to server
```

Portal variables are addressed by their **question label**, and the catalog item / portal are
named explicitly. Use the `(SP)` family for `/sp`-style portals; the classic Service Catalog
family only for the legacy `/catalog` UI.

## 10. Putting it together — anatomy of a real test

A typical ITSM test in this corpus reads as nested open→act→submit batches with server bookends:

```
[server] Create a User (roles: itil, groups: …)         → .User
[server] Impersonate {{…Create a User.User}}
[ UI  ] Open a New 'Incident' form                       (Start batch)
[ UI  ] Set Field Values: Category=…, Subcategory=…      (choices: resolve per §2)
[ UI  ] Field State Validation: mandatory = [Service,…]  (timeout 5s)
[ UI  ] Submit the current form                          (Stop batch)  → .Record
[server] Record Validation on 'incident' {{…Record}}: State=New (timeout 5s)
[ UI  ] Open the 'Incident' form with id {{…Record}}     (Start batch)
[ UI  ] Click UI action 'Resolve' on 'Incident' form     (resolve → sys_ui_action, §5)
[ UI  ] Field Values Validation: State=Resolved          (timeout 5s)
```

Mirror it with: server steps → API / in-page `fetch` (cookie session), UI steps → real trusted
interactions, identity via reuse-not-recreate, choices/refs/UI-actions resolved to stored values,
and your own run-marker for the records the test creates (see `sso-cdp-session-extraction.md` and
`test-data-factory.md`).
