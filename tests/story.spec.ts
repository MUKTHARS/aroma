import { expect, test, type Page } from "@playwright/test";

const scrollToChapter = (page: Page, i: number) =>
  page.evaluate((i) => {
    const el = document.querySelectorAll<HTMLElement>("[data-ch]")[i];
    const r = el.getBoundingClientRect();
    window.scrollTo(0, r.top + scrollY + r.height / 2 - innerHeight / 2);
  }, i);

test("the 3D bakehouse loads behind the headline", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Baked in fire");
  await expect(page.locator("html")).toHaveAttribute("data-stage", /ready|fallback/, { timeout: 30_000 });
});

test("each chapter's text comes in at its point in the scroll", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-stage", /ready|fallback/, { timeout: 30_000 });
  const titles = ["It starts as wheat", "Milled the week", "Five ingredients", "Folded by hand", "Eighteen minutes", "On the counter"];
  for (let i = 0; i < titles.length; i++) {
    await scrollToChapter(page, i + 1);
    const inner = page.locator(`[data-ch="${i + 1}"] .beat-inner`);
    await expect(inner).toContainText(titles[i]);
    await expect.poll(() => inner.evaluate((e) => Number(getComputedStyle(e).opacity)), { timeout: 8_000 }).toBeGreaterThan(0.9);
  }
  await scrollToChapter(page, 4);
  await expect(page.locator("[data-layers]")).toHaveText("27");
});

test("no console errors through the whole story", async ({ page }) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-stage", /ready|fallback/, { timeout: 30_000 });
  for (let i = 0; i <= 7; i++) {
    await scrollToChapter(page, i);
    await page.waitForTimeout(400);
  }
  expect(errors).toEqual([]);
});
