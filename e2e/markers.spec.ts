import { expect, test, type Page } from "@playwright/test";

// Owner feedback on #57: no accent left-border stripes; selected and typed items are
// marked with small inline SVG icons drawn in one style and coloured via currentColor.

const MOBILE = { width: 375, height: 812 };
const routes = ["/", "/learn", "/dictionary", "/store", "/settings", "/stories", "/stories/A%20Bird%20Story"];

async function gotoSettled(page: Page, route: string) {
  await page.goto(route);
  await page.waitForLoadState("networkidle", { timeout: 5_000 }).catch(() => {});
  await expect(page.getByRole("button", { name: "Account menu" })).toBeVisible();
}

// Visible elements whose left border is thicker than their right border (an edge stripe).
async function leftStripes(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const out: string[] = [];
    for (const el of Array.from(document.querySelectorAll<HTMLElement>("body *"))) {
      const s = getComputedStyle(el);
      if (s.display === "none" || s.visibility === "hidden") continue;
      const left = s.borderLeftStyle === "none" ? 0 : parseFloat(s.borderLeftWidth) || 0;
      const right = s.borderRightStyle === "none" ? 0 : parseFloat(s.borderRightWidth) || 0;
      if (left > right) out.push(`${el.tagName.toLowerCase()}.${el.className} ${left}px`);
    }
    return out;
  });
}

async function accent(page: Page): Promise<string> {
  return page.evaluate(() => {
    const probe = document.createElement("span");
    probe.style.color = "var(--app-accent)";
    document.body.appendChild(probe);
    const c = getComputedStyle(probe).color;
    probe.remove();
    return c;
  });
}

for (const vp of [MOBILE, { width: 1280, height: 800 }]) {
  test.describe(`no left-border stripes at ${vp.width}px`, () => {
    test.use({ viewport: vp });
    for (const route of routes) {
      test(route, async ({ page }) => {
        await gotoSettled(page, route);
        expect(await leftStripes(page)).toEqual([]);
      });
    }
  });
}

test.describe("mobile menu markers", () => {
  test.use({ viewport: MOBILE });

  test("links carry distinct decorative clay icons in one style; the current page is tinted, bold and aria-current", async ({ page }) => {
    await gotoSettled(page, "/learn");
    await page.getByRole("button", { name: "Open navigation" }).click();
    const dialog = page.getByRole("dialog", { name: "Navigation" });
    await expect(dialog).toBeVisible();
    // Wait for the slide-in transition to finish before measuring.
    await expect
      .poll(() => dialog.evaluate((el) => Math.round(el.getBoundingClientRect().right)))
      .toBeLessThanOrEqual(MOBILE.width);
    await expect.poll(() => dialog.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
    expect(await leftStripes(page)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(MOBILE.width);

    const clay = await accent(page);
    const links = dialog.getByRole("link");
    await expect(links).toHaveCount(3);
    const shapes = new Set<string>();
    for (const link of await links.all()) {
      const icon = link.locator("svg");
      await expect(icon).toHaveCount(1);
      await expect(icon).toHaveAttribute("aria-hidden", "true");
      const info = await icon.evaluate((svg) => {
        const r = svg.getBoundingClientRect();
        const s = getComputedStyle(svg);
        return {
          w: Math.round(r.width),
          h: Math.round(r.height),
          stroke: s.stroke,
          strokeWidth: s.strokeWidth,
          fill: s.fill,
          color: s.color,
          shape: svg.innerHTML,
          right: r.right,
        };
      });
      expect(info.w).toBe(18);
      expect(info.h).toBe(18);
      expect(info.strokeWidth).toBe("2px");
      expect(info.fill).toBe("none");
      expect(info.stroke).toBe(clay);
      expect(info.color).toBe(clay);
      expect(info.right).toBeLessThanOrEqual(MOBILE.width);
      shapes.add(info.shape);

      const radii = await link.evaluate((el) => {
        const s = getComputedStyle(el);
        return [s.borderTopLeftRadius, s.borderTopRightRadius, s.borderBottomRightRadius, s.borderBottomLeftRadius];
      });
      expect(new Set(radii).size).toBe(1);
    }
    expect(shapes.size).toBe(3);

    const current = dialog.getByRole("link", { name: "Learn" });
    await expect(current).toHaveAttribute("aria-current", "page");
    const style = await current.evaluate((el) => {
      const s = getComputedStyle(el);
      return { weight: Number(s.fontWeight), bg: s.backgroundColor, color: s.color };
    });
    expect(style.weight).toBeGreaterThanOrEqual(600);
    expect(style.bg).not.toBe("rgba(0, 0, 0, 0)");
    expect(style.color).toBe(clay);
    const other = dialog.getByRole("link", { name: "Home" });
    await expect(other).not.toHaveAttribute("aria-current", /.+/);
  });

  test("menu links show a visible keyboard focus ring", async ({ page }) => {
    await gotoSettled(page, "/");
    await page.getByRole("button", { name: "Open navigation" }).click();
    const dialog = page.getByRole("dialog", { name: "Navigation" });
    await expect(dialog).toBeVisible();
    const home = dialog.getByRole("link", { name: "Home" });
    // Tab until a menu link has keyboard focus.
    for (let i = 0; i < 5 && !(await home.evaluate((el) => el === document.activeElement)); i++) {
      await page.keyboard.press("Tab");
    }
    await expect(home).toBeFocused();
    const outline = await home.evaluate((el) => {
      const s = getComputedStyle(el);
      return { style: s.outlineStyle, width: parseFloat(s.outlineWidth) };
    });
    expect(outline.style).not.toBe("none");
    expect(outline.width).toBeGreaterThan(0);
  });
});
