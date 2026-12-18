import { expect, test, type Page } from "@playwright/test";

const scrollInto = (page: Page, id: string, f: number) =>
  page.evaluate(([id, f]) => {
    const el = document.getElementById(id as string)!;
    const top = el.getBoundingClientRect().top + scrollY;
    window.scrollTo(0, top + (el.offsetHeight - innerHeight) * (f as number));
  }, [id, f] as const);

test("the sweet counter moves sideways as the page scrolls", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "From the sweet counter." })).toBeAttached();
  for (const name of ["Jalebi", "Gulab jamun", "Boondi laddu", "Rasmalai", "Madras mixture", "Kara boondi"])
    await expect(page.getByRole("heading", { name, exact: true })).toBeAttached();
  await scrollInto(page, "sweets", 0);
  const x0 = await page.locator(".sweets-track").evaluate((e) => e.getBoundingClientRect().left);
  await scrollInto(page, "sweets", 0.8);
  await expect.poll(() => page.locator(".sweets-track").evaluate((e) => e.getBoundingClientRect().left)).toBeLessThan(x0 - 200);
});

test("the cake room changes captions as the chocolate pours", async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto("/");
  const cakes = page.locator("#cakes");
  await scrollInto(page, "cakes", 0.02);
  await expect(cakes).toHaveAttribute("data-step", "0");
  await scrollInto(page, "cakes", 0.22);
  await expect(cakes).toHaveAttribute("data-step", "1");
  await scrollInto(page, "cakes", 0.95);
  await expect(cakes).toHaveAttribute("data-step", "5");
  await expect(page.locator('[data-cap="5"]')).toContainText("Carrot cake");
});

test("walking out of the shop ends on the logo", async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto("/");
  await scrollInto(page, "exit", 1);
  await expect(page.locator("#exit")).toHaveAttribute("data-end", "1");
  await expect.poll(() => page.locator(".exit-end").evaluate((e) => Number(getComputedStyle(e).opacity))).toBeGreaterThan(0.9);
  await expect(page.locator(".exit-end").getByRole("img", { name: /S\.A\.T Aroma/ })).toBeVisible();
  await expect(page.locator(".exit-end")).toContainText("Arasamaram, Mettupalayam");
  await expect(page.locator(".exit-end").getByRole("link")).toHaveCount(0);
});
