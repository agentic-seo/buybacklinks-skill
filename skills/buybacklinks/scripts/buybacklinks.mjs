#!/usr/bin/env node
// BuyBacklinks CLI: get your AI tool or SaaS listed on free directories from
// the terminal, a script or an AI agent. One file, no dependencies, Node 20+.
//
//   curl -fsSLO https://buybacklinks.dev/agents/buybacklinks.mjs
//   node buybacklinks.mjs login
//   node buybacklinks.mjs help
//
// It calls the REST API described at https://buybacklinks.dev/openapi.json
// (the same operations as the MCP server at /api/mcp). Credentials: the
// BUYBACKLINKS_API_KEY environment variable, or what `login` saved in
// ~/.config/buybacklinks/config.json (readable by you only).

import { spawn } from 'node:child_process';
import { randomBytes, createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { homedir } from 'node:os';
import path from 'node:path';
import { createInterface } from 'node:readline';
import { parseArgs } from 'node:util';

const VERSION = '1.0.1';
const EXIT = { ok: 0, refused: 1, usage: 2, login: 3 };

class Refused extends Error {
  constructor(code, message, hint, status) {
    super(message || code);
    this.code = code;
    this.hint = hint;
    this.status = status;
  }
}
class Usage extends Error {}

// ---- arguments ---------------------------------------------------------

const { values: opts, positionals } = (() => {
  try {
    return parseArgs({
      allowPositionals: true,
      options: {
        json: { type: 'boolean' },
        yes: { type: 'boolean', short: 'y' },
        help: { type: 'boolean', short: 'h' },
        version: { type: 'boolean', short: 'v' },
        'base-url': { type: 'string' },
        key: { type: 'boolean' },
        'read-only': { type: 'boolean' },
        quantity: { type: 'string', short: 'q' },
        plan: { type: 'string' },
        package: { type: 'string' },
        daily: { type: 'string' },
        kinds: { type: 'string' },
        only: { type: 'string' },
        exclude: { type: 'string' },
        'skip-account-sites': { type: 'boolean' },
        'no-directory': { type: 'boolean' },
        file: { type: 'string' },
        input: { type: 'string' },
        open: { type: 'boolean' },
        page: { type: 'string' },
        category: { type: 'string' },
      },
    });
  } catch (error) {
    console.error(String(error.message || error));
    process.exit(EXIT.usage);
  }
})();

const baseUrl = (
  opts['base-url'] ||
  process.env.BUYBACKLINKS_BASE_URL ||
  'https://buybacklinks.dev'
).replace(/\/+$/, '');

// ---- saved credentials -------------------------------------------------

const configDir = path.join(
  process.env.XDG_CONFIG_HOME || path.join(homedir(), '.config'),
  'buybacklinks'
);
const configFile = path.join(configDir, 'config.json');

function readConfig() {
  try {
    const all = JSON.parse(readFileSync(configFile, 'utf8'));
    return all[baseUrl] || undefined;
  } catch {
    return undefined;
  }
}

function writeConfig(entry) {
  let all = {};
  try {
    all = JSON.parse(readFileSync(configFile, 'utf8'));
  } catch {
    all = {};
  }
  if (entry) all[baseUrl] = entry;
  else delete all[baseUrl];
  mkdirSync(configDir, { recursive: true, mode: 0o700 });
  writeFileSync(configFile, JSON.stringify(all, null, 2), { mode: 0o600 });
}

async function refresh(entry) {
  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: entry.refreshToken,
    client_id: entry.clientId,
    resource: `${baseUrl}/api/mcp`,
  });
  const response = await fetch(`${baseUrl}/api/auth/oauth2/token`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body,
    signal: AbortSignal.timeout(30_000),
  });
  const token = await response.json().catch(() => ({}));
  if (!response.ok || !token.access_token) return undefined;
  const next = {
    ...entry,
    accessToken: token.access_token,
    refreshToken: token.refresh_token || entry.refreshToken,
    expiresAt: Date.now() + (token.expires_in || 3600) * 1000,
  };
  writeConfig(next);
  return next;
}

