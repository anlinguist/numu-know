import { expect, test, type Locator, type Page } from "@playwright/test";

// One shared loader (components/Layout/Loading.tsx): clay, its spinner-and-caption group centred in the loading region,
// announced as a status, and still when the user prefers reduced motion.

async function clay(page: Page): Promise<string> {
  return page.evaluate(() => {
    const probe = document.createElement("span");
    probe.style.color = "var(--app-accent)";
    document.body.appendChild(probe);
    const c = getComputedStyle(probe).color;
    probe.remove();
    return c;
  });
}

async function centreOffset(inner: Locator, outer: Locator) {
  const a = (await inner.boundingBox())!;
  const b = (await outer.boundingBox())!;
  return {
    dx: Math.abs(a.x + a.width / 2 - (b.x + b.width / 2)),
    dy: Math.abs(a.y + a.height / 2 - (b.y + b.height / 2)),
  };
}

async function expectSharedLoader(page: Page, status: Locator) {
  await expect(status).toBeVisible();
  await expect(status).toHaveAttribute("role", "status");
  const spinner = status.locator("[data-loading-spinner]");
  await expect(spinner).toBeVisible();
  expect(await spinner.evaluate((el) => getComputedStyle(el).borderTopColor)).toBe(await clay(page));
  await expect(page.locator(".mantine-Loader-root")).toHaveCount(0);
}

// Keep third-party data requests pending so the loading states stay on screen.
async function hangRequests(page: Page, pattern: string | RegExp) {
  await page.route(pattern, () => new Promise(() => {}));
}

test("Learn blog loader is the shared clay status, centred in its section", async ({ page }) => {
  await hangRequests(page, /public-api\.wordpress\.com/);
  await page.goto("/learn");
  const status = page.getByRole("status", { name: "Loading blog posts" });
  await expectSharedLoader(page, status);
  const section = page.getByRole("region", { name: "Blog posts" });
  const { dx } = await centreOffset(status.locator("[data-loading-content]"), section);
  expect(dx).toBeLessThanOrEqual(1);
});

test("Stories list and reader loaders are centred in their panes", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await hangRequests(page, /firestore\.googleapis\.com/);
  await page.goto("/stories/Fixture%20Story%20One");

  const listStatus = page.getByRole("status", { name: "Loading stories" });
  await expectSharedLoader(page, listStatus);
  const list = page.getByRole("region", { name: "Stories" });
  const listOff = await centreOffset(listStatus.locator("[data-loading-content]"), listStatus);
  expect(listOff.dx).toBeLessThanOrEqual(1);
  expect(listOff.dy).toBeLessThanOrEqual(1);
  const listBox = (await list.boundingBox())!;
  const listStatusBox = (await listStatus.boundingBox())!;
  expect(Math.abs(listStatusBox.x + listStatusBox.width / 2 - (listBox.x + listBox.width / 2))).toBeLessThanOrEqual(1);

  const readerStatus = page.getByRole("status", { name: "Loading story" });
  await expectSharedLoader(page, readerStatus);
  const reader = page.locator("[data-stories-reader]");
  const off = await centreOffset(readerStatus.locator("[data-loading-content]"), reader);
  expect(off.dx).toBeLessThanOrEqual(1);
  expect(off.dy).toBeLessThanOrEqual(1);
});

test("the spinner animates normally and stops for reduced motion", async ({ page }) => {
  await hangRequests(page, /public-api\.wordpress\.com/);
  await page.goto("/learn");
  const spinner = page.getByRole("status", { name: "Loading blog posts" }).locator("[data-loading-spinner]");
  await expect(spinner).toBeVisible();
  expect(await spinner.evaluate((el) => el.getAnimations().length)).toBeGreaterThan(0);

  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect.poll(() => spinner.evaluate((el) => el.getAnimations().length)).toBe(0);
});
