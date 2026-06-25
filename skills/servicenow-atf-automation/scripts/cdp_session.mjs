#!/usr/bin/env node
// cdp_session.mjs — reuse a logged-in CDP-debuggable Chrome to call the ServiceNow
// API on SSO/MFA instances where Basic Auth is rejected (401 "User Not Authenticated").
//
// This is the executable companion to references/sso-cdp-session-extraction.md. The skill's
// other scripts authenticate with SN_ATF_USER:SN_ATF_PASSWORD (Basic Auth); on an SSO + MFA
// tenant the federated user has no local password, so those scripts 401. This tool instead
// borrows the human's already-authenticated browser session over the Chrome DevTools Protocol
// and issues requests with `page.evaluate(fetch)` — which runs inside the live document and
// inherits the session cookies (JSESSIONID / glide_session_store / …) + g_ck automatically.
//
// Zero dependencies (Node >= 18: global WebSocket + fetch).
//
// Prereq: a human launched Chrome with --remote-debugging-port and logged into the instance
//         once via SSO/MFA in that window. macOS often binds IPv6 → use http://[::1]:9222.
//
// Env:
//   SN_ATF_INSTANCE   required, e.g. https://your-instance.service-now.com
//   CDP_ENDPOINT      optional, default http://[::1]:9222
//
// Usage:
//   node cdp_session.mjs harvest                 # print COOKIE_HEADER=... and G_CK=... (for curl)
//   node cdp_session.mjs get <relative/path>     # authenticated GET via in-page fetch → JSON
//   node cdp_session.mjs extract <table> [query] # paged, resilient table extract → JSON array (stdout)
//   node cdp_session.mjs atf [outDir]            # dump all ATF tables to outDir (default ./atf-extract)
//
// Examples:
//   node cdp_session.mjs get "api/now/table/sys_atf_test?sysparm_limit=1"
//   node cdp_session.mjs extract sys_atf_step "test=<sys_id>^ORDERBYorder" > steps.json
//   node cdp_session.mjs atf ./atf-extract
//
// Reads are safe alongside other CDP clients (a Playwright/automation session attached to the
// same Chrome). This tool never navigates an existing tab; it only attaches and evaluates.

