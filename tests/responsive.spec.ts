import { expect, test } from "@playwright/test";

// One pass over the screen sizes people actually use. Runs in the desktop project
// only; each case sets its own viewport and touch mode.
const SCREENS = [
  { name: "galaxy-fold", width: 280, height: 653, touch: true },
  { name: "iphone-se", width: 375, height: 667, touch: true },
  { name: "iphone-15-pro-max", width: 430, height: 932, touch: true },
  { name: "phone-landscape", width: 844, height: 390, touch: true },
  { name: "ipad-portrait", width: 820, height: 1180, touch: true },
  { name: "ipad-landscape", width: 1180, height: 820, touch: true },
  { name: "laptop", width: 1280, height: 720, touch: false },
  { name: "full-hd", width: 1920, height: 1080, touch: false },
  { name: "4k", width: 2560, height: 1440, touch: false },
];

for (const s of SCREENS) {
  test.describe(s.name, () => {
    test.use({ viewport: { width: s.width, height: s.height }, hasTouch: s.touch, isMobile: s.touch && s.width < 900 });
    test("fits the screen with nothing cut off", async ({ page }, info) => {
      test.skip(info.project.name !== "desktop", "viewport sweep runs once");
      await page.goto("/");
      await expect(page.getByRole("img", { name: /S\.A\.T Aroma/ }).first()).toBeVisible();
      await expect(page.getByRole("heading", { level: 1 })).toBeInViewport();

      for (const id of ["story", "bakes", "exit"]) {
        await page.evaluate((id) => document.getElementById(id)!.scrollIntoView(), id);
        await page.waitForTimeout(150);
        // The page clips sideways overflow, so look for elements that stick out instead.
        const sticking = await page.evaluate(() =>
          [...document.querySelectorAll<HTMLElement>("main *, .nav *, .footer *")]
            .filter((e) => {
              const r = e.getBoundingClientRect();
              return r.width > 0 && r.bottom > 0 && r.top < innerHeight && (r.right > innerWidth + 1 || r.left < -1) && !e.closest(".stage, .sweets-pin, .finale-stage");
            })
            .map((e) => `${e.tagName.toLowerCase()}.${e.className}`.slice(0, 60)),
        );
        expect(sticking, `elements past the screen edge at #${id}`).toEqual([]);
      }

      // The bake tabs are large enough to tap.
      if (s.touch) {
        const small = await page.locator(".tabs button").evaluateAll((els) =>
          els.map((e) => e.getBoundingClientRect()).filter((r) => r.height < 40 || r.width < 40).length,
        );
        expect(small).toBe(0);
      }
    });
  });
}
