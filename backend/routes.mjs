import { analyzeDraft } from "./draft-analysis.mjs";

const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };
const SESSION = /^[A-Za-z0-9_-]{20,200}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EVENT_NAME = /^[a-z][a-z0-9_]{1,39}$/;

let databaseReady = false;

// Remote databases are migrated with wrangler; this idempotent guard also
// initializes the fresh in-memory D1 used by local checks and development.
async function ensureDatabase(env) {
  if (!env?.DB || databaseReady) return;
  await env.DB.exec(`
    CREATE TABLE IF NOT EXISTS shipsite_users (user_key TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, name TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS shipsite_sessions (token TEXT PRIMARY KEY, user_key TEXT NOT NULL REFERENCES shipsite_users(user_key), created_at TEXT NOT NULL, expires_at TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS idx_shipsite_sessions_user ON shipsite_sessions(user_key);
    CREATE TABLE IF NOT EXISTS shipsite_contact_messages (id TEXT PRIMARY KEY, path TEXT, payload TEXT NOT NULL, created_at TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS shipsite_events (id TEXT PRIMARY KEY, name TEXT NOT NULL, path TEXT, props TEXT NOT NULL, sid TEXT NOT NULL DEFAULT '', occurred_at TEXT, created_at TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS idx_shipsite_events_created_at ON shipsite_events(created_at);
    CREATE INDEX IF NOT EXISTS idx_shipsite_events_name_created ON shipsite_events(name, created_at);
    CREATE TABLE IF NOT EXISTS scans (id TEXT PRIMARY KEY, user_key TEXT REFERENCES shipsite_users(user_key), title TEXT, words INTEGER NOT NULL, score INTEGER NOT NULL, created_at TEXT NOT NULL, client_request_id TEXT);
    CREATE INDEX IF NOT EXISTS idx_scans_user_created ON scans(user_key, created_at);
    CREATE TABLE IF NOT EXISTS shipsite_rate_limits (key TEXT PRIMARY KEY, window_start INTEGER NOT NULL, count INTEGER NOT NULL DEFAULT 0);
    CREATE TABLE IF NOT EXISTS shipsite_oauth_states (state TEXT PRIMARY KEY, proof TEXT NOT NULL, expires_at TEXT NOT NULL);
  `);
  try { await env.DB.prepare("ALTER TABLE shipsite_events ADD COLUMN occurred_at TEXT").run(); } catch { /* column already exists */ }
  await env.DB.prepare("UPDATE shipsite_events SET occurred_at = created_at WHERE occurred_at IS NULL").run();
  databaseReady = true;
}

function json(value, status = 200, extra = {}) {
  return new Response(JSON.stringify(value), { status, headers: { ...JSON_HEADERS, ...extra } });
}
function randomId(prefix) {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return prefix + Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}
function cookie(request, name) {
  const match = (request.headers.get("cookie") || "").split(/;\s*/).find((part) => part.startsWith(name + "="));
  if (!match) return "";
  try { return decodeURIComponent(match.slice(name.length + 1)); } catch { return ""; }
}
function sessionCookie(token, production, maxAge = 60 * 60 * 24 * 30) {
  return `__session=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax;${production ? " Secure;" : ""} Max-Age=${maxAge}`;
}
async function userKeyFor(request, env) {
  if (!env.DB) return null;
  const token = cookie(request, "__session");
  if (!SESSION.test(token)) return null;
  const row = await env.DB.prepare("SELECT user_key FROM shipsite_sessions WHERE token = ? AND expires_at > ? LIMIT 1").bind(token, new Date().toISOString()).first();
  return row?.user_key || null;
}
async function digestUserKey(value, env) {
  const bytes = new TextEncoder().encode(`${env.SHIPSITE_USER_KEY_SALT || env.SHIPSITE_PROJECT_ID}:${value}`);
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, "0")).join("");
}
function visitorKey(request) {
  return request.headers.get("x-shipsite-qa-visit") || request.headers.get("cf-connecting-ip") || "anonymous";
}
async function rateLimit(env, request, bucket, limit, windowSeconds) {
  if (!env.DB) return false;
  const now = Date.now();
  const key = await digestUserKey(`${bucket}:${visitorKey(request)}`, env);
  const row = await env.DB.prepare("SELECT window_start, count FROM shipsite_rate_limits WHERE key = ?").bind(key).first();
  if (!row || now - Number(row.window_start) >= windowSeconds * 1000) {
    await env.DB.prepare("INSERT INTO shipsite_rate_limits (key, window_start, count) VALUES (?, ?, 1) ON CONFLICT(key) DO UPDATE SET window_start = excluded.window_start, count = 1").bind(key, now).run();
    return false;
  }
  if (Number(row.count) >= limit) return true;
  await env.DB.prepare("UPDATE shipsite_rate_limits SET count = count + 1 WHERE key = ?").bind(key).run();
  return false;
}
async function readJson(request, maxBytes = 120000) {
  const length = Number(request.headers.get("content-length") || 0);
  if (length > maxBytes) return { error: "payload_too_large", status: 413 };
  try {
    const value = await request.json();
    if (!value || typeof value !== "object" || Array.isArray(value)) return { error: "invalid_body", status: 400 };
    return { value };
  } catch { return { error: "invalid_body", status: 400 }; }
}
function publicOrigin(env, request) {
  return env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin;
}
function googleConfig(env) {
  const id = env.SHIPSITE_ENVIRONMENT === "preview" ? env.GOOGLE_CLIENT_ID_PREVIEW : env.GOOGLE_CLIENT_ID;
  const secret = env.SHIPSITE_ENVIRONMENT === "preview" ? env.GOOGLE_CLIENT_SECRET_PREVIEW : env.GOOGLE_CLIENT_SECRET;
  return { id, secret };
}

