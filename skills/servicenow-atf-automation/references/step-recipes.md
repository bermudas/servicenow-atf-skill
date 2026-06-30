# ATF Step Recipes — input schemas + copy-paste Path B JSON (Yokohama)

A **from-scratch authoring cookbook**: for each step type actually used in the field, its
inputs and a ready JSON object for the `steps[]` array of a `build_test.sh` spec. Generated
from live `atf_input_variable`; example values are generic/OOTB. Companions: `spec-schema.md`
(the spec language), `step-types-reference.md` (pre-mapped keywords), `interaction-patterns.md`
(how these inputs render as the human-readable description). Machine-readable mirror:
`assets/step-recipes.json`.

**89 step types** · format: Path B JSON · the `type` keyword is shown when the step is pre-mapped in `builder_operation.js`; otherwise the raw `step_config:<sys_id>` is shown with a note.

> **Portability — what here is reusable on any instance.** Step names, input schemas (element /
> type / required / choices), `type` keywords, JSON shapes, and the rendered-description
> templates are **OOTB and portable** — the same on any ServiceNow instance (Yokohama-era).
> **OOTB `step_config` sys_ids are platform constants** (plugin-shipped, identical across
> instances — which is why `builder_operation.js` can hardcode them). Example *values*
> (`incident`, `Abel Tuter`, `field=value`) are generic placeholders — substitute your own.
> The exception: a handful of **tenant-custom** steps (flagged `portable: false`, sys_id
> redacted) exist only on the source tenant — discover your instance's equivalents with
> `discover_steps.sh`. So: build from these samples on any instance; only the flagged
> tenant-custom rows need local discovery.

> **How to read a recipe:** the inputs table lists each input element (the JSON key you
> write), its type, whether it is required, and a hint. The JSON block is ready to drop into
> a spec — replace `<…>` placeholders with real values (reference inputs take sys_ids; choice
> inputs take stored values, not labels — see `gotchas.md`). "Renders as" is the description
> ATF produces, so you can confirm your config is right.


## Application Navigator (3)

### Navigate to Module — `navigate_to_module`
_UI · batch: Start a batch execution · used 413× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `module` | reference → sys_app_module | **yes** |  |

```json
{
  "type": "navigate_to_module",
  "module": "<sys_app_module sys_id>"
}
```
Renders as: `Navigate to the '…' module in the '…' application`

### Application Menu Visibility — `app_menu_visibility`
_UI · batch: Start a batch execution · used 113× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `navigator` | choice (choice) | no | The navigator version to assert against |
| `visible_assert_type` | choice (choice) | no |  |
| `visible_applications` | glide_list → sys_app_application | no |  |
| `not_visible_assert_type` | choice (choice) | no |  |
| `not_visible_applications` | glide_list → sys_app_application | no |  |

```json
{
  "type": "app_menu_visibility"
}
```
Renders as: `Confirm that at least the following application menus are visible in UI16: Problem`

> ⚠ `navigator` is a choice — valid default is `ui15`; list others via discover_steps.sh.

> ⚠ `visible_assert_type` is a choice — valid default is `at_least_applications_visible`; list others via discover_steps.sh.

> ⚠ `not_visible_assert_type` is a choice — valid default is `at_least_applications_not_visible`; list others via discover_steps.sh.

### Module Visibility — `module_visibility`
_UI · batch: Start a batch execution · used 37× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `navigator` | choice (choice) | no | The navigator version to assert against |
| `visible_assert_type` | choice (choice) | no |  |
| `visible_modules` | glide_list → sys_app_module | no |  |
| `not_visible_assert_type` | choice (choice) | no |  |
| `not_visible_modules` | glide_list → sys_app_module | no |  |

```json
{
  "type": "module_visibility"
}
```
Renders as: `Confirm that at least the following modules are visible in UI16: Articles`

> ⚠ `navigator` is a choice — valid default is `ui15`; list others via discover_steps.sh.

> ⚠ `visible_assert_type` is a choice — valid default is `at_least_modules_visible`; list others via discover_steps.sh.

> ⚠ `not_visible_assert_type` is a choice — valid default is `at_least_modules_not_visible`; list others via discover_steps.sh.


## Configurable Workspace (2)

### Test Page — `test_page`
_UI · batch: Run in the middle of a batch execution · used 7× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `returns` | string | no |  |
| `component` | choice (choice) | **yes** |  |
| `action_parameters` | string | no |  |
| `hidden_function_description` | string | no |  |
| `hidden_parent_macroponent` | string | no |  |
| `function_to_call` | choice (choice) | no |  |

```json
{
  "type": "test_page",
  "component": "<choice value — see notes>"
}
```
Renders as: `Interacting with component: '…'`

### Open Workspace Page — `open_workspace`
_UI · batch: Run in the middle of a batch execution · used 4× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `workspace_page_url` | string | **yes** |  |

```json
{
  "type": "open_workspace",
  "workspace_page_url": "<Workspace URL>"
}
```
Renders as: `Navigate to URL.`


## Custom UI (8)

### Assert Text on Page (Custom UI) — `assert_text_on_page`
_UI · batch: Run in the middle of a batch execution · used 1497× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `text` | string | **yes** | Text to assert against |
| `assert_type` | choice (choice) | no | Select an assert type |
| `mugshot_version` | string | no |  |

```json
{
  "type": "assert_text_on_page",
  "text": "expected text on page",
  "assert_type": "text_on_page"
}
```
Renders as: `Assert that the text '…' is on the page. With a failure timeout of 5 Seconds`

> ⚠ `assert_type` is a choice — valid default is `text_on_page`; list others via discover_steps.sh.

### Click Component (Custom UI) — `click_component`
_UI · batch: Run in the middle of a batch execution · used 1354× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `component` | choice (choice) | **yes** |  |

```json
{
  "type": "click_component",
  "component": "<choice value — see notes>"
}
```
Renders as: `Click the component: '…'`

> ⚠ Recorded component: the component locator cannot be hand-written — capture it with scripts/capture_components.sh, then paste the mugshot JSON as the component input.

### Component State Validation (Custom UI) — `component_state_validation`
_UI · batch: Run in the middle of a batch execution · used 831× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `component` | choice (choice) | **yes** |  |
| `assert_type` | choice (choice) | **yes** |  |

```json
{
  "type": "component_state_validation",
  "component": "<choice value — see notes>",
  "assert_type": "read_only"
}
```
Renders as: `Confirm that the '…' component is enabled`

> ⚠ Recorded component: the component locator cannot be hand-written — capture it with scripts/capture_components.sh, then paste the mugshot JSON as the component input.

> ⚠ `assert_type` is a choice — valid default is `read_only`; list others via discover_steps.sh.

### Set Component Values (Custom UI) — `set_component_values`
_UI · batch: Run in the middle of a batch execution · used 578× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `component_values` | snapshot_template_value | no |  |

```json
{
  "type": "set_component_values"
}
```
Renders as: `Set the components on the page as follows: '…' = …`

> ⚠ Recorded component: the component locator cannot be hand-written — capture it with scripts/capture_components.sh, then paste the mugshot JSON as the component input.

### Open Service Portal Page — `open_service_portal_page`
_UI · batch: Stop a batch execution · used 170× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `portal_id` | reference → sp_portal (choice) | **yes** |  |
| `page_id` | reference → sp_page (choice) | **yes** |  |
| `query_params` | simple_name_values | no |  |

```json
{
  "type": "open_service_portal_page",
  "portal_id": "<choice value — see notes>",
  "page_id": "<choice value — see notes>"
}
```
Renders as: `Open Home page in the Service Portal portal`

### Component Value Validation (Custom UI) — `component_value_validation`
_UI · batch: Run in the middle of a batch execution · used 51× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `component_values` | snapshot_template_value | no |  |

```json
{
  "type": "component_value_validation"
}
```
Renders as: `Validate the values as follows: '…' = '…', Page area = …`

> ⚠ Recorded component: the component locator cannot be hand-written — capture it with scripts/capture_components.sh, then paste the mugshot JSON as the component input.

### Click UI Element (Custom) *(not pre-mapped)*
_UI · batch: Run in the middle of a batch execution · used 48× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `u_query_selector` | string | no |  |

