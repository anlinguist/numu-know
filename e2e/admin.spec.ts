import { expect, test, type BrowserContext, type Locator, type Page } from "@playwright/test";

// Admin-only screens, using the placeholder stories from seed/fixtures.mjs. The server runs with
// NUMU_E2E_FIXTURES=1 (playwright.config.ts) and the cookie below opts a request in; see lib/e2e-fixtures.ts.

const MOBILE = { width: 375, height: 812 };
const DESKTOP = { width: 1280, height: 800 };

async function asAdmin(context: BrowserContext, baseURL: string | undefined) {
  await context.addCookies([{ name: "numu-e2e-admin", value: "1", url: baseURL ?? "http://localhost:3000" }]);
}

// WCAG contrast between an element's text colour and the first opaque background behind it.
async function contrast(el: Locator): Promise<number> {
  return el.evaluate((node) => {
    const parse = (c: string) => (c.match(/[\d.]+/g) ?? []).map(Number);
    const lum = ([r, g, b]: number[]) => {
      const f = (v: number) => {
        v /= 255;
        return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
      };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
    };
    let bg: number[] = [255, 255, 255];
    for (let n: Element | null = node; n; n = n.parentElement) {
      const c = parse(getComputedStyle(n).backgroundColor);
      if (c.length >= 3 && (c.length === 3 || c[3] > 0.9)) {
        bg = c;
        break;
      }
    }
    const fg = parse(getComputedStyle(node).color);
    const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x);
    return (a + 0.05) / (b + 0.05);
  });
}

async function size(el: Locator) {
  const box = (await el.boundingBox())!;
  return { w: Math.round(box.width), h: Math.round(box.height) };
}

async function openEditWord(page: Page) {
  await page.goto("/stories/Fixture%20Story%20One");
  const word = page.getByText("fx-sun", { exact: true });
  await word.hover();
  const edit = page.getByRole("button", { name: "Edit word" });
  await expect(edit).toBeVisible();
  await edit.click();
  const dialog = page.getByRole("dialog", { name: "Edit Word" });
  await expect(dialog).toBeVisible();
  await expect.poll(() => dialog.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
  return dialog;
}

test.describe("admin: stories first load", () => {
  test("opening /stories shows the create-a-new-story view, not a not-found message", async ({ page, context, baseURL }) => {
    await asAdmin(context, baseURL);
    await page.setViewportSize(DESKTOP);
    await page.goto("/stories");
    const list = page.getByRole("region", { name: "Stories" });
    await expect(list.getByRole("button", { name: "Create a new story" })).toHaveAttribute("aria-current", "page");
    const reader = page.locator("[data-stories-reader]");
    await expect(reader.getByRole("heading", { name: "Create New Story" })).toBeVisible();
    await expect(reader.getByLabel("Story Title")).toBeVisible();
    await expect(page.getByText("We couldn't find that story.")).toHaveCount(0);
    await expect(page.getByText("Uh-oh!")).toHaveCount(0);
  });
});

for (const vp of [DESKTOP, MOBILE]) {
  test.describe(`admin: Edit Word dialog at ${vp.width}px`, () => {
    test.use({ viewport: vp });

    test.beforeEach(async ({ context, baseURL }) => {
      await asAdmin(context, baseURL);
    });

    test("labels and the read-only word are legible", async ({ page }) => {
      const dialog = await openEditWord(page);
      const labels = dialog.locator("label");
      expect(await labels.count()).toBeGreaterThanOrEqual(3);
      for (const label of await labels.all()) {
        expect(await contrast(label), await label.innerText()).toBeGreaterThanOrEqual(4.5);
      }
      const word = dialog.getByRole("textbox", { name: /^Word/ });
      await expect(word).toHaveValue("fx-sun");
      await expect(word).toHaveAttribute("readonly", "");
      await expect(word).toBeEnabled();
      await expect(word).not.toBeEditable();
      expect(await word.evaluate((el) => getComputedStyle(el).opacity)).toBe("1");
      expect(await contrast(word)).toBeGreaterThanOrEqual(4.5);
      await expect(dialog.getByText("Read-only", { exact: true })).toBeVisible();
      await expect(dialog.getByRole("textbox", { name: "Morphology" })).toBeVisible();
      await expect(dialog.getByRole("textbox", { name: "Gloss" })).toHaveValue("sun");
    });

    test("the add-attribute row uses app inputs and 44px named buttons", async ({ page }) => {
      const dialog = await openEditWord(page);
      for (const name of ["Delete morphology", "Delete gloss"]) {
        const del = dialog.getByRole("button", { name });
        const s = await size(del);
        expect(s.w).toBeGreaterThanOrEqual(44);
        expect(s.h).toBeGreaterThanOrEqual(44);
      }

      await dialog.getByRole("button", { name: "Add attribute" }).click();
      const nameInput = dialog.getByRole("textbox", { name: "Attribute name" });
      await expect(nameInput).toBeVisible();
      const confirm = dialog.getByRole("button", { name: "Confirm attribute name" });
      const remove = dialog.getByRole("button", { name: "Remove new attribute" });
      for (const b of [confirm, remove]) {
        const s = await size(b);
        expect(s.w).toBeGreaterThanOrEqual(44);
        expect(s.h).toBeGreaterThanOrEqual(44);
      }
      // No bare native controls: every field uses the app's (Mantine) input style.
      await expect(dialog.locator("input:not([type=hidden]):not(.mantine-Input-input), textarea:not(.mantine-Input-input)")).toHaveCount(0);
      await expect(dialog.getByText("✓")).toHaveCount(0);

      await nameInput.fill("source");
      await confirm.click();
      const value = dialog.getByRole("textbox", { name: "Source" });
      await expect(value).toBeVisible();
      await value.fill("placeholder source");
      await expect(dialog.getByRole("button", { name: "Delete source" })).toBeVisible();

      // Deleting an existing attribute removes its row.
      await dialog.getByRole("button", { name: "Delete morphology" }).click();
      await expect(dialog.getByRole("textbox", { name: "Morphology" })).toHaveCount(0);
    });

    test("rows are evenly spaced and the dialog fits the screen", async ({ page }) => {
      const dialog = await openEditWord(page);
      await dialog.getByRole("button", { name: "Add attribute" }).click();
      const rows = dialog.locator("[data-edit-word-row]");
      expect(await rows.count()).toBeGreaterThanOrEqual(4);
      const boxes = await rows.evaluateAll((els) => els.map((e) => e.getBoundingClientRect()).map((r) => ({ top: r.top, bottom: r.bottom })));
      const gaps = boxes.slice(1).map((b, i) => Math.round(b.top - boxes[i].bottom));
      expect(new Set(gaps).size, `gaps ${gaps.join(",")}`).toBe(1);

      const box = (await dialog.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(vp.width);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(vp.width);
      expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
      // No clipped button labels.
      const clipped = await dialog.locator(".mantine-Button-label").evaluateAll((els) =>
        els.filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent),
      );
      expect(clipped).toEqual([]);
    });
  });
}
