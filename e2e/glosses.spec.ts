import { expect, test, type BrowserContext, type Locator, type Page } from "@playwright/test";

// Interlinear word glosses must be reachable by keyboard and touch, not only by mouse hover (issue #61).
// Runs on the home page (static assets/welcome.json) and on the story reader with the placeholder stories
// (lib/e2e-fixtures.ts), so it needs no Firestore.

const DESKTOP = { width: 1280, height: 800 };
const MOBILE = { width: 390, height: 844 };
const HERO_TITLE = "Pesa mu kemmana!";

async function asFixtureAdmin(context: BrowserContext, baseURL: string | undefined) {
  await context.addCookies([{ name: "numu-e2e-admin", value: "1", url: baseURL ?? "http://localhost:3000" }]);
}

// Presses Tab until the given element has focus. Fails if it never gets there.
async function tabTo(page: Page, target: Locator, maxPresses = 80) {
  for (let i = 0; i < maxPresses; i++) {
    await page.keyboard.press("Tab");
    if (await target.evaluate((el) => el === document.activeElement)) return;
  }
  throw new Error(`never reached ${await target.textContent()} with Tab`);
}

// The element the word's aria-describedby points to.
async function describedBy(word: Locator): Promise<Locator> {
  const id = await word.getAttribute("aria-describedby");
  expect(id, "word should have aria-describedby while its gloss is open").toBeTruthy();
  return word.page().locator(`[id="${id}"]`);
}

async function expectGlossOpen(word: Locator, gloss: string) {
  await expect(word).toHaveAttribute("aria-describedby", /.+/);
  const card = await describedBy(word);
  await expect(card).toBeVisible();
  await expect(card.getByText(gloss, { exact: true })).toBeVisible();
}

async function expectNoGlossOpen(page: Page) {
  await expect(page.getByRole("tooltip")).toHaveCount(0);
  await expect(page.locator("[aria-describedby]")).toHaveCount(0);
}

test.describe("glosses on the home page (keyboard)", () => {
  test.use({ viewport: DESKTOP });

  test("Tab reaches a glossed word and focus shows its gloss", async ({ page }) => {
    await page.goto("/");
    const word = page.getByText("Haoo", { exact: true });
    await expect(word).toBeVisible();
    await tabTo(page, word);
    await expectGlossOpen(word, "how");
  });

  test("the focused word is described by its gloss, and only that gloss is in the page", async ({ page }) => {
    await page.goto("/");
    const word = page.getByText("Haoo", { exact: true });
    await tabTo(page, word);
    await expectGlossOpen(word, "how");
    const card = await describedBy(word);
    await expect(card).toHaveRole("tooltip");
    await expect(page.getByRole("tooltip")).toHaveCount(1);
    await expect(page.locator("[aria-describedby]")).toHaveCount(1);
  });

  test("Escape closes the gloss and leaves focus on the word", async ({ page }) => {
    await page.goto("/");
    const word = page.getByText("Haoo", { exact: true });
    await tabTo(page, word);
    await expectGlossOpen(word, "how");
    await page.keyboard.press("Escape");
    await expect(page.getByText("how", { exact: true })).toBeHidden();
    await expect(word).not.toHaveAttribute("aria-describedby", /.*/);
    await expect(word).toBeFocused();
    await expectNoGlossOpen(page);
  });

  test("Tab to the next word moves the gloss with it", async ({ page }) => {
    await page.goto("/");
    const first = page.getByText("Haoo", { exact: true });
    const second = page.getByText("mu", { exact: true }).first();
    await tabTo(page, first);
    await expectGlossOpen(first, "how");
    await page.keyboard.press("Tab");
    await expect(second).toBeFocused();
    await expectGlossOpen(second, "you.PL");
    await expect(page.getByText("how", { exact: true })).toBeHidden();
    await expect(first).not.toHaveAttribute("aria-describedby", /.*/);
  });

  test("hovering still shows the gloss, and moving away hides it", async ({ page }) => {
    await page.goto("/");
    const word = page.getByText("Haoo", { exact: true });
    await word.hover();
    await expect(page.getByText("how", { exact: true })).toBeVisible();
    await page.getByRole("heading", { level: 1, name: HERO_TITLE }).hover();
    await expect(page.getByText("how", { exact: true })).toBeHidden();
  });
});

test.describe("glosses on the home page (touch)", () => {
  test.use({ viewport: MOBILE, hasTouch: true, isMobile: true });

  test("a tap shows the gloss without navigating, and a tap elsewhere hides it", async ({ page }) => {
    await page.goto("/");
    const url = page.url();
    const word = page.getByText("Haoo", { exact: true });
    await word.scrollIntoViewIfNeeded();
    await word.tap();
    await expectGlossOpen(word, "how");
    // Stays open after the tap's own events have settled.
    await page.waitForTimeout(400);
    await expect(page.getByText("how", { exact: true })).toBeVisible();
    expect(page.url()).toBe(url);

    await page.getByRole("heading", { level: 1, name: HERO_TITLE }).tap();
    await expect(page.getByText("how", { exact: true })).toBeHidden();
    expect(page.url()).toBe(url);
  });
});

test.describe("glosses in the story reader", () => {
  test.beforeEach(async ({ context, baseURL }) => {
    await asFixtureAdmin(context, baseURL);
  });

  test("keyboard: focus shows the gloss, Escape closes it and keeps focus", async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await page.goto("/stories/Fixture%20Story%20One");
    const word = page.getByText("fx-sun", { exact: true });
    await expect(word).toBeVisible();
    await tabTo(page, word, 120);
    await expectGlossOpen(word, "sun");
    await expect(page.getByRole("tooltip")).toHaveCount(1);

    await page.keyboard.press("Escape");
    await expect(page.getByRole("tooltip")).toHaveCount(0);
    await expect(word).not.toHaveAttribute("aria-describedby", /.*/);
    await expect(word).toBeFocused();
  });

  test("touch: a tap shows the gloss without navigating, a tap elsewhere hides it", async ({ browser, baseURL }) => {
    const context = await browser.newContext({ viewport: MOBILE, hasTouch: true, isMobile: true, baseURL });
    await asFixtureAdmin(context, baseURL);
    const page = await context.newPage();
    await page.goto("/stories/Fixture%20Story%20One");
    const url = page.url();
    const word = page.getByText("fx-sun", { exact: true });
    await word.scrollIntoViewIfNeeded();
    await word.tap();
    await expectGlossOpen(word, "sun");
    await page.waitForTimeout(400);
    await expect(page.getByRole("tooltip")).toHaveCount(1);
    expect(page.url()).toBe(url);

    await page.getByRole("heading", { level: 1, name: "Fixture Story One" }).tap();
    await expect(page.getByRole("tooltip")).toHaveCount(0);
    expect(page.url()).toBe(url);
    await context.close();
  });
});