```json
{
  "type": "step_config:<tenant-specific — discover on your instance>"
}
```
Renders as: `Click on the UI element that matches the query …. Whatever action would happen when the user clicked UI element will happen.`

> ⚠ Not pre-mapped in builder_operation.js STEP_CONFIGS — add the keyword→sys_id (use scripts/discover_steps.sh) to author via build_test.sh, or use the raw step_config sys_id with the Fluent SDK.

> ⚠ Tenant-custom step (Global package, not OOTB) — will not exist on another instance; discover the equivalent with discover_steps.sh. The reusable *technique* is captured in § "Extending ATF: reusable patterns behind the custom steps" below.

### Execute customModal dialog *(not pre-mapped)*
_UI · batch: Run in the middle of a batch execution · used 5× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `u_confirmation_button` | string | **yes** |  |
| `u_field_values` | simple_name_values | **yes** |  |

```json
{
  "type": "step_config:<tenant-specific — discover on your instance>",
  "u_confirmation_button": "<Confirmation Button>",
  "u_field_values": "short_description=ATF test^active=true"
}
```
Renders as: `Set the following values on the form: u_work_notes: ATF left reason here And confirm dialog by clicking "…" button`

> ⚠ Not pre-mapped in builder_operation.js STEP_CONFIGS — add the keyword→sys_id (use scripts/discover_steps.sh) to author via build_test.sh, or use the raw step_config sys_id with the Fluent SDK.

> ⚠ Tenant-custom step (Global package, not OOTB) — will not exist on another instance; discover the equivalent with discover_steps.sh. The reusable *technique* is captured in § "Extending ATF: reusable patterns behind the custom steps" below.


## Email (1)

### Validate Outbound Email Generated by Notification — `validate_outbound_email_from_notif`
_Server - Independent · batch: none · used 1× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `table_name` | table_name | no |  |
| `source_notification` | reference → sysevent_email_action | **yes** |  |
| `conditions` | conditions | no |  |

```json
{
  "type": "validate_outbound_email_from_notif",
  "source_notification": "<sysevent_email_action sys_id>"
}
```
Renders as: `Validate that an email was generated by notification '…' matching query: …`


## Form (10)

### Set Field Values — `set_field_values`
_UI · batch: Run in the middle of a batch execution · used 3282× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `form_ui` | choice (choice) | no | Set field values in the selected UI |
| `table` | table_name | **yes** |  |
| `field_values` | template_value | **yes** | Specific field values to set when this step is run |

```json
{
  "type": "set_field_values",
  "table": "incident",
  "field_values": "short_description=ATF test^active=true"
}
```
Renders as: `Set the following values on the form: Friday = …`

> ⚠ `form_ui` is a choice — valid default is `standard_ui`; list others via discover_steps.sh.

### Click a UI Action — `click_ui_action`
_UI · batch: Stop a batch execution · used 2773× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `form_ui` | choice (choice) | no | Click a UI action in the selected UI |
| `table` | table_name | **yes** |  |
| `action_type` | choice (choice) | no |  |
| `declarative_action` | reference → sys_declarative_action_assignment | no |  |
| `ui_action` | reference → sys_ui_action | no | The UI Action to use on the form |
| `assert_type` | choice (choice) | no | Assertion to make after clicking the UI Action |

```json
{
  "type": "click_ui_action",
  "table": "incident",
  "ui_action": "<sys_ui_action sys_id>",
  "assert_type": "<choice value — see notes>"
}
```
Renders as: `Click UI action '…' on '…' form`

> ⚠ `form_ui` is a choice — valid default is `standard_ui`; list others via discover_steps.sh.

> ⚠ `action_type` is a choice — valid default is `ui_action`; list others via discover_steps.sh.

### Open an Existing Record — `open_existing`
_UI · batch: Start a batch execution · used 2256× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `form_ui` | choice (choice) | no | Open the record in the selected UI |
| `record_path` | string | no | Determines record path for workspaces |
| `table` | table_name | **yes** |  |
| `record_id` | document_id | **yes** |  |
| `view` | string | no | The name of the view to open on the form |
| `selected_tab_index` | integer | no |  |

```json
{
  "type": "open_existing",
  "table": "incident",
  "record_id": "<Record>"
}
```
Renders as: `Open the '…' form with id '…'`

> ⚠ `form_ui` is a choice — valid default is `standard_ui`; list others via discover_steps.sh.

### Field Values Validation — `field_values_validation`
_UI · batch: Run in the middle of a batch execution · used 2214× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `form_ui` | choice (choice) | no | Validate field values in the selected UI |
| `table` | table_name | **yes** |  |
| `conditions` | conditions | **yes** | The condition(s) to assert |

```json
{
  "type": "field_values_validation",
  "table": "incident",
  "conditions": "short_description=ATF test^active=true"
}
```
Renders as: `Validate that the form matches the following condition: State = …`

> ⚠ `form_ui` is a choice — valid default is `standard_ui`; list others via discover_steps.sh.

### Submit a Form — `submit_form`
_UI · batch: Stop a batch execution · used 1049× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `form_ui` | choice (choice) | no | Submit the form in the selected UI |
| `assert_type` | choice (choice) | no |  |

```json
{
  "type": "submit_form",
  "assert_type": "<choice value — see notes>"
}
```
Renders as: `Submit the current form`

> ⚠ `form_ui` is a choice — valid default is `standard_ui`; list others via discover_steps.sh.

### Field State Validation — `field_state_validation`
_UI · batch: Run in the middle of a batch execution · used 765× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `form_ui` | choice (choice) | no | Validate field states in the selected UI |
| `table` | table_name | **yes** |  |
| `visible` | field_list | no |  |
| `not_visible` | field_list | no |  |
| `read_only` | field_list | no |  |
| `not_read_only` | field_list | no |  |
| `mandatory` | field_list | no |  |
| `not_mandatory` | field_list | no |  |

```json
{
  "type": "field_state_validation",
  "table": "incident"
}
```
Renders as: `Confirm that the following fields are read only: Name With a failure timeout of 5 Seconds`

> ⚠ `form_ui` is a choice — valid default is `standard_ui`; list others via discover_steps.sh.

### UI Action Visibility — `ui_action_visibility`
_UI · batch: Run in the middle of a batch execution · used 632× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `form_ui` | choice (choice) | no | Assert UI action visibility in the selected UI |
| `table` | table_name | **yes** |  |
| `visible` | glide_list → sys_ui_action | no |  |
| `not_visible` | glide_list → sys_ui_action | no |  |

```json
{
  "type": "ui_action_visibility",
  "table": "incident"
}
```
Renders as: `Confirm that the following UI actions are visible: Copy With a failure timeout of 5 Seconds`

> ⚠ `form_ui` is a choice — valid default is `standard_ui`; list others via discover_steps.sh.

### Open a New Form — `open_new_form`
_UI · batch: Start a batch execution · used 384× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `form_ui` | choice (choice) | no | Select the UI to open the form |
| `record_path` | string | no | Determines record path for workspaces |
| `table` | table_name | **yes** |  |
| `view` | string | no | The name of the view to open on the form |

```json
{
  "type": "open_new_form",
  "table": "incident"
}
```
Renders as: `Open a new '…' form`

> ⚠ `form_ui` is a choice — valid default is `standard_ui`; list others via discover_steps.sh.

### Click Modal Button — `click_modal_button`
_UI · batch: Run in the middle of a batch execution · used 163× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `form_ui` | choice (choice) | no | Select the UI to click the modal button |
| `assert_type` | choice (choice) | no |  |
| `assertion_timeout` | glide_duration | no | Number of seconds to wait until the assertion is true |
| `ui_page` | reference → sys_ui_page | no |  |
| `button` | string | no |  |
| `modal_values` | simple_name_values | no |  |
| `modal_action` | choice (choice) | no |  |

```json
{
  "type": "click_modal_button",
  "assert_type": "<choice value — see notes>"
}
```
Renders as: `Click on the button with id '…' within the modal UI page '…' With a failure timeout of 5 Seconds`