async function bearer() {
  if (process.env.BUYBACKLINKS_API_KEY) return process.env.BUYBACKLINKS_API_KEY;
  let entry = readConfig();
  if (!entry) return undefined;
  if (entry.type === 'key') return entry.key;
  if (entry.expiresAt && entry.expiresAt - Date.now() < 60_000)
    entry = await refresh(entry);
  return entry?.accessToken;
}

// ---- the API -------------------------------------------------------------

async function api(method, route, input, { auth = true, retry = true } = {}) {
  const token = auth ? await bearer() : undefined;
  let url = `${baseUrl}/api/v1${route}`;
  const getLike = method === 'GET' || method === 'DELETE';
  if (getLike && input && Object.keys(input).length)
    url += `?${new URLSearchParams(
      Object.entries(input).filter(([, v]) => v !== undefined).map(([k, v]) => [k, String(v)])
    )}`;
  let response;
  try {
    response = await fetch(url, {
      method,
      headers: {
        ...(token ? { authorization: `Bearer ${token}` } : {}),
        ...(getLike ? {} : { 'content-type': 'application/json' }),
        'user-agent': `buybacklinks-cli/${VERSION}`,
      },
      body: getLike ? undefined : JSON.stringify(input ?? {}),
      signal: AbortSignal.timeout(60_000),
    });
  } catch (error) {
    // a read is tried once more; an order is never sent twice
    if (retry && getLike) {
      await new Promise((r) => setTimeout(r, 2000));
      return api(method, route, input, { auth, retry: false });
    }
    throw new Refused('network', `Could not reach ${baseUrl}: ${error.message}`);
  }
  if (response.status === 429 && retry && getLike) {
    const wait = Number(response.headers.get('retry-after')) || 5;
    await new Promise((r) => setTimeout(r, Math.min(wait, 60) * 1000));
    return api(method, route, input, { auth, retry: false });
  }
  const result = await response.json().catch(() => ({}));
  if (result.ok) return result.data;
  throw new Refused(
    result.code || `http_${response.status}`,
    result.message,
    result.hint,
    response.status
  );
}

// ---- output --------------------------------------------------------------

const out = (data, human) => {
  if (opts.json) process.stdout.write(`${JSON.stringify(data, null, 2)}\n`);
  else human(data);
};
const line = (...parts) => console.log(parts.filter((p) => p !== undefined && p !== '').join('  '));
const money = (cents) => `$${(cents / 100).toFixed(cents % 100 ? 2 : 0)}`;

function table(rows, columns) {
  if (!rows.length) return;
  const widths = columns.map((c) =>
    Math.min(c.max || 60, Math.max(c.title.length, ...rows.map((r) => String(c.get(r) ?? '').length)))
  );
  const cell = (v, i) => {
    const s = String(v ?? '');
    return (s.length > widths[i] ? `${s.slice(0, widths[i] - 1)}…` : s).padEnd(widths[i]);
  };
  console.log(columns.map((c, i) => cell(c.title, i)).join('  '));
  for (const r of rows) console.log(columns.map((c, i) => cell(c.get(r), i)).join('  '));
}

async function ask(question, { hidden = false } = {}) {
  const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  if (hidden) {
    const write = rl._writeToOutput?.bind(rl);
    rl._writeToOutput = (s) => {
      if (s.includes(question)) write?.(s);
    };
  }
  const answer = await new Promise((resolve) => rl.question(question, resolve));
  rl.close();
  if (hidden) process.stdout.write('\n');
  return answer.trim();
}

async function confirm(question) {
  if (opts.yes) return true;
  if (!process.stdin.isTTY)
    throw new Usage(`${question} Add --yes to confirm when not at a terminal.`);
  return /^y(es)?$/i.test(await ask(`${question} [y/N] `));
}

