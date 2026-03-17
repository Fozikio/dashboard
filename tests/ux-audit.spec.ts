import { test } from "@playwright/test";

const BASE = "http://localhost:5175";
const SCREENSHOT_DIR = "tests/screenshots";

test.describe("Dashboard UX Audit", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(BASE);
    // Wait for data to load
    await page.waitForTimeout(3000);
  });

  test("full page — default state at 1920x1080", async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.waitForTimeout(1000);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/01-full-page-1920.png`, fullPage: true });
  });

  test("full page — 1440x900 (laptop)", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.waitForTimeout(1000);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/02-full-page-1440.png`, fullPage: true });
  });

  test("full page — 1280x720 (small laptop)", async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.waitForTimeout(1000);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/03-full-page-1280.png`, fullPage: true });
  });

  test("stats strip hover — tooltip visibility", async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    // Hover over the first stat card
    const firstCard = page.locator("[data-slot='tooltip-trigger']").first();
    if (await firstCard.isVisible()) {
      await firstCard.hover();
      await page.waitForTimeout(500);
      await page.screenshot({ path: `${SCREENSHOT_DIR}/04-stat-hover.png` });
    }
  });

  test("threads panel — expand a thread", async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    // Click the first thread
    const threadButton = page.locator("text=Ecosystem cohesion").first();
    if (await threadButton.isVisible()) {
      await threadButton.click();
      await page.waitForTimeout(500);
      await page.screenshot({ path: `${SCREENSHOT_DIR}/05-thread-expanded.png`, fullPage: true });
    }
  });

  test("concepts panel — filter by category", async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    // Scroll to concepts
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(500);
    // Click 'belief' tab if visible
    const beliefTab = page.locator("text=belief").last();
    if (await beliefTab.isVisible()) {
      await beliefTab.click();
      await page.waitForTimeout(500);
    }
    await page.screenshot({ path: `${SCREENSHOT_DIR}/06-concepts-filtered.png`, fullPage: true });
  });

  test("memories panel — change sort + expand", async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    // Scroll down to memories section
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.waitForTimeout(500);
    // Try to change sort dropdown
    const sortSelect = page.locator("select").last();
    if (await sortSelect.isVisible()) {
      await sortSelect.selectOption("retention");
      await page.waitForTimeout(1000);
    }
    await page.screenshot({ path: `${SCREENSHOT_DIR}/07-memories-sorted.png`, fullPage: true });
  });

  test("ops log — expand an entry", async ({ page }) => {
    await page.setViewportSize({ width: 1920, height: 1080 });
    // Click first ops entry
    const opsEntry = page.locator("text=Sigil architecture").first();
    if (await opsEntry.isVisible()) {
      await opsEntry.click();
      await page.waitForTimeout(500);
      await page.screenshot({ path: `${SCREENSHOT_DIR}/08-ops-expanded.png`, fullPage: true });
    }
  });
});