> ⚠ `form_ui` is a choice — valid default is `standard_ui`; list others via discover_steps.sh.

> ⚠ `modal_action` is a choice — valid default is `confirm`; list others via discover_steps.sh.

### Add Attachments to Form — `add_attach_to_form`
_UI · batch: Run in the middle of a batch execution · used 19× in corpus_

_No author-facing inputs (config-only / output-only step)._

```json
{
  "type": "add_attach_to_form"
}
```
Renders as: `Adds the following attachments to the current form:`


## List and Related List (6)

### Validate List UI Action Visibility — `validate_list_ui_action`
_UI · batch: Run in the middle of a batch execution · used 574× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `list_type` | choice (choice) | **yes** |  |
| `table` | table_name | **yes** | If list type is 'Related list', select the table of the parent form; otherwise select the table of the list of records for 'List' list type |
| `related_list` | choice (choice) | **yes** | Related list with UI Action(s) to validate |
| `related_list_table` | table_name | no | Related list table |
| `visible` | glide_list → sys_ui_action | no | UI Actions to assert as visible |
| `not_visible` | glide_list → sys_ui_action | no | UI Actions to assert as not visible |

```json
{
  "type": "validate_list_ui_action",
  "list_type": "related_list",
  "table": "incident",
  "related_list": "<choice value — see notes>"
}
```
Renders as: `This step will do nothing. Provide at least one UI action to assert as visible or not visible`

> ⚠ `list_type` is a choice — valid default is `related_list`; list others via discover_steps.sh.

### Click a List UI Action — `click_list_ui_action`
_UI · batch: Run in the middle of a batch execution · used 334× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `list_type` | choice (choice) | **yes** | Select 'Related List' for a related list appearing on the form of a record or 'List' for the list view displaying a set of records from a table |
| `table` | table_name | **yes** |  |
| `related_list` | choice (choice) | **yes** |  |
| `related_list_table` | table_name | **yes** |  |
| `list_action` | reference → sys_ui_action | **yes** |  |
| `action_type` | choice (choice) | **yes** |  |
| `apply_to` | choice (choice) | no |  |
| `record_id` | document_id | no |  |
| `assert_type` | choice (choice) | no |  |

```json
{
  "type": "click_list_ui_action",
  "list_type": "related_list",
  "table": "incident",
  "related_list": "<choice value — see notes>",
  "related_list_table": "<Related list table>",
  "list_action": "<sys_ui_action sys_id>",
  "action_type": "<choice value — see notes>",
  "record_id": "<Record>",
  "assert_type": "<choice value — see notes>"
}
```
Renders as: `Click the list banner button UI action '…' in the '…' list`

> ⚠ `list_type` is a choice — valid default is `related_list`; list others via discover_steps.sh.

### Apply Filter to List — `apply_list_filter`
_UI · batch: Run in the middle of a batch execution · used 265× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `list_type` | string (choice) | no | Select 'Related List' for a related list appearing on the form of a record or 'List' for the list view displaying a set of records from a table |
| `assert_type` | choice (choice) | no |  |
| `table` | table_name | **yes** |  |
| `related_list` | choice (choice) | **yes** |  |
| `filter_conditions` | conditions | **yes** |  |
| `related_list_table` | table_name | **yes** |  |

```json
{
  "type": "apply_list_filter",
  "assert_type": "<choice value — see notes>",
  "table": "incident",
  "related_list": "<choice value — see notes>",
  "filter_conditions": "short_description=ATF test^active=true",
  "related_list_table": "<Related list table>"
}
```
Renders as: `Apply the following filter to the '…' list: Approval for = …`

> ⚠ `list_type` is a choice — valid default is `related_list`; list others via discover_steps.sh.

### Validate Record Present in List — `validate_record_in_list`
_UI · batch: Run in the middle of a batch execution · used 143× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `list_type` | choice (choice) | **yes** | Select 'Related List' for a related list appearing on the form of a record or 'List' for the list view displaying a set of records from a table |
| `table` | table_name | **yes** | If list type is 'Related list', select the table of the parent form; otherwise select the table of the list of records for 'List' list type |
| `assert_type` | choice (choice) | no | Assertion to make upon executing the step |
| `related_list` | choice (choice) | **yes** | Related list with record to validate |
| `related_list_table` | table_name | **yes** | Related list table |
| `record_id` | document_id | **yes** | Record to check |

```json
{
  "type": "validate_record_in_list",
  "list_type": "related_list",
  "table": "incident",
  "assert_type": "record_present",
  "related_list": "<choice value — see notes>",
  "related_list_table": "<Related list table>",
  "record_id": "<Record>"
}
```
Renders as: `Validate that the record '…' is present in the '…' list`

> ⚠ `list_type` is a choice — valid default is `related_list`; list others via discover_steps.sh.

> ⚠ `assert_type` is a choice — valid default is `record_present`; list others via discover_steps.sh.

### Open a Record in List — `open_record_in_list`
_UI · batch: Run in the middle of a batch execution · used 95× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `list_type` | string (choice) | no | Select 'Related List' for a related list appearing on the form of a record or 'List' for the list view displaying a set of records from a table |
| `table` | table_name | **yes** | If list type is 'Related list', select the table of the parent form; otherwise select the table of the list of records for 'List' list type |
| `related_list` | choice (choice) | **yes** | Related list with the record to open |
| `related_list_table` | table_name | **yes** | Related list table |
| `record_id` | document_id | **yes** | Record to open |

```json
{
  "type": "open_record_in_list",
  "table": "incident",
  "related_list": "<choice value — see notes>",
  "related_list_table": "<Related list table>",
  "record_id": "<Record>"
}
```
Renders as: `Open the record '…' in the '…' list`

> ⚠ `list_type` is a choice — valid default is `related_list`; list others via discover_steps.sh.

### Validate Related List Visibility — `related_list_visibility`
_UI · batch: Run in the middle of a batch execution · used 71× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `table` | table_name | **yes** |  |
| `visible` | slushbucket | no |  |
| `not_visible` | slushbucket | no |  |

```json
{
  "type": "related_list_visibility",
  "table": "incident"
}
```
Renders as: `Confirm that the following related lists are visible on the '…' form: Task->Parent`


## REST (4)

### Send REST Request - Inbound — `rest_send`
_Server - REST · batch: Start a batch execution · used 5× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `http_method` | choice (choice) | **yes** |  |
| `end_point` | string | **yes** |  |
| `query_params` | simple_name_values | no |  |
| `headers` | simple_name_values | no |  |
| `request_body` | string | no |  |
| `basic_auth` | reference → sys_auth_profile_basic | no |  |
| `auth_type` | choice (choice) | no |  |
| `mutual_auth` | reference → sys_certificate | no |  |

```json
{
  "type": "rest_send",
  "http_method": "get",
  "end_point": "<Path>"
}
```
Renders as: `Send a '…' request to '…'`

> ⚠ `http_method` is a choice — valid default is `get`; list others via discover_steps.sh.

> ⚠ `auth_type` is a choice — valid default is `basic`; list others via discover_steps.sh.

### Assert JSON Response Payload Element — `rest_assert_json_element`
_Server - REST · batch: Run in the middle of a batch execution · used 4× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `element_name` | string | **yes** |  |
| `response_operation` | choice (choice) | no |  |
| `element_value` | string | no |  |

```json
{
  "type": "rest_assert_json_element",
  "element_name": "<Element path>"
}
```
Renders as: `Assert a response payload element '…' is not empty`

> ⚠ `response_operation` is a choice — valid default is `exists`; list others via discover_steps.sh.

### Assert Status Code — `rest_assert_status`
_Server - REST · batch: Run in the middle of a batch execution · used 3× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `response_operation` | choice (choice) | no |  |
| `status_code` | integer | **yes** |  |

```json
{
  "type": "rest_assert_status",
  "status_code": "<Status code>"
}
```
Renders as: `Assert a response status code is '…'`

> ⚠ `response_operation` is a choice — valid default is `equals`; list others via discover_steps.sh.

### Assert Response Payload — `rest_assert_payload`
_Server - REST · batch: Run in the middle of a batch execution · used 1× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `response_operation` | choice (choice) | no |  |
| `response_body` | string | no |  |

