# SSO instances — reuse a CDP browser session for the API (read + write)

**The problem.** Many enterprise instances sit behind **SSO (SAML) + MFA / Windows Hello**.
That breaks every credential path this skill's scripts assume:

- `--type basic` / `SN_ATF_USER:SN_ATF_PASSWORD` against `/api/now/*` → **401 / "User Not
  Authenticated"** (the federated user has no local password; Basic Auth is rejected).
- No service account provisioned, and registering an **OAuth app** (for `now-sdk` / the
  Fluent SDK) needs admin you may not have yet.

But there's almost always **one** thing you *do* have: a human who can log into the instance
in a browser. If that browser is a **CDP-debuggable Chrome** (launched with
`--remote-debugging-port`), you can **borrow its authenticated session** for API calls — no
Basic Auth, no service account, no OAuth app. Proven end-to-end on a live enterprise SSO tenant:
full ATF test extraction + user provisioning + record cleanup, all via the session cookie.

> This is the **read/extract + lightweight-write** companion to Path B (server-side writes
> of `glide_var` inputs) and the Fluent SDK (tests-as-code). Use it when SSO blocks the
> normal credential paths and you need to **discover / extract existing tests** or do
> **setup/teardown writes** from outside the platform.

> **Ships as a ready-to-run script: `scripts/cdp_session.mjs`** (zero deps, Node ≥ 18). It
> implements everything below — `harvest` (cookie + `g_ck` for curl), `get <path>` (one
> authenticated read), `extract <table> [query]` (paged, with re-attach + transient-403 retry +
> checkpoint), and `atf [outDir]` (dump every ATF table). Set `SN_ATF_INSTANCE` (+ optional
> `CDP_ENDPOINT`, default `http://[::1]:9222`). The sections below explain *how it works* so you
> can adapt it; reach for the script first.

---

## What you need

1. A Chrome started with remote debugging, logged into the instance **once** by a human:
   ```bash
   chrome --remote-debugging-port=9222   # then log in via SSO/MFA in that window
   ```
   (On macOS the debug port often binds **IPv6** — use `[::1]:9222`, not `127.0.0.1:9222`.)
2. Two ingredients lifted from that session:
   - **Session cookies** — `JSESSIONID`, `glide_session_store`, `glide_user_route`,
     `glide_sso_id`, … Most are **httpOnly**, so `document.cookie` can't see them — you must
     read them over CDP (`Network.getAllCookies`).
   - **`g_ck`** — SN's per-session CSRF/user token (`window.g_ck`). Required as the
     **`X-UserToken`** header for **writes** (POST/PUT/PATCH/DELETE) and some reads.

---

## Harvest the cookies + token (zero deps, Node ≥ 18 global WebSocket)

```js
// cdp_cookies.mjs — prints COOKIE_HEADER=... and G_CK=... for the SN session
const base = process.env.CDP || 'http://[::1]:9222';
const targets = await (await fetch(base + '/json')).json();
const t = targets.find(x => x.type==='page' && /your-instance/.test(x.url))
       || targets.find(x => x.type==='page');
if (!t) { console.error('NO_PAGE_TARGET'); process.exit(2); }
const ws = new WebSocket(t.webSocketDebuggerUrl);
let id=0; const pending=new Map();
const send=(m,p={})=>new Promise(r=>{const i=++id;pending.set(i,r);ws.send(JSON.stringify({id:i,method:m,params:p}));});
ws.addEventListener('message',e=>{const m=JSON.parse(e.data); if(m.id&&pending.has(m.id)){pending.get(m.id)(m.result);pending.delete(m.id);}});
await new Promise(r=>ws.addEventListener('open',r));
const { cookies } = await send('Network.getAllCookies');          // gets httpOnly too
const sn = cookies.filter(c => /your-instance/.test(c.domain));   // scope to the instance host
const gck = await send('Runtime.evaluate',{expression:'(window.g_ck||"")+""',returnByValue:true});
console.log('COOKIE_HEADER=' + sn.map(c=>`${c.name}=${c.value}`).join('; '));
console.log('G_CK=' + (gck.result?.value || ''));
ws.close(); process.exit(0);
```

