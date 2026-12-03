/**
 * Strict verification of the signed-in experience against a local fake
 * Supabase (no real backend, no secrets). It builds the app with the stub
 * URL, serves a minimal Supabase REST stub, then drives a real browser:
 *
 *   1. anonymous /login shows the form (configured backend)
 *   2. anonymous /dashboard bounces to /login
 *   3. signing in lands on /dashboard
 *   4. the session survives a reload
 *   5. /login and /register NEVER show again once signed in (they redirect)
 *   6. every landing call-to-action points at the app, never at /register
 *   7. /projects and /settings render while signed in
 *   8. signing out returns to the anonymous landing
 *
 * Run from the repo root:  node scripts/verify-auth.mjs
 */
import http from "node:http";
import { spawn, spawnSync } from "node:child_process";
import { chromium } from "@playwright/test";

const STUB_PORT = 54321;
const APP_PORT = 3200;
const APP_URL = `http://127.0.0.1:${APP_PORT}`;
const STUB_URL = `http://127.0.0.1:${STUB_PORT}`;
const EMAIL = "demo@jadwa.test";
const PASSWORD = "stub-password-123";

const user = () => ({
  id: "00000000-0000-0000-0000-000000000001",
  aud: "authenticated",
  role: "authenticated",
  email: EMAIL,
  email_confirmed_at: new Date().toISOString(),
  created_at: new Date().toISOString(),
  app_metadata: { provider: "email", providers: ["email"] },
  user_metadata: {},
});
const session = () => ({
  access_token: "stub-access-token",
  token_type: "bearer",
  expires_in: 3600,
  expires_at: Math.floor(Date.now() / 1000) + 3600,
  refresh_token: "stub-refresh-token",
  user: user(),
});

/** Minimal Supabase REST stub: auth endpoints + empty PostgREST tables. */
function startStub() {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, STUB_URL);
    const send = (status, body, headers = {}) => {
      res.writeHead(status, { "content-type": "application/json", ...headers });
      res.end(body ? JSON.stringify(body) : "");
    };
    const bearer = (req.headers.authorization || "").replace("Bearer ", "");

    if (url.pathname === "/auth/v1/token") return send(200, session());
    if (req.method === "POST" && url.pathname === "/auth/v1/logout") return res.writeHead(204).end();
    if (req.method === "GET" && url.pathname === "/auth/v1/user") {
      if (bearer === "stub-access-token") return send(200, user());
      return send(401, { message: "no session" });
    }
    if (url.pathname.startsWith("/rest/v1/")) {
      return send(200, [], { "content-range": "*/0" });
    }
    return send(404, { message: `stub: ${req.method} ${req.url}` });
  });
  return new Promise((resolve) => server.listen(STUB_PORT, "127.0.0.1", () => resolve(server)));
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForReady(url, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      /* not up yet */
    }
    await sleep(500);
  }
  throw new Error(`server not ready: ${url}`);
}

const results = [];
function ok(name, cond, extra = "") {
  if (!cond) throw new Error(`FAILED: ${name} ${extra}`);
  results.push(name);
  console.log(`  ✓ ${name}`);
}

async function main() {
  console.log("1/4 building with the stub Supabase env…");
  const env = {
    ...process.env,
    NEXT_PUBLIC_SUPABASE_URL: STUB_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "stub-anon-key",
  };
  const build = spawnSync("npm", ["run", "build"], { env, stdio: "inherit" });
  if (build.status !== 0) throw new Error("build failed");

  console.log("2/4 starting the Supabase stub + the app…");
  const stub = await startStub();
  const app = spawn("npm", ["run", "start", "--", "-p", String(APP_PORT)], { env, detached: true, stdio: "ignore" });
  try {
    await waitForReady(`${APP_URL}/api/health`, 90_000);
    console.log(`   app ready at ${APP_URL}`);

    console.log("3/4 driving the browser…");
    const browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const url = () => new URL(page.url()).pathname;

    // 1. Anonymous /login shows the real form (backend is configured).
    await page.goto(`${APP_URL}/login`);
    ok("anonymous /login shows the login form", page.locator("#email").isVisible());

    // 2. Anonymous /dashboard bounces to /login.
    await page.goto(`${APP_URL}/dashboard`);
    ok("anonymous /dashboard redirects to /login", url() === "/login", `got ${url()}`);

    // 3. Signing in lands on /dashboard.
    await page.goto(`${APP_URL}/login`);
    await page.fill("#email", EMAIL);
    await page.fill("#password", PASSWORD);
    // The auth form is the one holding the email field (the header language
    // switch is a form too, so "form button" alone would click the wrong one).
    await page.locator("form:has(#email) button").first().click();
    await page.waitForURL("**/dashboard", { timeout: 30_000 });
    ok("sign-in lands on /dashboard", true);

    // 4. The session survives a reload.
    await page.reload();
    await page.waitForURL("**/dashboard", { timeout: 30_000 });
    ok("session survives a reload", url() === "/dashboard", `got ${url()}`);

    // 5. Login/register screens never appear again for a signed-in visitor.
    for (const path of ["/login", "/register"]) {
      await page.goto(`${APP_URL}${path}`);
      ok(`signed-in ${path} redirects to /dashboard`, url() === "/dashboard", `got ${url()}`);
    }

    // 6. Landing CTAs point into the app, never at the register screen.
    await page.goto(`${APP_URL}/`);
    ok("hero CTA points to /projects", (await page.locator("a.btn-hero").first().getAttribute("href")) === "/projects");
    ok("template cards point to /projects", (await page.locator('a:has-text("جرّب هذا القالب")').first().getAttribute("href")) === "/projects");
    ok("final CTA offers the dashboard", await page.locator('a.btn-accent:has-text("لوحة التحكم")').first().isVisible());
    ok("header shows no register button", (await page.locator('header a:has-text("إنشاء حساب")').count()) === 0);
    ok("header shows no login button", (await page.locator('header a:has-text("تسجيل الدخول")').count()) === 0);
    ok("header offers signing out", await page.locator('header button:has-text("تسجيل الخروج")').first().isVisible());

    // 7. Protected pages render while signed in.
    for (const path of ["/projects", "/settings"]) {
      await page.goto(`${APP_URL}${path}`);
      ok(`signed-in ${path} renders`, url() === path, `got ${url()}`);
    }

    // 8. Signing out returns to the anonymous landing.
    await page.locator('header button:has-text("تسجيل الخروج")').first().click();
    await page.waitForURL(`${APP_URL}/`, { timeout: 30_000 });
    await page.goto(`${APP_URL}/`);
    ok("after sign-out the hero CTA points to /register again", (await page.locator("a.btn-hero").first().getAttribute("href")) === "/register");

    await browser.close();
    console.log(`4/4 all ${results.length} signed-in checks passed ✓`);
  } finally {
    try {
      process.kill(-app.pid, "SIGTERM");
    } catch {
      /* already gone */
    }
    stub.close();
  }
}

main().catch((err) => {
  console.error(String(err));
  console.error(`\n${results.length} checks passed before the failure.`);
  process.exit(1);
});