```json
{
  "type": "rest_assert_payload"
}
```
Renders as: `Assert a response payload is '…'<sys_id>'…'<sys_id>'…'<sys_id>'…'<sys_id>'…'<sys_id>'…'<sys_id>'…'<sys_id>'…'<sys_id>'…'`

> ⚠ `response_operation` is a choice — valid default is `contains`; list others via discover_steps.sh.


## Reporting (1)

### Report Visibility — `report_visibility`
_Server - Independent · batch: none · used 2× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `report_id` | reference → sys_report | **yes** |  |
| `assert_type` | choice (choice) | **yes** |  |

```json
{
  "type": "report_visibility",
  "report_id": "<sys_report sys_id>",
  "assert_type": "can_view_report"
}
```
Renders as: `Confirm report '…' can be viewed by the test user`

> ⚠ `assert_type` is a choice — valid default is `can_view_report`; list others via discover_steps.sh.


## Responsive Dashboards (2)

### Responsive Dashboard Visibility — `dashboard_visibility`
_Server - Independent · batch: none · used 2× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `dashboard_id` | reference → pa_dashboards | **yes** | Choose the responsive dashboard to test visibility |
| `assert_type` | choice (choice) | **yes** | Choose the assertion type to test for |

```json
{
  "type": "dashboard_visibility",
  "dashboard_id": "<pa_dashboards sys_id>",
  "assert_type": "dashboard_is_visible"
}
```
Renders as: `Confirm the dashboard '…' is visible`

> ⚠ `assert_type` is a choice — valid default is `dashboard_is_visible`; list others via discover_steps.sh.

### Responsive Dashboard Sharing — `dashboard_sharing`
_Server - Independent · batch: none · used 2× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `dashboard_id` | reference → pa_dashboards | **yes** | Choose the responsive dashboard to test sharing for |
| `assert_type` | choice (choice) | **yes** | Choose the assertion type to test for |

```json
{
  "type": "dashboard_sharing",
  "dashboard_id": "<pa_dashboards sys_id>",
  "assert_type": "can_share_dashboard"
}
```
Renders as: `Confirm the dashboard '…' cannot be shared`

> ⚠ `assert_type` is a choice — valid default is `can_share_dashboard`; list others via discover_steps.sh.


## Server (24)

### Impersonate — `impersonate`
_Server - Independent · batch: none · used 1244× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `user` | reference → sys_user | **yes** | User to impersonate |

```json
{
  "type": "impersonate",
  "user": "<sys_user sys_id>"
}
```
Renders as: `Impersonate a user`

### Create a User — `create_user`
_Server - Independent · batch: none · used 990× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `field_values` | template_value | no | Specific User field values to set when this step is run |
| `first_name` | string | no |  |
| `last_name` | string | no |  |
| `roles` | glide_list → sys_user_role | no |  |
| `impersonate` | boolean | no |  |
| `groups` | glide_list → sys_user_group | no |  |
| `table` | table_name | no | User table |

```json
{
  "type": "create_user",
  "field_values": "short_description=ATF test^active=true",
  "table": "sys_user"
}
```
Renders as: `Create and impersonate user '…' With roles: …`

### Record Query — `record_query`
_Server - Independent · batch: none · used 680× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `enforce_security` | boolean | no |  |
| `assert_type` | choice (choice) | no |  |
| `table` | table_name | **yes** |  |
| `field_values` | conditions | **yes** |  |

```json
{
  "type": "record_query",
  "assert_type": "records_match_query",
  "table": "incident",
  "field_values": "short_description=ATF test^active=true"
}
```
Renders as: `Validate there is at least one record in '…' matching query: …`

> ⚠ `assert_type` is a choice — valid default is `records_match_query`; list others via discover_steps.sh.

### Record Insert — `record_insert`
_Server - Independent · batch: none · used 601× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `assert_type` | choice (choice) | no |  |
| `enforce_security` | boolean | no |  |
| `table` | table_name | **yes** |  |
| `field_values` | template_value | **yes** | Specific field values to set when this step is run |

```json
{
  "type": "record_insert",
  "assert_type": "record_successfully_inserted",
  "table": "incident",
  "field_values": "short_description=ATF test^active=true"
}
```
Renders as: `Insert a record into '…' with the following values: Name = …`

> ⚠ `assert_type` is a choice — valid default is `record_successfully_inserted`; list others via discover_steps.sh.

### Run Server Side Script — `run_server_script`
_Server - Independent · batch: none · used 270× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `jasmine_version` | choice (choice) | **yes** |  |
| `script` | script | no |  |

```json
{
  "type": "run_server_script",
  "jasmine_version": "<choice value — see notes>",
  "script": "(function(){ /* server-side body */ })();"
}
```
Renders as: `Run Server Side Validation Script`

> ⚠ `jasmine_version` is a choice — valid default is `javascript: GlidePropertiesDB.get('sn_atf.jasmine.versions', '3.1').split(',').pop();`; list others via discover_steps.sh.

### Record Update — `record_update`
_Server - Independent · batch: none · used 251× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `assert_type` | choice (choice) | no |  |
| `enforce_security` | boolean | no |  |
| `table` | table_name | **yes** |  |
| `record_id` | document_id | **yes** |  |
| `field_values` | template_value | **yes** | Specific field values to set when this step is run |

```json
{
  "type": "record_update",
  "assert_type": "record_successfully_updated",
  "table": "incident",
  "record_id": "<Record>",
  "field_values": "short_description=ATF test^active=true"
}
```
Renders as: `Update a record in '…' with the following values: State = …`

> ⚠ `assert_type` is a choice — valid default is `record_successfully_updated`; list others via discover_steps.sh.

### Create Incident for Incident Management *(not pre-mapped)*
_Server - Independent · batch: none · used 124× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `u_caller` | reference → sys_user | no |  |
| `u_assignee` | reference → sys_user | no |  |
| `u_location` | reference → cmn_location | no |  |

```json
{
  "type": "step_config:<tenant-specific — discover on your instance>"
}
```

> ⚠ Not pre-mapped in builder_operation.js STEP_CONFIGS — add the keyword→sys_id (use scripts/discover_steps.sh) to author via build_test.sh, or use the raw step_config sys_id with the Fluent SDK.

> ⚠ Tenant-custom step (Global package, not OOTB) — will not exist on another instance; discover the equivalent with discover_steps.sh. The reusable *technique* is captured in § "Extending ATF: reusable patterns behind the custom steps" below.

### Record Validation — `record_validation`
_Server - Independent · batch: none · used 70× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `enforce_security` | boolean | no |  |
| `assert_type` | choice (choice) | no |  |
| `table` | table_name | **yes** |  |
| `record_id` | document_id | **yes** |  |
| `field_values` | conditions | no |  |

```json
{
  "type": "record_validation",
  "assert_type": "record_validated",
  "table": "incident",
  "record_id": "<Record>",
  "field_values": "short_description=ATF test^active=true"
}
```
Renders as: `Validate record from table '…' matches the following condition: Name = …`

> ⚠ `assert_type` is a choice — valid default is `record_validated`; list others via discover_steps.sh.

### Record Query (Deprecated) *(not pre-mapped)*
_Server - Independent · batch: none · used 61× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `enforce_security` | boolean | no |  |
| `assert_type` | choice (choice) | no |  |
| `table` | table_name | **yes** |  |
| `field_values` | conditions | **yes** |  |

```json
{
  "type": "step_config:0270b8005f30220012b44adb7f46666a",
  "assert_type": "records_match_query",
  "table": "incident",
  "field_values": "short_description=ATF test^active=true"
}
```
Renders as: `Validate there is at least one record in '…' matching query: …`

> ⚠ Not pre-mapped in builder_operation.js STEP_CONFIGS — add the keyword→sys_id (use scripts/discover_steps.sh) to author via build_test.sh, or use the raw step_config sys_id with the Fluent SDK.

> ⚠ DEPRECATED — prefer the non-deprecated variant.

> ⚠ `assert_type` is a choice — valid default is `records_match_query`; list others via discover_steps.sh.