```bash
node cdp_cookies.mjs > /tmp/sn_sess.txt
CK=$(grep '^COOKIE_HEADER=' /tmp/sn_sess.txt | cut -d= -f2-)
GCK=$(grep '^G_CK='        /tmp/sn_sess.txt | cut -d= -f2-)
```

> **Read-only is safe alongside other CDP clients.** A second debugger client + a
> `Network.getAllCookies` / one-shot `Runtime.evaluate` does not disturb a Playwright/automation
> client already attached. Don't `Page.navigate` someone else's tab, though.

---

## Read / extract existing ATF tests (the `inputs`-empty workaround)

Both the **Table API** and the legacy **JSONv2** endpoint authenticate with the session cookie:

```bash
INST="https://your-instance.service-now.com"; SID="<sys_atf_test sys_id>"
# Table API
curl -s -H "Cookie: $CK" -H "X-UserToken: $GCK" \
  "$INST/api/now/table/sys_atf_test?sysparm_query=sys_id=$SID&sysparm_fields=name,active,description"
# JSONv2 — full ordered step list
curl -s -H "Cookie: $CK" -H "X-UserToken: $GCK" \
  "$INST/sys_atf_step.do?JSONv2&sysparm_query=test=$SID^ORDERBYorder&sysparm_fields=order,display_name,table,notes,description"
```