async function authRoute(request, env, url) {
  const path = url.pathname;
  const { id, secret } = googleConfig(env);
  const production = env.SITE_ENV === "production";
  if (path === "/api/auth/config") {
    return json({ sign_in_ready: Boolean(id && secret) });
  }
  if (path === "/api/auth/me") {
    const userKey = await userKeyFor(request, env);
    if (!userKey) return json({ error: "unauthorized" }, 401);
    const user = await env.DB.prepare("SELECT email, name FROM shipsite_users WHERE user_key = ?").bind(userKey).first();
    return user ? json({ email: user.email, name: user.name }) : json({ error: "unauthorized" }, 401);
  }
  if (path === "/api/auth/google/start") {
    if (!id || !secret) return json({ error: "unavailable" }, 503);
    const state = crypto.randomUUID();
    // One browser proof shared by every concurrent Google start; each attempt
    // gets its own server-side state row bound to that proof, so a second
    // start never overwrites the first attempt's validation.
    let proof = cookie(request, "shipsite_oauth_proof");
    if (!proof) proof = crypto.randomUUID();
    let stateCookie = `shipsite_oauth_proof=${proof}; Path=/; HttpOnly; SameSite=Lax;${production ? " Secure;" : ""} Max-Age=600`;
    if (env.DB) {
      await ensureDatabase(env);
      const expires = new Date(Date.now() + 600 * 1000).toISOString();
      await env.DB.prepare("INSERT INTO shipsite_oauth_states (state, proof, expires_at) VALUES (?, ?, ?)").bind(state, proof, expires).run();
      await env.DB.prepare("DELETE FROM shipsite_oauth_states WHERE expires_at <= ?").bind(new Date().toISOString()).run();
    } else {
      stateCookie = `shipsite_oauth_proof=${proof}; shipsite_oauth_state=${state}; Path=/; HttpOnly; SameSite=Lax;${production ? " Secure;" : ""} Max-Age=600`;
    }
    const target = new URL("https://accounts.google.com/o/oauth2/v2/auth");
    target.searchParams.set("client_id", id);
    target.searchParams.set("redirect_uri", `${publicOrigin(env, request)}/api/auth/google/callback`);
    target.searchParams.set("response_type", "code");
    target.searchParams.set("scope", "openid email profile");
    target.searchParams.set("state", state);
    return new Response(null, { status: 302, headers: { location: target.toString(), "set-cookie": stateCookie, "cache-control": "no-store" } });
  }
  if (path === "/api/auth/google/callback") {
    const clean = () => new Response(null, { status: 302, headers: { location: "/?auth=failed", "cache-control": "no-store" } });
    const state = url.searchParams.get("state");
    const proof = cookie(request, "shipsite_oauth_proof");
    const code = url.searchParams.get("code");
    if (!id || !secret || !state || !proof || !code || !env.DB) return clean();
    // Atomic single-use consumption: the DELETE matches state, browser proof
    // and expiry in one statement, so either callback order validates exactly
    // once and a replayed or expired state is rejected before any exchange.
    await ensureDatabase(env);
    const consumed = await env.DB.prepare("DELETE FROM shipsite_oauth_states WHERE state = ? AND proof = ? AND expires_at > ?").bind(state, proof, new Date().toISOString()).run();
    if (!consumed.meta || Number(consumed.meta.changes) < 1) return clean();
    try {
      const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "content-type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ code, client_id: id, client_secret: secret, redirect_uri: `${publicOrigin(env, request)}/api/auth/google/callback`, grant_type: "authorization_code" }),
      });
      const tokens = await tokenResponse.json();
      if (!tokenResponse.ok || !tokens.id_token) return clean();
      const verified = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(tokens.id_token)}`);
      const identity = await verified.json();
      if (!verified.ok || identity.aud !== id || !identity.sub || !identity.email) return clean();
      const userKey = await digestUserKey(identity.sub, env);
      const now = new Date().toISOString();
      await env.DB.prepare("INSERT INTO shipsite_users (user_key, email, name, created_at, updated_at) VALUES (?, ?, ?, ?, ?) ON CONFLICT(user_key) DO UPDATE SET email = excluded.email, name = excluded.name, updated_at = excluded.updated_at").bind(userKey, identity.email, identity.name || "", now, now).run();
      const token = crypto.randomUUID() + crypto.randomUUID();
      const expires = new Date(Date.now() + 30 * 86400000).toISOString();
      await env.DB.prepare("INSERT INTO shipsite_sessions (token, user_key, created_at, expires_at) VALUES (?, ?, ?, ?)").bind(token, userKey, now, expires).run();
      return new Response(null, { status: 302, headers: { location: "/", "set-cookie": [sessionCookie(token, production), `shipsite_session_hint=1; Path=/; SameSite=Lax;${production ? " Secure;" : ""} Max-Age=${60 * 60 * 24 * 30}`], "cache-control": "no-store" } });
    } catch { return clean(); }
  }
  if ((path === "/api/auth/signout" || path === "/api/auth/logout") && request.method === "POST") {
    const token = cookie(request, "__session");
    if (env.DB && token) await env.DB.prepare("DELETE FROM shipsite_sessions WHERE token = ?").bind(token).run();
    return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { ...JSON_HEADERS, "set-cookie": [sessionCookie("", production, 0), "shipsite_session_hint=; Path=/; SameSite=Lax; Max-Age=0"] } });
  }
  return null;
}

async function scansRoute(request, env, url) {
  if (url.pathname === "/api/scans" && request.method === "GET") {
    if (!env.DB) return json({ error: "database_unavailable" }, 503);
    const userKey = await userKeyFor(request, env);
    const rows = userKey
      ? await env.DB.prepare("SELECT id, words, score, created_at FROM scans WHERE user_key = ? ORDER BY created_at DESC LIMIT 50").bind(userKey).all()
      : await env.DB.prepare("SELECT id, words, score, created_at FROM scans WHERE user_key IS NULL ORDER BY created_at DESC LIMIT 50").all();
    return json({ scans: rows.results || [] });
  }
  if (url.pathname === "/api/scans" && request.method === "POST") {
    if (!env.DB) return json({ error: "database_unavailable" }, 503);
    const body = await readJson(request);
    if (body.error) return json({ error: body.error }, body.status);
    const { text, title = "", clientRequestId = "" } = body.value;
    if (typeof text !== "string" || text.length > 100000) return json({ error: "text_required", detail: "Supply text up to 100,000 characters." }, 400);
    let analysis;
    try { analysis = analyzeDraft(text); } catch { return json({ error: "text_required" }, 400); }
    if (analysis.words < 20) return json({ error: "too_short", words: analysis.words }, 400);
    if (analysis.words > 2500) return json({ error: "too_long", words: analysis.words }, 400);
    const userKey = await userKeyFor(request, env);
    const id = crypto.randomUUID();
    const created = new Date().toISOString();
    await env.DB.prepare("INSERT INTO scans (id, user_key, title, words, score, created_at, client_request_id) VALUES (?, ?, ?, ?, ?, ?, ?)").bind(id, userKey, String(title).slice(0, 200), analysis.words, analysis.score, created, String(clientRequestId).slice(0, 100)).run();
    return json({ id, words: analysis.words, score: analysis.score, created_at: created }, 201);
  }
  return null;
}

function payRoute(request, env, url) {
  if (!url.pathname.startsWith("/api/pay/")) return null;
  if (url.pathname === "/api/pay/return") return Response.redirect(`${publicOrigin(env, request)}/pricing/?payment=unavailable`, 302);
  if (url.pathname === "/api/pay/status") return json({ keysBound: false, mode: "test", project: env.SHIPSITE_PROJECT_ID, products: {}, publicSales: false });
  if (url.pathname === "/api/pay/plan") return json({ plan: "free", status: "active", publicSales: false });
  return json({ error: "sales_paused", detail: "Paid subscriptions are not on sale." }, 403);
}

async function eventRoute(request, env) {
  const body = await readJson(request, 16000);
  if (body.error) return json({ error: body.error }, body.status);
  const { name, path = "/", props = {}, sid = "" } = body.value;
  if (typeof name !== "string" || !EVENT_NAME.test(name)) return json({ error: "invalid_event" }, 400);
  if (!env.DB) return json({ error: "database_unavailable" }, 503);
  if (await rateLimit(env, request, "events", 240, 3600)) return json({ error: "rate_limited" }, 429);
  const clean = {};
  if (props && typeof props === "object" && !Array.isArray(props)) {
    for (const [key, value] of Object.entries(props).slice(0, 20)) {
      if (/^[a-z][a-z0-9_]{0,39}$/.test(key) && ["string", "number", "boolean"].includes(typeof value)) clean[key] = typeof value === "string" ? value.slice(0, 160) : value;
    }
  }
  const now = new Date().toISOString();
  await env.DB.prepare("INSERT INTO shipsite_events (id, name, path, props, sid, occurred_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)").bind(randomId("evt_"), name, String(path).slice(0, 300), JSON.stringify(clean), typeof sid === "string" && sid ? sid.slice(0, 120) : "", now, now).run();
  return json({ ok: true }, 202);
}

async function contactRoute(request, env, url) {
  const body = await readJson(request, 24000);
  if (body.error) return json({ error: body.error }, body.status);
  const { email, message, company = "", ...rest } = body.value;
  if (company) return json({ ok: true, stored: true }, 201);
  if (typeof email !== "string" || !EMAIL.test(email) || email.length > 320) return json({ error: "invalid_email" }, 400);
  if (typeof message !== "string" || message.trim().length < 10 || message.length > 10000) return json({ error: "invalid_message" }, 400);
  if (!env.DB) return json({ error: "database_unavailable" }, 503);
  if (await rateLimit(env, request, "contact", 100, 3600)) return json({ error: "rate_limited" }, 429);
  const payload = { name: typeof rest.name === "string" ? rest.name.slice(0, 160) : "", email, message };
  await env.DB.prepare("INSERT INTO shipsite_contact_messages (id, path, payload, created_at) VALUES (?, ?, ?, ?)").bind(randomId("msg_"), String(body.value.path || new URL(url).pathname).slice(0, 300), JSON.stringify(payload), new Date().toISOString()).run();
  return json({ ok: true, stored: true }, 201);
}

export async function handleApi(request, env) {
  await ensureDatabase(env);
  const url = new URL(request.url);
  try {
    if (url.pathname.startsWith("/api/auth/")) {
      if ((url.pathname === "/api/auth/signout" || url.pathname === "/api/auth/logout") && request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
      return (await authRoute(request, env, url)) || json({ error: "not_found" }, 404);
    }
    if (url.pathname === "/api/scans") return (await scansRoute(request, env, url)) || json({ error: "method_not_allowed" }, 405);
    if (url.pathname.startsWith("/api/pay/")) return payRoute(request, env, url);
    if (url.pathname === "/api/_site/events") return request.method === "POST" ? await eventRoute(request, env) : json({ error: "method_not_allowed" }, 405);
    if (url.pathname === "/api/_site/contact" || url.pathname === "/api/contact") return request.method === "POST" ? await contactRoute(request, env, url) : json({ error: "method_not_allowed" }, 405);
    return json({ error: "not_found" }, 404);
  } catch (error) {
    console.error("api_error", url.pathname, error instanceof Error ? error.message : String(error));
    return json({ error: "request_failed" }, 500);
  }
}