### Get Incident number *(not pre-mapped)*
_Server - Independent · batch: none · used 55× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `u_incident_record` | reference → incident | no |  |

```json
{
  "type": "step_config:<tenant-specific — discover on your instance>"
}
```

> ⚠ Not pre-mapped in builder_operation.js STEP_CONFIGS — add the keyword→sys_id (use scripts/discover_steps.sh) to author via build_test.sh, or use the raw step_config sys_id with the Fluent SDK.

> ⚠ Tenant-custom step (Global package, not OOTB) — will not exist on another instance; discover the equivalent with discover_steps.sh. The reusable *technique* is captured in § "Extending ATF: reusable patterns behind the custom steps" below.

### Get JIRA Issue Key *(not pre-mapped)*
_Server - Independent · batch: none · used 35× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `u_cange_request` | reference → change_request | no |  |
| `u_jira_issue_record` | reference → u_jira_issue | no |  |

```json
{
  "type": "step_config:<tenant-specific — discover on your instance>"
}
```

> ⚠ Not pre-mapped in builder_operation.js STEP_CONFIGS — add the keyword→sys_id (use scripts/discover_steps.sh) to author via build_test.sh, or use the raw step_config sys_id with the Fluent SDK.

> ⚠ Tenant-custom step (Global package, not OOTB) — will not exist on another instance; discover the equivalent with discover_steps.sh. The reusable *technique* is captured in § "Extending ATF: reusable patterns behind the custom steps" below.

### Sleep *(not pre-mapped)*
_Server - Independent · batch: none · used 22× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `u_seconds` | string | no |  |

```json
{
  "type": "step_config:<tenant-specific — discover on your instance>"
}
```

> ⚠ Not pre-mapped in builder_operation.js STEP_CONFIGS — add the keyword→sys_id (use scripts/discover_steps.sh) to author via build_test.sh, or use the raw step_config sys_id with the Fluent SDK.

> ⚠ Tenant-custom step (Global package, not OOTB) — will not exist on another instance; discover the equivalent with discover_steps.sh. The reusable *technique* is captured in § "Extending ATF: reusable patterns behind the custom steps" below.

### Create Incident *(not pre-mapped)*
_Server - Independent · batch: none · used 17× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `u_assignee` | reference → sys_user | no |  |
| `u_caller` | reference → sys_user | no |  |

```json
{
  "type": "step_config:<tenant-specific — discover on your instance>"
}
```

> ⚠ Not pre-mapped in builder_operation.js STEP_CONFIGS — add the keyword→sys_id (use scripts/discover_steps.sh) to author via build_test.sh, or use the raw step_config sys_id with the Fluent SDK.

> ⚠ Tenant-custom step (Global package, not OOTB) — will not exist on another instance; discover the equivalent with discover_steps.sh. The reusable *technique* is captured in § "Extending ATF: reusable patterns behind the custom steps" below.

### Get Incident ID *(not pre-mapped)*
_Server - Independent · batch: none · used 13× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `u_incident_record` | reference → incident | no |  |

```json
{
  "type": "step_config:<tenant-specific — discover on your instance>"
}
```

> ⚠ Not pre-mapped in builder_operation.js STEP_CONFIGS — add the keyword→sys_id (use scripts/discover_steps.sh) to author via build_test.sh, or use the raw step_config sys_id with the Fluent SDK.

> ⚠ Tenant-custom step (Global package, not OOTB) — will not exist on another instance; discover the equivalent with discover_steps.sh. The reusable *technique* is captured in § "Extending ATF: reusable patterns behind the custom steps" below.

### Record Delete — `record_delete`
_Server - Independent · batch: none · used 12× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `assert_type` | choice (choice) | no |  |
| `enforce_security` | boolean | no |  |
| `table` | table_name | **yes** |  |
| `record_id` | document_id | **yes** |  |

```json
{
  "type": "record_delete",
  "assert_type": "record_successfully_deleted",
  "table": "incident",
  "record_id": "<Record>"
}
```
Renders as: `Delete record '…' and confirm record was deleted`

> ⚠ `assert_type` is a choice — valid default is `record_successfully_deleted`; list others via discover_steps.sh.

### Log — `log`
_Server - Independent · batch: none · used 11× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `log` | string | no |  |

```json
{
  "type": "log",
  "log": "checkpoint reached"
}
```
Renders as: `Log: Test Start`

### Get RITM number *(not pre-mapped)*
_Server - Independent · batch: none · used 6× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `u_incident_record` | reference → incident | no |  |

```json
{
  "type": "step_config:<tenant-specific — discover on your instance>"
}
```

> ⚠ Not pre-mapped in builder_operation.js STEP_CONFIGS — add the keyword→sys_id (use scripts/discover_steps.sh) to author via build_test.sh, or use the raw step_config sys_id with the Fluent SDK.

> ⚠ Tenant-custom step (Global package, not OOTB) — will not exist on another instance; discover the equivalent with discover_steps.sh. The reusable *technique* is captured in § "Extending ATF: reusable patterns behind the custom steps" below.

### Get UR number by Incident *(not pre-mapped)*
_Server - Independent · batch: none · used 6× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `u_incident_record` | reference → incident | no |  |

```json
{
  "type": "step_config:<tenant-specific — discover on your instance>"
}
```

> ⚠ Not pre-mapped in builder_operation.js STEP_CONFIGS — add the keyword→sys_id (use scripts/discover_steps.sh) to author via build_test.sh, or use the raw step_config sys_id with the Fluent SDK.

> ⚠ Tenant-custom step (Global package, not OOTB) — will not exist on another instance; discover the equivalent with discover_steps.sh. The reusable *technique* is captured in § "Extending ATF: reusable patterns behind the custom steps" below.

### Get Change number *(not pre-mapped)*
_Server - Independent · batch: none · used 4× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `u_incident_record` | reference → incident | no |  |

```json
{
  "type": "step_config:<tenant-specific — discover on your instance>"
}
```

> ⚠ Not pre-mapped in builder_operation.js STEP_CONFIGS — add the keyword→sys_id (use scripts/discover_steps.sh) to author via build_test.sh, or use the raw step_config sys_id with the Fluent SDK.

> ⚠ Tenant-custom step (Global package, not OOTB) — will not exist on another instance; discover the equivalent with discover_steps.sh. The reusable *technique* is captured in § "Extending ATF: reusable patterns behind the custom steps" below.

### Add Attachments to Existing Record — `add_attach_to_record`
_Server - Independent · batch: none · used 3× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `record_id` | document_id | **yes** |  |
| `table` | table_name | **yes** |  |

```json
{
  "type": "add_attach_to_record",
  "record_id": "<Record>",
  "table": "incident"
}
```
Renders as: `Adds the following attachments to record '…' on table '…': test.txt`

### Get Problem number *(not pre-mapped)*
_Server - Independent · batch: none · used 1× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `u_problem_record` | reference → problem | no |  |

```json
{
  "type": "step_config:<tenant-specific — discover on your instance>"
}
```

> ⚠ Not pre-mapped in builder_operation.js STEP_CONFIGS — add the keyword→sys_id (use scripts/discover_steps.sh) to author via build_test.sh, or use the raw step_config sys_id with the Fluent SDK.

> ⚠ Tenant-custom step (Global package, not OOTB) — will not exist on another instance; discover the equivalent with discover_steps.sh. The reusable *technique* is captured in § "Extending ATF: reusable patterns behind the custom steps" below.

### Validate enrollment status *(not pre-mapped)*
_Server - Independent · batch: none · used 1× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `process` | reference → pwd_process | **yes** |  |
| `user` | reference → sys_user | **yes** |  |

```json
{
  "type": "step_config:48c07cc7679313008b52f3b457415a3d",
  "process": "<pwd_process sys_id>",
  "user": "<sys_user sys_id>"
}
```
Renders as: `Assert that user "…" is enrolled with process "…"`

> ⚠ Not pre-mapped in builder_operation.js STEP_CONFIGS — add the keyword→sys_id (use scripts/discover_steps.sh) to author via build_test.sh, or use the raw step_config sys_id with the Fluent SDK.