**The key insight for extraction:** the `glide_var` filter (see
[gotchas.md](gotchas.md#inputs-reads-as-empty-string-via-rest) and
[architecture.md](architecture.md)) means `sys_atf_step.inputs` still comes back **empty** —
**but the `description` field carries the full, human-rendered step config**, e.g.:

```
[ 1] Create a User   →  "Create and impersonate user with the following values:
                          First name = Abel and Last name = Tuter and Company = ACME
                          With groups: Service Desk, Hardware"
[ 5] Field State Validation → "Visible: Number, Service, ... Read only: Number, State, Priority
                               Mandatory: Service, Company, ... With a failure timeout of 5 Seconds"
[ 7] Set Field Values → "Set the following values on the form: Service = Email Service
                          and Service offering = ... and Assignment group = ..."
```

That is enough to **reconstruct a test faithfully** (steps, values, groups, assertions) — no
Path B `read_step`, no SDK, no admin. Seconds per test vs minutes of UI crawling. When you
need **exact sys_ids** (the descriptions give display values), either:
- resolve name → sys_id with more cookie-auth queries (`/api/now/table/sys_user_group?sysparm_query=name=...`), or
- use Path B `read_step` (server-side GlideRecord — needs write/admin), or
- use the Fluent SDK (serializes `glide_var` natively — needs an OAuth app).

This is the read-side analogue of `explore_tests.sh --dump` / `inspect_test.sh`, but it works
when those scripts' Basic-Auth credentials are rejected by SSO.

---

## Write via the session (provisioning + cleanup)

Writes work too — add the `X-UserToken: $GCK` header:

```bash
# create a user
curl -s -X POST -H "Cookie: $CK" -H "X-UserToken: $GCK" -H 'Content-Type: application/json' \
  "$INST/api/now/table/sys_user" \
  -d '{"user_name":"incident.itil","first_name":"Incident","last_name":"ITIL","company":"<company_sys_id>"}'
# add a group membership
curl -s -X POST -H "Cookie: $CK" -H "X-UserToken: $GCK" -H 'Content-Type: application/json' \
  "$INST/api/now/table/sys_user_grmember" -d '{"user":"<user_sys_id>","group":"<group_sys_id>"}'
# delete a record (cleanup)
curl -s -X DELETE -H "Cookie: $CK" -H "X-UserToken: $GCK" "$INST/api/now/table/incident/<sys_id>"
```

> **Note:** `glide_var` columns (e.g. `sys_atf_step.inputs`) are still filtered on **write** —
> use Path B / the SDK to author step inputs. Session-cookie writes are for **ordinary tables**
> (users, group members, records) — i.e. test **setup/teardown**, not step authoring.

### In-process from a Playwright test (CDP-attached) — use `page.evaluate(fetch)`, NOT `page.request`

> **CRITICAL, cost-a-debug-cycle gotcha.** In a `connectOverCDP()` context, Playwright's
> `page.request` / `context.request` (`APIRequestContext`) is an **isolated HTTP client that
> does NOT inherit the browser's session cookies** (`JSESSIONID`/`glide_session_store`/…). SN
> calls through it **401 "User Not Authenticated"** — and for a swallowed `DELETE` in teardown
> that means **records silently leak** (the test still goes green). You MUST issue the request
> from **inside the page** via `page.evaluate(fetch)`, which runs in the authenticated document
> and inherits cookies + same-origin context.

```js
const gck = await page.evaluate(() => window.g_ck);

// create-if-missing user / group membership for impersonation setup:
const res = await page.evaluate(async ([url, gck, body]) => {
  const r = await fetch(url, { method:'POST', headers:{ 'X-UserToken':gck, 'Content-Type':'application/json' }, body: JSON.stringify(body) });
  return { status: r.status, json: await r.json().catch(() => null) };
}, [`${INST}/api/now/table/sys_user`, gck, { user_name:'incident.itil', /* … */ }]);

// teardown: delete the records the test created (same in-page fetch path):
const delStatus = await page.evaluate(async ([url, gck]) =>
  (await fetch(url, { method:'DELETE', headers:{ 'X-UserToken':gck } })).status,
  [`${INST}/api/now/table/incident/${sysId}`, gck]);
// verify: re-query and confirm the record is gone — don't trust the return blindly.
```

This is how a Playwright **mirror** of an ATF test does the equivalent of the ATF "Create a
User" / `record_insert` setup steps and its own cleanup. **Never use `page.request.*` for SN
API calls in CDP mode** — it fails auth silently and (on DELETE) leaks records.

---

## Mirroring an ATF test in an external runner — isolation & cleanup

ATF wraps each run in a **rollback**: records it creates (incl. users) are undone, so the
instance never accumulates and every run starts clean. **An external UI runner
(Playwright/Cypress) has no such rollback** — its writes persist. To keep mirrored tests
reliable and non-polluting, split data into two classes:

| Data class | Strategy | Why |
|---|---|---|
| **Identities** (test users, group memberships) | **Reuse, never delete** — idempotent `ensureUser` (create-if-missing, else reuse) | One stable user shared across cases; no churn, no accumulation, faithful enough (ATF re-creates+rolls-back each run; reuse is the steady-state equivalent) |
| **Transactional records** (the incident/case the test creates) | **Unique run-marker + targeted cleanup** — stamp `short_description = "<base> <runId>"` (`runId = Date.now().toString(36)+rand`); `afterEach` **un-impersonate first**, then DELETE by sys_id via the session API; failure-safe per record | Each run asserts on *its own* record (never a prior/parallel run's) and removes exactly it |
| (any) | **Backstop sweep** — delete orphaned marker-matching records (crashed runs) | Belt-and-suspenders against leaks |
| (validation-only cases) | **Read-only-by-default** — assert on a stable existing record; create nothing | Zero mutation = zero cleanup = parallel-safe by construction |

Net effect: each run starts from a known state and leaves no trace — the practical
equivalent of ATF's rollback, via **reuse + marked-create + API-delete + backstop**.

---

## Caveats

- **Session-bound.** The cookie + `g_ck` are valid only while the human's browser session
  is alive. Re-harvest when it expires (re-run `cdp_cookies.mjs`). Same dependency the UI
  path already has — just faster reads.
- **It's a real, privileged user.** Writes happen as that human (often admin). Scope queries,
  delete only what you created (markers!), and never run destructive sweeps without a tight
  marker filter.
- **Never commit cookies/tokens.** Treat `/tmp/sn_sess.txt` as a secret; it's a live session.
- **`glide_var` still filtered** on read *and* write — this path does not replace Path B / the
  SDK for **step-input** authoring; it complements them for **extraction** and **ordinary-table
  setup/teardown**.
- **IPv6.** Debug Chrome frequently binds `[::1]:9222`; if `127.0.0.1:9222` refuses, try `[::1]`.
```
