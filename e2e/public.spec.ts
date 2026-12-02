import { expect, test } from "@playwright/test";

// Public-page smoke tests against the production build. No Supabase project is
// configured in this run (see playwright.config.ts), so protected pages show
// the setup notice instead of the login form.

test("homepage is Arabic RTL by default and has no horizontal scroll", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("اعرف أرقامك");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
});

test("language switch turns the page English and LTR", async ({ page }, info) => {
  await page.goto("/");
  if (info.project.name === "mobile") {
    await page.getByRole("button", { name: "القائمة" }).click();
  }
  await page.getByRole("button", { name: "Switch language" }).first().click();
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Know your numbers");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(overflow).toBe(false);
});

test("the six templates are listed on the landing page", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "عربة قهوة" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "مخبز منزلي" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "دروس خصوصية" })).toBeVisible();
});

test("the landing preview shows the live chart, the score gauge and clickable template cards", async ({ page }) => {
  await page.goto("/");
  // Revenue-vs-costs chart and the radial score gauge both render.
  await expect(page.locator('svg[role="img"][aria-label*="الإيرادات المتراكمة"]')).toBeVisible();
  await expect(page.locator('svg[role="img"][aria-label^="درجة الجدوى"]')).toBeVisible();
  // Template cards are links that start the trial, and carry no English name in Arabic.
  await expect(page.getByRole("link", { name: "جرّب هذا القالب" }).first()).toBeVisible();
  await expect(page.getByText("Coffee cart")).toHaveCount(0);
});

test("the help page explains the five formulas", async ({ page }) => {
  await page.goto("/help");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("كيف تحسب جَدوى خطتك");
  await expect(page.getByText("هامش المساهمة").first()).toBeVisible();
});

test("login redirects to the setup notice when no backend is configured", async ({ page }) => {
  await page.goto("/login");
  await expect(page).toHaveURL(/\/setup$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("الإعداد غير مكتمل");
});

test("health endpoint reports status without exposing anything", async ({ request }) => {
  const res = await request.get("/api/health");
  expect(res.status()).toBe(200);
  expect(await res.json()).toEqual({ status: "ok", supabase: false });
});

test("PWA assets are served", async ({ request }) => {
  for (const path of ["/manifest.webmanifest", "/icons/icon.svg", "/icons/icon-192.png", "/offline.html", "/sw.js"]) {
    expect((await request.get(path)).status(), path).toBe(200);
  }
});

test("landing ships its photos, starts in night mode and remembers the theme choice", async ({ page }) => {
  await page.goto("/");
  // Hero backdrop is a real photo, not a flat color.
  await expect(page.locator('img[src*="hero"]').first()).toBeVisible();
  // Template cards carry their photos.
  await expect(page.getByRole("img", { name: "عربة قهوة" })).toBeVisible();
  await expect(page.getByRole("img", { name: "دروس خصوصية" })).toBeVisible();
  // Night mode is the default on first visit.
  await expect(page.locator("html")).toHaveClass(/(^| )dark( |$)/);
  // The toggle switches to light...
  await page.getByRole("button", { name: "تبديل الوضع الليلي" }).click();
  await expect(page.locator("html")).not.toHaveClass(/(^| )dark( |$)/);
  // ...and the choice survives a reload.
  await page.reload();
  await expect(page.locator("html")).not.toHaveClass(/(^| )dark( |$)/);
});

test("anonymous visitors never reach the app pages or the register form twice", async ({ page }) => {
  // Register shows the setup notice when no backend is configured (like login).
  await page.goto("/register");
  await expect(page).toHaveURL(/\/setup$/);
  // Protected pages bounce anonymous visitors to the setup notice as well.
  for (const path of ["/dashboard", "/projects", "/settings"]) {
    await page.goto(path);
    await expect(page, path).toHaveURL(/\/setup$/);
  }
});