### Get UR number by RITM *(not pre-mapped)*
_Server - Independent · batch: none · used 1× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `u_requested_item` | reference → sc_req_item | no |  |

```json
{
  "type": "step_config:<tenant-specific — discover on your instance>"
}
```

> ⚠ Not pre-mapped in builder_operation.js STEP_CONFIGS — add the keyword→sys_id (use scripts/discover_steps.sh) to author via build_test.sh, or use the raw step_config sys_id with the Fluent SDK.

> ⚠ Tenant-custom step (Global package, not OOTB) — will not exist on another instance; discover the equivalent with discover_steps.sh. The reusable *technique* is captured in § "Extending ATF: reusable patterns behind the custom steps" below.

### Custom Scripted StepConfig *(not pre-mapped)*
_Server - Independent · batch: none · used 1× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `user` | reference → sys_user | no |  |

```json
{
  "type": "step_config:84e977b05330220002c6435723dc3410",
  "user": "<sys_user sys_id>"
}
```
Renders as: `Assert that the name of user '…' starts with …`

> ⚠ Not pre-mapped in builder_operation.js STEP_CONFIGS — add the keyword→sys_id (use scripts/discover_steps.sh) to author via build_test.sh, or use the raw step_config sys_id with the Fluent SDK.


## Service Catalog (7)

### Set Variable Values — `set_variable_values`
_UI · batch: Run in the middle of a batch execution · used 5× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `catalog_item` | reference → sc_cat_item | **yes** | The current catalog item or record producer |
| `variable_values` | variable_template_value | no | Select the required variable to set its value |

```json
{
  "type": "set_variable_values",
  "catalog_item": "<sc_cat_item sys_id>"
}
```
Renders as: `Answer the questions on the form as follows: Comments = …`

### Order Catalog Item — `order_catalog_item`
_UI · batch: Stop a batch execution · used 5× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `assert_type` | choice (choice) | **yes** | Select how ordering a catalog item affects the test |

```json
{
  "type": "order_catalog_item",
  "assert_type": "form_submitted_to_server"
}
```
Renders as: `Order item and confirm that ordering is successful`

> ⚠ `assert_type` is a choice — valid default is `form_submitted_to_server`; list others via discover_steps.sh.

### Open a Catalog Item — `open_catalog_item`
_UI · batch: Start a batch execution · used 4× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `catalog_item` | reference → sc_cat_item | **yes** | Select the catalog item that you want to open |

```json
{
  "type": "open_catalog_item",
  "catalog_item": "<sc_cat_item sys_id>"
}
```
Renders as: `Open '…' catalog item`

### Open a Record Producer — `open_record_producer`
_UI · batch: Start a batch execution · used 2× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `catalog_item` | reference → sc_cat_item_producer | **yes** | Select the record producer that you want to open |

```json
{
  "type": "open_record_producer",
  "catalog_item": "<sc_cat_item_producer sys_id>"
}
```
Renders as: `Open '…' Record Producer`

### Validate Variable Values — `validate_variable_values`
_UI · batch: Run in the middle of a batch execution · used 1× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `catalog_item` | reference → sc_cat_item | **yes** | The current catalog item or record producer |
| `catalog_conditions` | variable_conditions | no | Create conditions for variables. The test passes if the conditions evaluate to true |

```json
{
  "type": "validate_variable_values",
  "catalog_item": "<sc_cat_item sys_id>"
}
```
Renders as: `Validate that the answer match the following condition: Action = … and Account name STARTSWITH atf test name and Should the password be reset? = … and Reason STARTSWITH a`

### Set Catalog Item Quantity — `set_catalog_item_quantity`
_UI · batch: Run in the middle of a batch execution · used 1× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `quantity` | choice (choice) | **yes** | Quantity of the catalog item |

```json
{
  "type": "set_catalog_item_quantity",
  "quantity": "1"
}
```
Renders as: `Set quantity to 1`

> ⚠ `quantity` is a choice — valid default is `1`; list others via discover_steps.sh.

### Submit Record Producer — `submit_record_producer`
_UI · batch: Stop a batch execution · used 1× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `assert_type` | choice (choice) | **yes** | Select how submitting a record producer affects the test |

```json
{
  "type": "submit_record_producer",
  "assert_type": "form_submitted_to_server"
}
```
Renders as: `Submit the Record Producer and confirm submission to server`

> ⚠ `assert_type` is a choice — valid default is `form_submitted_to_server`; list others via discover_steps.sh.


## Service Catalog in Service Portal (9)

### Set Variable Values (SP) — `set_variable_values_sp`
_UI · batch: Run in the middle of a batch execution · used 194× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `catalog_item` | reference → sc_cat_item | **yes** | Current catalog item or record producer |
| `variable_set` | reference → item_option_new_set | no | Multi-row variable set for which variable values should be set |
| `variable_values` | variable_template_value | no | Variable for which you can set the value |

```json
{
  "type": "set_variable_values_sp",
  "catalog_item": "<sc_cat_item sys_id>"
}
```
Renders as: `Answer the questions on the form as follows: Room = …`

### Order a Catalog Item (SP) — `order_catalog_item_sp`
_UI · batch: Stop a batch execution · used 61× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `assert_type` | choice (choice) | **yes** | Specifies how ordering the catalog item affects the test |

```json
{
  "type": "order_catalog_item_sp",
  "assert_type": "form_submitted_to_server"
}
```
Renders as: `Order item and confirm that ordering is successful`

> ⚠ `assert_type` is a choice — valid default is `form_submitted_to_server`; list others via discover_steps.sh.

### Open a Catalog Item (SP) — `open_catalog_item_sp`
_UI · batch: Start a batch execution · used 60× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `portal_id` | reference → sp_portal | **yes** | Portal associated with the test step |
| `page_id` | reference → sp_page | **yes** | Service Catalog page associated with the test step |
| `catalog_item` | reference → sc_cat_item | **yes** | Catalog item that you want to open |
| `query_params` | simple_name_values | no | URL query parameters for the page, such as sys_id |

```json
{
  "type": "open_catalog_item_sp",
  "portal_id": "81b75d3147032100ba13a5554ee4902b",
  "page_id": "sc_cat_item",
  "catalog_item": "<sc_cat_item sys_id>"
}
```
Renders as: `Open "…" in the "…" portal`

### Submit Record Producer (SP) — `submit_record_producer_sp`
_UI · batch: Stop a batch execution · used 54× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `assert_type` | choice (choice) | **yes** | Specifies how submitting the record producer affects the test |

```json
{
  "type": "submit_record_producer_sp",
  "assert_type": "form_submitted_to_server"
}
```
Renders as: `Submit the Record Producer and confirm submission to server`

> ⚠ `assert_type` is a choice — valid default is `form_submitted_to_server`; list others via discover_steps.sh.

### Open a Record Producer (SP) — `open_record_producer_sp`
_UI · batch: Start a batch execution · used 28× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `portal_id` | reference → sp_portal | **yes** | Portal associated with the test step |
| `page_id` | reference → sp_page | **yes** | Service Catalog page associated with the test step |
| `catalog_item` | reference → sc_cat_item_producer | **yes** | Record producer that you want to open |
| `query_params` | simple_name_values | no | URL query parameters for the page, such as sys_id |

```json
{
  "type": "open_record_producer_sp",
  "portal_id": "81b75d3147032100ba13a5554ee4902b",
  "page_id": "9f12251147132100ba13a5554ee490f4",
  "catalog_item": "<sc_cat_item_producer sys_id>"
}
```
Renders as: `Open "…" in the "…" portal`

### Validate Variable Values (SP) — `validate_variable_values_sp`
_UI · batch: Run in the middle of a batch execution · used 15× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `catalog_item` | reference → sc_cat_item | **yes** | Current catalog item or record producer |
| `variable_set` | reference → item_option_new_set | no | Multi-row variable set for which variable values should be validated |
| `catalog_conditions` | variable_conditions | no | Conditions for variable validation. If the conditions evaluate to true, the test passes |

```json
{
  "type": "validate_variable_values_sp",
  "catalog_item": "<sc_cat_item sys_id>"
}
```
Renders as: `Validate that the answer match the following condition: Service Recipient =`