const CDP = (process.env.CDP_ENDPOINT || 'http://[::1]:9222').replace(/\/$/, '');
const INSTANCE = (process.env.SN_ATF_INSTANCE || '').replace(/\/$/, '');
if (!INSTANCE) { console.error('SN_ATF_INSTANCE is required (e.g. https://your-instance.service-now.com)'); process.exit(2); }
const HOST = INSTANCE.replace(/^https?:\/\//, '').split('/')[0];
const HOST_RE = new RegExp(HOST.replace(/[.]/g, '\\.').replace(/^[^.]+\./, '(^|\\.)') + '$|' + HOST.replace(/[.]/g, '\\.'));

// ---------- minimal CDP client over a page target's websocket ----------
async function listTargets() { return await (await fetch(CDP + '/json/list')).json(); }

class Page {
  constructor(wsUrl) { this.wsUrl = wsUrl; this.id = 0; this.pending = new Map(); }
  connect() {
    return new Promise((res, rej) => {
      this.ws = new WebSocket(this.wsUrl);
      this.ws.addEventListener('open', () => res());
      this.ws.addEventListener('error', e => rej(new Error('WS error ' + (e.message || ''))));
      this.ws.addEventListener('message', e => {
        const m = JSON.parse(e.data);
        if (m.id && this.pending.has(m.id)) {
          const { resolve, reject } = this.pending.get(m.id); this.pending.delete(m.id);
          m.error ? reject(new Error(JSON.stringify(m.error))) : resolve(m.result);
        }
      });
    });
  }
  send(method, params = {}) {
    return new Promise((resolve, reject) => {
      const i = ++this.id; this.pending.set(i, { resolve, reject });
      this.ws.send(JSON.stringify({ id: i, method, params }));
    });
  }
  async evaluate(expression) {
    const r = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error('EVAL_EXC: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text));
    return r.result?.value;
  }
  close() { try { this.ws.close(); } catch {} }
}

// Attach to an instance page that is authenticated (g_ck present) and, optionally, can read
// `probePath` (returns HTTP 200). Retries scanning up to ~90s so it survives the operator
// briefly navigating their own tab. Never opens or navigates a tab.
async function freshAuthedPage(probePath) {
  for (let i = 0; i < 90; i++) {
    const cands = (await listTargets()).filter(t => t.type === 'page' && HOST_RE.test(t.url || ''));
    for (const c of cands) {
      const page = new Page(c.webSocketDebuggerUrl);
      try {
        await page.connect();
        const ok = await page.evaluate(`(async function(){
          if (!(window.g_ck && String(window.g_ck).length>10)) return 'nogck';
          ${probePath ? `const r = await fetch(${JSON.stringify(INSTANCE + '/' + probePath)},{headers:{'Accept':'application/json','X-UserToken':window.g_ck}}); return r.status;` : `return 200;`}
        })()`);
        if (ok === 200) return page;
        page.close();
      } catch { try { page.close(); } catch {} }
    }
    if (cands.length === 0 && i === 0) {
      console.error(`No ${HOST} tab open in the debug Chrome. Open ${INSTANCE} and log in, then retry.`);
    }
    await new Promise(r => setTimeout(r, 1000));
  }
  throw new Error(`No authenticated ${HOST} page (g_ck${probePath ? ' + readable ' + probePath : ''}) found after 90s`);
}

// in-page authenticated fetch; returns {status,total,result}
async function snGet(page, relPath) {
  const url = INSTANCE + '/' + relPath.replace(/^\//, '');
  const raw = await page.evaluate(`(async function(){
    try {
      const r = await fetch(${JSON.stringify(url)},{headers:{'Accept':'application/json','X-UserToken':window.g_ck||''}});
      let b=null; try{b=await r.json();}catch(e){b={parseErr:String(e)};}
      return JSON.stringify({status:r.status,total:r.headers.get('X-Total-Count'),result:b.result!==undefined?b.result:b});
    } catch(e){ return JSON.stringify({err:String(e)}); }
  })()`);
  return JSON.parse(raw);
}

// ---------- subcommands ----------
async function cmdHarvest() {
  // print COOKIE_HEADER + G_CK for curl-based workflows (mirrors sso-cdp-session-extraction.md)
  const cands = (await listTargets()).filter(t => t.type === 'page' && HOST_RE.test(t.url || ''));
  const t = cands[0] || (await listTargets()).find(x => x.type === 'page');
  if (!t) { console.error('NO_PAGE_TARGET'); process.exit(2); }
  const page = new Page(t.webSocketDebuggerUrl); await page.connect();
  const { cookies } = await page.send('Network.getAllCookies');     // gets httpOnly cookies too
  const sn = cookies.filter(c => HOST_RE.test(c.domain || ''));
  const gck = await page.evaluate('(window.g_ck||"")+""');
  console.log('COOKIE_HEADER=' + sn.map(c => `${c.name}=${c.value}`).join('; '));
  console.log('G_CK=' + (gck || ''));
  page.close();
}

async function cmdGet(relPath) {
  if (!relPath) { console.error('usage: get <relative/path>'); process.exit(2); }
  let page = await freshAuthedPage();
  let res;
  // retry through transient 403s (a session impersonation blip) and operator navigation
  for (let attempt = 0; attempt < 8; attempt++) {
    try {
      res = await snGet(page, relPath);
      if (res.status === undefined || (res.status >= 200 && res.status < 300)) break;
    } catch { /* context lost — re-pick below */ }
    process.stderr.write(`\r  ${relPath.split('?')[0]} → ${res?.status || 'err'}, retry ${attempt + 1}   `);
    try { page.close(); } catch {}
    await new Promise(r => setTimeout(r, Math.min(1000 + attempt * 800, 6000)));
    page = await freshAuthedPage();
  }
  process.stderr.write('\n');
  page.close();
  console.log(JSON.stringify(res.result ?? res, null, 1));
}

// paged, resilient extract of one table → array of records (stdout, or returned to caller)
async function extractTable(table, query = '', { fields = '', displayValue = 'all', chunk = 1000, toStdout = true } = {}) {
  let page = await freshAuthedPage(`api/now/table/${table}?sysparm_limit=1&sysparm_fields=sys_id`);
  const rows = []; let offset = 0, total = null;
  for (;;) {
    const params = new URLSearchParams({ sysparm_exclude_reference_link: 'true', sysparm_limit: String(chunk), sysparm_offset: String(offset) });
    if (query) params.set('sysparm_query', query);
    if (fields) params.set('sysparm_fields', fields);
    if (displayValue) params.set('sysparm_display_value', displayValue);
    const path = `api/now/table/${table}?` + params.toString();
    let res, ok = false;
    for (let attempt = 0; attempt < 50; attempt++) {
      try {
        res = await snGet(page, path);
        if (res.status === 200 && Array.isArray(res.result)) { ok = true; break; }
      } catch { /* context lost — re-pick below */ }
      // transient 403 (session impersonation blip) or operator navigation → re-attach + back off
      try { page.close(); } catch {}
      await new Promise(r => setTimeout(r, Math.min(1000 + attempt * 800, 8000)));
      page = await freshAuthedPage(`api/now/table/${table}?sysparm_limit=1&sysparm_fields=sys_id`);
    }
    if (!ok) throw new Error(`${table}@${offset} unrecoverable: ${JSON.stringify(res).slice(0, 200)}`);
    rows.push(...res.result); total = res.total || total;
    process.stderr.write(`\r  ${table}: ${rows.length}${total ? '/' + total : ''}   `);
    if (res.result.length < chunk) break;
    offset += chunk;
    await new Promise(r => setTimeout(r, 150));
  }
  process.stderr.write('\n');
  page.close();
  if (toStdout) console.log(JSON.stringify(rows, null, 1));
  return rows;
}

async function cmdAtf(outDir = './atf-extract') {
  const { mkdirSync, writeFileSync } = await import('node:fs');
  mkdirSync(outDir, { recursive: true });
  const tables = {
    sys_atf_step_config: { fields: '' },
    sys_atf_test: { fields: 'sys_id,name,active,description,sys_class_name,sys_scope,sys_created_on,sys_updated_on,sys_created_by', chunk: 500 },
    sys_atf_test_suite: { fields: 'sys_id,name,active,description,parent,sys_scope' },
    sys_atf_test_suite_test: { fields: 'sys_id,test_suite,test,order,active' },
    sys_atf_step: { fields: 'sys_id,test,order,step_config,display_name,description,table,notes,active,timeout,sys_class_name', chunk: 1000 },
  };
  const counts = {};
  for (const [t, opt] of Object.entries(tables)) {
    const rows = await extractTable(t, '', { ...opt, toStdout: false });
    writeFileSync(`${outDir}/${t}.json`, JSON.stringify(rows, null, 1));
    counts[t] = rows.length;
    console.error(`  wrote ${outDir}/${t}.json (${rows.length})`);
  }
  console.error('DONE ' + JSON.stringify(counts));
}

// ---------- dispatch ----------
const [cmd, a, b] = process.argv.slice(2);
try {
  if (cmd === 'harvest') await cmdHarvest();
  else if (cmd === 'get') await cmdGet(a);
  else if (cmd === 'extract') await extractTable(a, b || '');
  else if (cmd === 'atf') await cmdAtf(a);
  else { console.error('usage: cdp_session.mjs <harvest|get <path>|extract <table> [query]|atf [outDir]>'); process.exit(2); }
  process.exit(0);
} catch (e) { console.error('ERROR: ' + e.message); process.exit(1); }
