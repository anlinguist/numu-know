import { expect, test, type Page } from "@playwright/test";

// Blog posts under /learn/[slug] (e.g. the Pronunciation Guide) are fetched client-side from the
// WordPress.com API. These tests stub that API with a guide-shaped table so they need no network.

const MOBILE = { width: 390, height: 844 };
const DESKTOP = { width: 1280, height: 800 };

const rows: [string, string, string, string, string][] = [
  ["A a", "/a/", "father", "Atsa (red)", "Similar to the English vowel in father, held a little longer when doubled."],
  ["Y y", "/j/", "yes", "Yepu (valley)", "Pronounced like the English y; it never acts as a vowel in Numu spelling."],
  ["Ts ts", "/ts/", "cats", "Tsoapi (ghost)", "Written as two letters but pronounced as a single sound at the start of a syllable."],
  ["Kw kw", "/kʷ/", "queen", "Kwasi (tail)", "Rounded k, made with the lips rounded as for w while the k is released."],
];

const content = `<p>This guide shows how each letter is pronounced.</p>
<figure class="wp-block-table"><table><thead><tr><th>Letter</th><th>IPA</th><th>English Example</th><th>Numu Example</th><th>Note</th></tr></thead>
<tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></figure>
<p>Practice each sound slowly.</p>`;

async function openGuide(page: Page) {
  await page.route(/public-api\.wordpress\.com/, (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      headers: { "access-control-allow-origin": "*" },
      body: JSON.stringify([{ id: 1, slug: "pronunciation-guide", title: { rendered: "Pronunciation Guide" }, content: { rendered: content } }]),
    }),
  );
  await page.goto("/learn/pronunciation-guide");
  await expect(page.getByRole("heading", { level: 1, name: "Pronunciation Guide" })).toBeVisible();
  await expect(page.locator("article table")).toBeVisible();
}

test.describe("blog tables on a phone", () => {
  test.use({ viewport: MOBILE });

  test("the table keeps its natural width and scrolls sideways in its container", async ({ page }) => {
    await openGuide(page);
    const m = await page.locator("article table").evaluate((table) => {
      const box = table.parentElement!;
      return { overflowX: getComputedStyle(box).overflowX, scrollWidth: box.scrollWidth, clientWidth: box.clientWidth };
    });
    expect(m.overflowX).toBe("auto");
    expect(m.scrollWidth).toBeGreaterThan(m.clientWidth);
  });

  test("no table cell breaks a word mid-word", async ({ page }) => {
    await openGuide(page);
    const broken = await page.locator("article table").evaluate((table) => {
      const out: string[] = [];
      for (const cell of Array.from(table.querySelectorAll("th, td"))) {
        const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
        for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
          const text = node.data;
          for (const match of text.matchAll(/\S+/g)) {
            const range = document.createRange();
            range.setStart(node, match.index!);
            range.setEnd(node, match.index! + match[0].length);
            const lines = new Set(Array.from(range.getClientRects()).filter((r) => r.width > 0).map((r) => Math.round(r.top)));
            if (lines.size > 1) out.push(`"${match[0]}" spans ${lines.size} lines`);
          }
        }
      }
      return out;
    });
    expect(broken).toEqual([]);
  });

  test("the page itself does not scroll sideways", async ({ page }) => {
    await openGuide(page);
    const m = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, innerWidth: window.innerWidth }));
    expect(m.scrollWidth).toBeLessThanOrEqual(m.innerWidth);
  });

  test("the table's scroll region is labelled and keyboard scrollable", async ({ page }) => {
    await openGuide(page);
    const region = page.locator("article").getByRole("region", { name: /table/i });
    await expect(region).toHaveCount(1);
    await expect(region.locator("table")).toHaveCount(1);
    await expect(region).toHaveAttribute("tabindex", "0");
    await region.focus();
    await expect(region).toBeFocused();
    const before = await region.evaluate((el) => el.scrollLeft);
    await page.keyboard.press("ArrowRight");
    await expect.poll(() => region.evaluate((el) => el.scrollLeft)).toBeGreaterThan(before);
  });
});

test.describe("blog tables on desktop", () => {
  test.use({ viewport: DESKTOP });

  test("the table still fills the card and nothing scrolls sideways", async ({ page }) => {
    await openGuide(page);
    const m = await page.locator("article table").evaluate((table) => {
      const box = table.parentElement!;
      return {
        tableWidth: table.getBoundingClientRect().width,
        boxWidth: box.clientWidth,
        boxScroll: box.scrollWidth,
        pageScroll: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      };
    });
    expect(Math.abs(m.tableWidth - m.boxWidth)).toBeLessThanOrEqual(1);
    expect(m.boxScroll).toBeLessThanOrEqual(m.boxWidth);
    expect(m.pageScroll).toBeLessThanOrEqual(m.innerWidth);
  });
});