### Variable State Validation (SP) — `variable_state_validation_sp`
_UI · batch: Run in the middle of a batch execution · used 7× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `catalog_item` | reference → sc_cat_item | **yes** | Current catalog item |
| `variable_set` | reference → item_option_new_set | no | Multi-row variable set for which variable states should be validated |
| `visible` | slushbucket | no | Validates if the selected variables are shown in the catalog. If they are not visible, the step fails |
| `not_visible` | slushbucket | no | Validates if the selected variables are hidden in the catalog. If they are visible, the step fails. |
| `read_only` | slushbucket | no | Validates if the selected variables are read-only. If they are not read-only, the step fails |
| `not_read_only` | slushbucket | no | Validates if the selected variables are not read-only. If they are read-only, the step fails. |
| `mandatory` | slushbucket | no | Validates if the selected variables are mandatory. If they are not mandatory, the step fails |
| `not_mandatory` | slushbucket | no | Validates if the selected variables are not mandatory. If they are mandatory, the step fails |

```json
{
  "type": "variable_state_validation_sp",
  "catalog_item": "<sc_cat_item sys_id>"
}
```
Renders as: `Confirm that the following variables are not visible: Current worksite location (WL), New worksite location (WL) Confirm that the following variables are mandatory: Comme`

### Open an Order Guide (SP) — `open_order_guide_sp`
_UI · batch: Start a batch execution · used 5× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `portal_id` | reference → sp_portal | **yes** | Portal associated with the test step |
| `page_id` | reference → sp_page | **yes** | Service Catalog page associated with the test step |
| `catalog_item` | reference → sc_cat_item_guide | **yes** | Order guide that you want to open |
| `query_params` | simple_name_values | no | URL query parameters for the page, such as sys_id |

```json
{
  "type": "open_order_guide_sp",
  "portal_id": "81b75d3147032100ba13a5554ee4902b",
  "page_id": "sc_cat_item_guide",
  "catalog_item": "<sc_cat_item_guide sys_id>"
}
```
Renders as: `Open "…" in the "…" portal`

### Set Catalog Item Quantity (SP) — `set_catalog_item_quantity_sp`
_UI · batch: Run in the middle of a batch execution · used 3× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `quantity` | choice (choice) | **yes** | Quantity of the catalog item that you want to order |

```json
{
  "type": "set_catalog_item_quantity_sp",
  "quantity": "1"
}
```
Renders as: `Set quantity to 4`

> ⚠ `quantity` is a choice — valid default is `1`; list others via discover_steps.sh.


## Service Graph (5)

### Software Query *(not pre-mapped)*
_Server - Independent · batch: none · used 23× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `assert_type` | choice (choice) | **yes** |  |
| `hardware` | document_id | **yes** |  |
| `manufacturer` | string | no |  |
| `name` | string | no |  |
| `version` | string | no |  |
| `discovery_source` | string | **yes** |  |

```json
{
  "type": "step_config:b29d452f779b30100dfa1bfaae5a99ff",
  "assert_type": "records_match_query",
  "hardware": "<Hardware>",
  "discovery_source": "<Discovery Source>"
}
```
Renders as: `Validate there are software record(s) installed on hardware matching query: ….5.2 and Discovery source:SG-Intune`

> ⚠ Not pre-mapped in builder_operation.js STEP_CONFIGS — add the keyword→sys_id (use scripts/discover_steps.sh) to author via build_test.sh, or use the raw step_config sys_id with the Fluent SDK.

> ⚠ `assert_type` is a choice — valid default is `records_match_query`; list others via discover_steps.sh.

### Run Cleanse Serial Number Operation *(not pre-mapped)*
_Server - Independent · batch: none · used 19× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `input_serial_number` | string | **yes** |  |
| `output_serial_number` | string | no |  |

```json
{
  "type": "step_config:ad98609c77b101100dfa1bfaae5a9922",
  "input_serial_number": "<Input Serial Number>"
}
```
Renders as: `Validate the BCleanse Serial Number Operation for input: '…' Produces Output: '…'`

> ⚠ Not pre-mapped in builder_operation.js STEP_CONFIGS — add the keyword→sys_id (use scripts/discover_steps.sh) to author via build_test.sh, or use the raw step_config sys_id with the Fluent SDK.

### Run Transformation *(not pre-mapped)*
_Server - Independent · batch: none · used 10× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `import_set` | document_id | **yes** |  |

```json
{
  "type": "step_config:2286b17f77d330100dfa1bfaae5a99fd",
  "import_set": "<Import Set>"
}
```
Renders as: `Run the transformer for a given import set.`

> ⚠ Not pre-mapped in builder_operation.js STEP_CONFIGS — add the keyword→sys_id (use scripts/discover_steps.sh) to author via build_test.sh, or use the raw step_config sys_id with the Fluent SDK.

### Call IRE *(not pre-mapped)*
_Server - Independent · batch: none · used 9× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `fail_on_ire_warning` | boolean | no |  |
| `ire_payload` | json | **yes** |  |

```json
{
  "type": "step_config:82ff4b5e77061110a52b1bfaae5a9987",
  "ire_payload": "<IRE Payload>"
}
```
Renders as: `Send the following payload to the IRE: { "…": [ { "…": "…", "…": { "…": "…", "…": "…", "…": "…" }, "…": [ { "…": { "…": "…", "…": "…", "…": "…" }, "…": "…" } ], "…": "…",`

> ⚠ Not pre-mapped in builder_operation.js STEP_CONFIGS — add the keyword→sys_id (use scripts/discover_steps.sh) to author via build_test.sh, or use the raw step_config sys_id with the Fluent SDK.

### Call ADM *(not pre-mapped)*
_Server - Independent · batch: none · used 1× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `computer_source_native_key` | string | **yes** |  |
| `tcp_connections` | string | **yes** |  |
| `running_process` | string | **yes** |  |

```json
{
  "type": "step_config:624402ba77d06110258d234468106127",
  "computer_source_native_key": "<Computer Source Native Key>",
  "tcp_connections": "<TCP Connections>",
  "running_process": "<Running Process>"
}
```
Renders as: `Call the ADM API with inputs:`

> ⚠ Not pre-mapped in builder_operation.js STEP_CONFIGS — add the keyword→sys_id (use scripts/discover_steps.sh) to author via build_test.sh, or use the raw step_config sys_id with the Fluent SDK.


## Service Graph Operations (3)

### Cleanse MAC Address Operation *(not pre-mapped)*
_Server - Independent · batch: none · used 9× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `mac_address_input` | string | **yes** |  |
| `mac_address_expected_output` | string | no |  |

```json
{
  "type": "step_config:e7981060774b0110a52b1bfaae5a998b",
  "mac_address_input": "<MAC Address Input>"
}
```
Renders as: `Validate the Cleanse MAC Address Operation for input: AAAAAAAAAAAA Produces Output:`

> ⚠ Not pre-mapped in builder_operation.js STEP_CONFIGS — add the keyword→sys_id (use scripts/discover_steps.sh) to author via build_test.sh, or use the raw step_config sys_id with the Fluent SDK.

### Cleanse Hardware Model with Model number Operation *(not pre-mapped)*
_Server - Independent · batch: none · used 5× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `manufacturer_input` | string | no |  |
| `model_number_input` | string | no |  |
| `model_input` | string | no |  |
| `match_expected` | boolean | no |  |
| `expected_manufacturer_output` | reference → core_company | no |  |
| `expected_model_output` | reference → cmdb_model | no |  |

```json
{
  "type": "step_config:b6e08bc3778321100692ffdc3c5a99e7"
}
```
Renders as: `Validate the Cleanse Hardware Model With Model Number Operation for input: CMDB_INT_UTIL_MOCK_MANUFACTURER_NAME_3,, Produces output: manufacturer sys_id:'…' manufacturer `

> ⚠ Not pre-mapped in builder_operation.js STEP_CONFIGS — add the keyword→sys_id (use scripts/discover_steps.sh) to author via build_test.sh, or use the raw step_config sys_id with the Fluent SDK.