function openBrowser(url) {
  const command =
    process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'cmd' : 'xdg-open';
  const args = process.platform === 'win32' ? ['/c', 'start', '', url] : [url];
  try {
    spawn(command, args, { stdio: 'ignore', detached: true }).unref();
    return true;
  } catch {
    return false;
  }
}

const list = (value) =>
  value ? value.split(',').map((s) => s.trim()).filter(Boolean) : undefined;
const int = (value, name) => {
  if (value === undefined) return undefined;
  const n = Number(value);
  if (!Number.isInteger(n)) throw new Usage(`${name} must be a whole number`);
  return n;
};

// ---- login ---------------------------------------------------------------

const b64url = (buf) => buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

async function loginWithBrowser() {
  const scope = `openid profile email offline_access read${opts['read-only'] ? '' : ' write'}`;
  const server = createServer();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = server.address().port;
  const redirectUri = `http://127.0.0.1:${port}/callback`;
  try {
    const registered = await fetch(`${baseUrl}/api/auth/oauth2/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        client_name: 'BuyBacklinks CLI',
        client_uri: 'https://buybacklinks.dev/agents',
        redirect_uris: [redirectUri],
        token_endpoint_auth_method: 'none',
        grant_types: ['authorization_code', 'refresh_token'],
        response_types: ['code'],
        scope,
      }),
      signal: AbortSignal.timeout(30_000),
    }).then((r) => r.json());
    if (!registered.client_id)
      throw new Refused('login_failed', registered.error_description || 'registration refused');
    const verifier = b64url(randomBytes(32));
    const challenge = b64url(createHash('sha256').update(verifier).digest());
    const state = b64url(randomBytes(16));
    const authorize = `${baseUrl}/api/auth/oauth2/authorize?${new URLSearchParams({
      response_type: 'code',
      client_id: registered.client_id,
      redirect_uri: redirectUri,
      scope,
      state,
      code_challenge: challenge,
      code_challenge_method: 'S256',
      resource: `${baseUrl}/api/mcp`,
    })}`;
    const code = new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Refused('login_timeout', 'No answer from the browser in 5 minutes')), 300_000);
      server.on('request', (req, res) => {
        const url = new URL(req.url, redirectUri);
        if (url.pathname !== '/callback') {
          res.writeHead(404).end();
          return;
        }
        const ok = url.searchParams.get('state') === state && url.searchParams.get('code');
        res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
        res.end(
          `<!doctype html><meta charset="utf-8"><title>BuyBacklinks CLI</title><body style="font-family:system-ui;padding:3rem"><h1 style="font-size:1.4rem">${
            ok ? 'Signed in. You can close this tab.' : 'Sign-in did not finish. Run the command again.'
          }</h1></body>`
        );
        clearTimeout(timer);
        if (ok) resolve(url.searchParams.get('code'));
        else reject(new Refused('login_denied', url.searchParams.get('error_description') || url.searchParams.get('error') || 'Not allowed'));
      });
    });
    console.error(`Opening your browser to sign in to BuyBacklinks.\nIf it does not open, visit:\n${authorize}\n`);
    openBrowser(authorize);
    const token = await fetch(`${baseUrl}/api/auth/oauth2/token`, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code: await code,
        redirect_uri: redirectUri,
        client_id: registered.client_id,
        code_verifier: verifier,
        resource: `${baseUrl}/api/mcp`,
      }),
      signal: AbortSignal.timeout(30_000),
    }).then((r) => r.json());
    if (!token.access_token) throw new Refused('login_failed', token.error_description || 'no token');
    writeConfig({
      type: 'oauth',
      clientId: registered.client_id,
      accessToken: token.access_token,
      refreshToken: token.refresh_token,
      expiresAt: Date.now() + (token.expires_in || 3600) * 1000,
      scope: token.scope,
    });
  } finally {
    server.close();
  }
}

async function login() {
  if (opts.key) {
    const key = process.stdin.isTTY
      ? await ask('Paste your API key (from Settings > AI agents): ', { hidden: true })
      : readFileSync(0, 'utf8').trim();
    if (!key.startsWith('bbl_')) throw new Usage('An API key starts with bbl_');
    writeConfig({ type: 'key', key });
  } else await loginWithBrowser();
  const me = await api('GET', '/account');
  out({ email: me.email }, () => line(`Signed in as ${me.email}.`, `${me.credits.available} credits available.`));
}

// ---- commands --------------------------------------------------------------

async function waitForRead(domain) {
  let read = await api('POST', '/site-reads', { domain });
  for (let i = 0; i < 40 && read.status === 'reading'; i++) {
    if (!opts.json) process.stderr.write('.');
    await new Promise((r) => setTimeout(r, 3000));
    read = await api('GET', `/site-reads/${encodeURIComponent(read.readId)}`);
  }
  if (!opts.json) process.stderr.write('\n');
  if (read.status !== 'ready')
    throw new Refused(`read_${read.status}`, read.status === 'refused' ? 'BuyBacklinks does not list this kind of site' : `The read ended: ${read.status}`);
  return read;
}

function showOrder(o) {
  line(`Order ${o.id}`, o.productName, `${o.status}${o.pausedAt ? ' (paused)' : ''}`);
  line(`  verified ${o.verified}`, `quota ${o.quota}`, o.dailyLimit ? `at most ${o.dailyLimit} a day` : '');
  if (o.directories?.length)
    table(o.directories, [
      { title: 'DIRECTORY', get: (d) => d.directory, max: 36 },
      { title: 'STATUS', get: (d) => d.status },
      { title: 'LISTING', get: (d) => d.listingUrl || '', max: 50 },
    ]);
  if (o.counts) line(`  ${o.counts.waiting ?? 0} waiting`, `${o.counts.skipped ?? 0} skipped`);
  if (o.questions?.length) {
    console.log(`\n${o.questions.length} questions wait for you (buybacklinks questions ${o.productId}).`);
  }
  console.log(`\n${o.url}`);
}

const commands = {
  login,
  async logout() {
    writeConfig(undefined);
    line('Signed out here. To end an app connection everywhere, use Settings > AI agents on buybacklinks.dev.');
  },
  async whoami() {
    const me = await api('GET', '/account');
    out(me, () => line(me.email, `${me.credits.available} credits available`, me.subscription ? `plan ${me.subscription.sku}` : ''));
  },
  async balance() {
    const me = await api('GET', '/account');
    out(me, () => {
      line(`Credits: ${me.credits.available} available, ${me.credits.held} held by open orders`);
      if (me.subscription) line(`Plan: ${me.subscription.sku}, ${me.subscription.usedThisMonth} used this month`);
      for (const p of me.unusedPlans) line(`Unused plan: ${p.sku} (${p.orderNo})`);
    });
  },
  async pricing() {
    const p = await api('GET', '/pricing', undefined, { auth: false });
    out(p, () => {
      if (p.listings) {
        line(`Listing credits: ${p.listings.min} to ${p.listings.max}, steps of ${p.listings.step}, valid ${p.listings.validDays} days`);
        for (const a of p.listings.priceAnchors) line(`  ${String(a.quantity).padStart(5)}  ${money(a.cents)}`);
      }
      for (const plan of p.plans) line(`${plan.title}: ${money(plan.cents)} a ${plan.interval}, ${plan.listingsPerMonth} listings a month`);
      line(p.rule);
    });
  },
  async dr(domain) {
    if (!domain) throw new Usage('buybacklinks dr <domain>');
    const r = await api('POST', '/domain-rating', { domain }, { auth: Boolean(await bearer()) });
    out(r, () => line(r.domain, `DR ${r.domainRating}`, `${r.backlinks} backlinks`, `${r.refdomains} referring domains`));
  },
  async read(domain) {
    if (!domain) throw new Usage('buybacklinks read <domain>');
    const r = await waitForRead(domain);
    out(r, () => {
      line(r.draft?.name, r.draft?.category);
      line(r.draft?.tagline);
      line(r.draft?.description);
      line(`readId ${r.readId}`);
    });
  },
  async add(domain) {
    if (!domain) throw new Usage('buybacklinks add <domain>');
    const r = await waitForRead(domain);
    const p = await api('POST', '/products', { readId: r.readId });
    out(p, () => {
      line(`Added ${p.name} (${p.id})`, p.admission);
      if (p.fit) line(`Fits ${p.fit.sharePercent}% of the directories for its kind`);
      console.log(p.workspaceUrl);
    });
  },
  async products() {
    const { products } = await api('GET', '/products');
    out(products, () =>
      table(products, [
        { title: 'ID', get: (p) => p.id, max: 36 },
        { title: 'NAME', get: (p) => p.name, max: 30 },
        { title: 'ADMISSION', get: (p) => p.admission },
        { title: 'FIT', get: (p) => (p.fit ? `${p.fit.sharePercent}%` : '') },
      ])
    );
  },
  async product(id) {
    if (!id) throw new Usage('buybacklinks product <productId>');
    const p = await api('GET', `/products/${encodeURIComponent(id)}`);
    out(p, () => {
      line(p.name, p.url, p.admission, p.admissionReason);
      if (p.fit) {
        line(`Fits ${p.fit.sharePercent}% of the directories for its kind`);
        for (const f of p.fit.missingFields) line(`  +${f.addsPercent}% with ${f.field}`);
      }
      console.log(p.workspaceUrl);
    });
  },
  async trial(domain) {
    if (!domain) throw new Usage('buybacklinks trial <domain>');
    const r = await waitForRead(domain);
    const t = await api('POST', '/trial', { readId: r.readId });
    out(t, () => line(`Free trial started: order ${t.orderId}`, t.orderUrl));
  },
  async order(productId) {
    if (!productId) throw new Usage('buybacklinks order <productId> --quantity <n>');
    const plan = opts.plan || (opts.package ? 'package' : 'credits');
    const quantity = int(opts.quantity, '--quantity');
    if (plan === 'credits' && !quantity) throw new Usage('Give --quantity: the most listings this order may pay for');
    if (!(await confirm(plan === 'credits' ? `Order up to ${quantity} listings (one credit each, only when verified)?` : `Order with your ${plan}?`)))
      return;
    const o = await api('POST', '/orders', {
      productId,
      plan,
      ...(quantity ? { quantity } : {}),
      ...(opts.package ? { packageOrderNo: opts.package } : {}),
      ...(opts.daily ? { dailyLimit: int(opts.daily, '--daily') } : {}),
      ...(opts['skip-account-sites'] ? { skipAccountSites: true } : {}),
      ...(opts.kinds ? { directoryKinds: list(opts.kinds) } : {}),
      ...(opts.only ? { onlyDirectories: list(opts.only) } : {}),
      ...(opts.exclude ? { excludeDirectories: list(opts.exclude) } : {}),
      ...(opts['no-directory'] ? { listOnDirectory: false } : {}),
    });
    out(o, () => line(`Order ${o.orderId} started`, o.creditsStillAvailable !== undefined ? `${o.creditsStillAvailable} credits still available` : '', o.orderUrl));
  },
  async orders(id) {
    if (id) {
      const o = await api('GET', `/orders/${encodeURIComponent(id)}`);
      out(o, () => showOrder(o));
      return;
    }
    const { orders } = await api('GET', '/orders');
    out(orders, () =>
      table(orders, [
        { title: 'ID', get: (o) => o.id, max: 36 },
        { title: 'PRODUCT', get: (o) => o.productName, max: 24 },
        { title: 'STATUS', get: (o) => `${o.status}${o.pausedAt ? ' (paused)' : ''}${o.waitsForAnswers ? ' (asks you)' : ''}` },
        { title: 'VERIFIED', get: (o) => `${o.verified}/${o.quota || '-'}` },
      ])
    );
  },
  async pause(id) {
    if (!id) throw new Usage('buybacklinks pause <orderId>');
    const o = await api('POST', `/orders/${encodeURIComponent(id)}/pace`, { paused: true });
    out(o, () => line(`Order ${o.id} paused`));
  },
  async resume(id) {
    if (!id) throw new Usage('buybacklinks resume <orderId>');
    const o = await api('POST', `/orders/${encodeURIComponent(id)}/pace`, { paused: false });
    out(o, () => line(`Order ${o.id} resumed`));
  },
  async limit(id, n) {
    if (!id || n === undefined) throw new Usage('buybacklinks limit <orderId> <per-day, 0 for none>');
    const o = await api('POST', `/orders/${encodeURIComponent(id)}/pace`, { dailyLimit: int(n, 'per-day') });
    out(o, () => line(`Order ${o.id}: ${o.dailyLimit ? `at most ${o.dailyLimit} a day` : 'no daily limit'}`));
  },
  async end(id) {
    if (!id) throw new Usage('buybacklinks end <orderId>');
    if (!(await confirm('End this order for good? Nothing more is submitted; unspent credits come back.'))) return;
    const o = await api('POST', `/orders/${encodeURIComponent(id)}/end`);
    out(o, () => line(`Order ${o.id} ended`, `${o.verified} verified`));
  },
  async questions(productId) {
    if (!productId) throw new Usage('buybacklinks questions <productId>');
    const q = await api('GET', `/products/${encodeURIComponent(productId)}/questions`);
    out(q, () => {
      if (!q.questions.length) line('No questions wait for you.');
      for (const x of q.questions) {
        line(`${x.question || x.field}`, `(${x.kind}; answer with ${x.answerWith})`);
        if (x.options) line(`  options: ${x.options.map((o) => o.value).join(', ')}`);
        if (x.directories?.length) line(`  asked by ${x.directories.map((d) => `${d.directory}:${d.field}`).join(', ')}`);
      }
    });
  },
  async answer(productId) {
    if (!productId || !opts.file) throw new Usage('buybacklinks answer <productId> --file answers.json  ([{"directory","field","values":[...]}])');
    const answers = JSON.parse(readFileSync(opts.file, 'utf8'));
    const r = await api('POST', `/products/${encodeURIComponent(productId)}/answers`, { answers });
    out(r, () => line(`Saved ${r.saved} answers`));
  },
  async listings(productId) {
    if (!productId) throw new Usage('buybacklinks listings <productId>');
    const { listings } = await api('GET', `/products/${encodeURIComponent(productId)}/listings`);
    out(listings, () =>
      table(listings, [
        { title: 'DIRECTORY', get: (l) => l.directory, max: 36 },
        { title: 'STATUS', get: (l) => l.status },
        { title: 'VERIFIED', get: (l) => (l.verifiedAt || '').slice(0, 10) },
        { title: 'LISTING', get: (l) => l.listingUrl || '', max: 60 },
      ])
    );
  },
  async 'submit-tool'(productId) {
    if (!productId) throw new Usage('buybacklinks submit-tool <productId>');
    const r = await api('POST', `/products/${encodeURIComponent(productId)}/tool-listing`);
    out(r, () =>
      r.existing
        ? line(`Already on the directory: ${baseUrl}/tools/${r.existing.slug}`, r.existing.live ? 'live' : 'in review')
        : line(`Submitted: ${r.listing.status}`)
    );
  },
  async tools(query) {
    const r = await api('GET', '/tools', { query, category: opts.category, page: opts.page }, { auth: false });
    out(r, () => table(r.tools, [
      { title: 'NAME', get: (t) => t.name, max: 28 },
      { title: 'CATEGORY', get: (t) => t.category },
      { title: 'URL', get: (t) => t.url, max: 60 },
    ]));
  },
  async buy(quantity) {
    const plan = opts.plan || 'listings';
    const q = plan === 'listings' ? int(quantity ?? opts.quantity, 'quantity') : undefined;
    if (plan === 'listings' && !q) throw new Usage('buybacklinks buy <credits>   or   buybacklinks buy --plan pro-monthly');
    const r = await api('POST', '/checkout-links', { plan, ...(q ? { quantity: q } : {}) });
    out(r, () => {
      line(`${r.credits ? `${r.credits} listing credits` : r.plan}: ${money(r.cents)}`);
      line(`Pay here (you sign in and confirm the price): ${r.url}`);
    });
    if (opts.open && !opts.json) openBrowser(r.url);
  },
  async call(name) {
    if (!name) throw new Usage('buybacklinks call <operation> [--input \'{"key":"value"}\']');
    const doc = await fetch(`${baseUrl}/openapi.json`, { signal: AbortSignal.timeout(30_000) }).then((r) => r.json());
    let found;
    for (const [route, methods] of Object.entries(doc.paths))
      for (const [method, op] of Object.entries(methods)) if (op.operationId === name) found = { route, method: method.toUpperCase() };
    if (!found) throw new Usage(`No operation ${name}. Operations: ${Object.values(doc.paths).flatMap((m) => Object.values(m).map((o) => o.operationId)).join(', ')}`);
    const input = opts.input ? JSON.parse(opts.input) : {};
    const route = found.route.replace(/\{(\w+)\}/g, (_, k) => {
      const v = input[k];
      delete input[k];
      if (v === undefined) throw new Usage(`--input needs ${k}`);
      return encodeURIComponent(v);
    });
    const data = await api(found.method, route, input);
    process.stdout.write(`${JSON.stringify(data, null, 2)}\n`);
  },
};

const help = `BuyBacklinks CLI ${VERSION}: free directory listings for your AI tool or SaaS
${baseUrl}

  login [--read-only]       sign in with your browser (or: login --key, to paste an API key)
  logout | whoami | balance | pricing
  dr <domain>               a domain's Domain Rating (free)
  read <domain>             draft a product's details from its website
  add <domain>              add a product from its website
  products | product <id>
  trial <domain>            the free one-directory trial (once)
  order <productId> --quantity <n> [--daily <n>] [--skip-account-sites]
        [--kinds a,b] [--only d1,d2] [--exclude d1,d2] [--plan credits|package|subscription]
  orders [<orderId>]        your orders, or one with each directory's result
  pause | resume <orderId>  limit <orderId> <per-day>  end <orderId>
  questions <productId>     what directories ask   answer <productId> --file answers.json
  listings <productId>      every directory that lists the product
  submit-tool <productId>   list it free on the BuyBacklinks AI tool directory
  tools [query]             search that directory
  buy <credits> [--open]    a payment link for you to open (or: buy --plan pro-monthly)
  call <operation> [--input '{...}']   any operation of ${baseUrl}/openapi.json

  --json   machine-readable output     --yes   no confirmation prompts
  Credentials: BUYBACKLINKS_API_KEY, or what login saved. Exit codes: 0 ok, 1 refused, 2 usage, 3 not signed in.
  The CLI never pays: buying always happens on a page you open.`;

async function main() {
  const [name, ...rest] = positionals;
  if (opts.version) return console.log(VERSION);
  if (!name || opts.help || name === 'help') return console.log(help);
  const command = commands[name];
  if (!command) throw new Usage(`Unknown command ${name}. Run: buybacklinks help`);
  await command(...rest);
}

main().catch((error) => {
  if (error instanceof Usage) {
    console.error(error.message);
    process.exit(EXIT.usage);
  }
  if (error instanceof Refused) {
    if (opts.json)
      process.stdout.write(`${JSON.stringify({ ok: false, code: error.code, message: error.message, hint: error.hint })}\n`);
    else {
      console.error(`${error.code}${error.message && error.message !== error.code ? `: ${error.message}` : ''}`);
      if (error.code === 'login_required' || error.code === 'invalid_token')
        console.error('Run: buybacklinks login   (or set BUYBACKLINKS_API_KEY)');
      else if (error.hint) console.error(error.hint);
    }
    process.exit(error.code === 'login_required' || error.code === 'invalid_token' ? EXIT.login : EXIT.refused);
  }
  console.error(error?.stack || String(error));
  process.exit(EXIT.refused);
});