### CI Lookup Operation *(not pre-mapped)*
_Server - Independent · batch: none · used 3× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `discovery_source` | string | **yes** |  |
| `source_native_key` | string | **yes** |  |
| `ci_field` | string | **yes** |  |
| `expected_output` | string | no |  |

```json
{
  "type": "step_config:b8e30bda77c21110a52b1bfaae5a99b4",
  "discovery_source": "<Discovery Source>",
  "source_native_key": "<Source Native Key>",
  "ci_field": "<CI Field>"
}
```
Renders as: `Validate the CI Lookup Operation for: Discovery Source:ServiceNow Source Native Key:mockabc CI Field:name Produces Output:`

> ⚠ Not pre-mapped in builder_operation.js STEP_CONFIGS — add the keyword→sys_id (use scripts/discover_steps.sh) to author via build_test.sh, or use the raw step_config sys_id with the Fluent SDK.


## Service Portal (3)

### Open a Form (SP) — `open_form_sp`
_UI · batch: Start a batch execution · used 23× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `portal_id` | reference → sp_portal | **yes** |  |
| `page_id` | reference → sp_page | **yes** |  |
| `table` | table_name | **yes** |  |
| `param_sys_id` | string | no |  |
| `param_view` | string | no |  |
| `query_params` | simple_name_values | no |  |

```json
{
  "type": "open_form_sp",
  "portal_id": "81b75d3147032100ba13a5554ee4902b",
  "page_id": "form",
  "table": "incident"
}
```
Renders as: `Open Form page in the Service Portal portal`

### Submit a Form (SP) — `submit_form_sp`
_UI · batch: Stop a batch execution · used 5× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `assert_type` | choice (choice) | no |  |

```json
{
  "type": "submit_form_sp",
  "assert_type": "<choice value — see notes>"
}
```
Renders as: `Submit the current form and confirm form submitted to server`

### Field Values Validation (SP) — `field_values_validation_sp`
_UI · batch: Run in the middle of a batch execution · used 2× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `table` | table_name | **yes** |  |
| `conditions` | conditions | **yes** |  |

```json
{
  "type": "field_values_validation_sp",
  "table": "incident",
  "conditions": "short_description=ATF test^active=true"
}
```
Renders as: `Validate that the form matches the following condition: Type = …`


## Virtual Agent (1)

### Start topic *(not pre-mapped)*
_Server - Independent · batch: none · used 1× in corpus_

| input element | type | required | hint |
|---|---|---|---|
| `topic_id` | reference → sys_cs_topic | no |  |

```json
{
  "type": "step_config:06ebf46229220110fa9b4ca2fb4c9dc1"
}
```

> ⚠ Not pre-mapped in builder_operation.js STEP_CONFIGS — add the keyword→sys_id (use scripts/discover_steps.sh) to author via build_test.sh, or use the raw step_config sys_id with the Fluent SDK.



## Extending ATF: reusable patterns behind the custom steps

The `portable: false` steps above aren't reusable as-is, but the **techniques** they embody are.
Here are the four, distilled and fact-checked — with the **OOTB-first decision rule** so you only
reach for a custom step config when nothing built-in covers it.

### 1. Custom server-side "getter" step — emit a value for chaining
**Pattern:** a `Server - Independent`, script-class `sys_atf_step_config` that takes a **reference
input**, runs a GlideRecord lookup in its `step_execution_generator` script, and writes one **named
output** that later steps consume via `{{Step N: <step display name>.<output>}}`.
**OOTB first — you usually don't need this:** `Record Insert` and `Submit a Form` already output
`.Record`; `Record Query` outputs `.First record`; `Create a User` outputs `.User` (dot-walk
`.User.Name`). For a record reference/sys_id, use those. To *assert* a value, use `Record
Validation` / `Field Values Validation` inline.
**Build one only when** the value is needed as **input to a later step** AND it is either (a) a
**display field** like the record `number` (OOTB outputs give a reference, not the number string),
or (b) on a **related record** reachable only via a relationship/m2m. Shape:
```js
// step_execution_generator on a Server/Script step_config; 1 Reference input + 1 Output variable
(function executeStep(inputs, outputs, stepResult, timeout){
  var gr = new GlideRecord('problem');
  gr.get(inputs.u_problem_record.getValue('sys_id'));
  outputs.u_number = gr.number;             // give the OUTPUT a meaningful LABEL —
  stepResult.setOutputMessage(gr.number);   // consumers reference it by label more often than element
  stepResult.setSuccess();                   // add a not-found branch → stepResult.setFailed(msg)
}(inputs, outputs, stepResult, timeout));
```
For a related record, **query the relationship/m2m** (`new GlideRecord('<m2m>'); addQuery('<link>', sysId); query()`) — don't `gr.get()` a foreign sys_id against another table.
**Anti-patterns (real bugs in the source tenant's copies — avoid):** typing the input element/
reference to the wrong table (one input named `u_incident_record` reused for `sc_req_item`/
`change_request`); a "get-UR-by-incident" that does `gr.get(incidentSysId)` against
`universal_request` (matches only if sys_ids coincide — a no-op); outputs mislabeled (e.g.
"Incident number" on a step returning a change number). For one-off logic, just use `Run Server
Side Script`.

### 2. Domain record-creation wrapper ("factory step")
**Pattern:** wrap a frequently-created record type behind one custom Server/Script step taking the
few business references (caller, assignee, location…) and outputting the created record (dot-walk
`.<Output>.number`).
**OOTB first:** `Record Insert` (table + `field_values`) already does this and outputs `.Record`.
The only gap a wrapper fills is **DRY** — moving a repeated `field_values` map into one place. It
outputs ONE record reference (same as `Record Insert`); you dot-walk to `number` identically (there
is no separate "Number" output).
**Choose the least machinery:** few tests / varying fields → `Record Insert` directly. Mild
duplication → a documented `field_values` snippet or a parameterized test template (no new
artifacts). Setup-plumbing not under test → a Script Include / data factory. A **custom step** only
when the same record is created across MANY tests with stable wiring AND it should read as an
authored step.

### 3. Custom UI-reach step — CSS-selector click / framework-specific modal
**Pattern:** when OOTB Custom UI can't reach an element, a `Custom UI` step_config whose
`step_execution_generator` defines `executeStep(step, stepResult)` acting in-page (e.g.
`g_ui_testing_util.getTestIFrameWindow()` → a jQuery selector click, resolving via
`step.defer.resolve()`).
**OOTB addressing tiers (use in order):** (1) recorded component-descriptor steps — `Click
Component` / `Set Component Values` / `Component State|Value Validation` (need a Test Designer
recording; the robust path); (2) capture-free `Assert Text on Page (Custom UI)` for text; (3)
`Click Modal Button` for a standard `sys_ui_page` modal.
**The real gaps a custom step fills (no OOTB equivalent):** a **CSS-selector click** (OOTB ships
none for Custom UI) and a **tenant-specific modal framework** (a portal dialog with its own
`g_form` in a separate frame, not a `sys_ui_page` modal). **Don't assume** a step named "Click UI
Element (Custom)" is OOTB — discover it (`GET sys_atf_step_config` by name; check `sys_package` /
`sys_created_by`): `package=Global` + a non-`admin` author = tenant-custom.

### 4. Sleep / explicit wait — almost always the wrong answer
**Anti-pattern:** a custom Server step that delays N seconds. Fixed sleeps race async work when
short and waste time when long — a top flakiness source.
**Use instead — condition-based waiting:** ATF's **failure timeout** ("With a failure timeout of N
Seconds") on **UI assertion/validation** steps (`Assert Text on Page`, `Field Values/State
Validation`, `Component State Validation`, UI-action visibility) **retries the in-page assertion
until it holds** — you wait exactly as long as needed. Raise that timeout to cover the async window.
**Caveat:** server-side `Record Query` / `Record Validation` do **not** poll and have no failure
timeout — they hit the DB once; to wait on async *server* state, drive a UI assertion (which
retries) or poll inside a `Run Server Side Script`.
**Only if truly unavoidable** (external SLA, fire-and-forget callout with no observable state):
write it with `gs.sleep(ms)` — never a `while` busy-wait on `Date.now()` (that pins a worker thread
for the whole wait, as the source tenant's Sleep does).
