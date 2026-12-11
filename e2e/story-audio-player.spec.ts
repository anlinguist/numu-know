import { expect, test, type Page } from "@playwright/test";
import { toneWav } from "../seed/fixtures.mjs";

// Story audio player (issue #73): every button must show an icon bundled with the app. The player library's
// default icons are fetched at runtime from the Iconify API, which the CSP blocks, so the buttons were blank.
// Uses the placeholder stories (lib/e2e-fixtures.ts); the story's Storage URL is answered with a generated tone.

const STORY = "/stories/" + encodeURIComponent("Fixture Story Four: With Audio");
const ICONIFY_HOSTS = ["api.iconify.design", "api.simplesvg.com", "api.unisvg.com"];
const VIEWPORTS = [
  { name: "desktop", width: 1280, height: 800 },
  { name: "mobile", width: 390, height: 844 },
];

type Recorder = { requests: string[]; cspViolations: () => Promise<string[]> };

async function openStoryWithPlayer(page: Page, baseURL: string | undefined): Promise<Recorder> {
  await page.context().addCookies([{ name: "numu-e2e-admin", value: "1", url: baseURL ?? "http://localhost:3000" }]);
  await page.route("https://firebasestorage.googleapis.com/**", (route) =>
    route.fulfill({ status: 200, contentType: "audio/wav", body: toneWav({ hz: 440, seconds: 2 }) }),
  );
  await page.addInitScript(() => {
    const w = window as unknown as { __csp: string[] };
    w.__csp = [];
    document.addEventListener("securitypolicyviolation", (e) => {
      w.__csp.push(`${e.violatedDirective} ${e.blockedURI}`);
    });
  });
  const requests: string[] = [];
  page.on("request", (req) => requests.push(req.url()));

  await page.goto(STORY);
  const player = page.getByRole("group", { name: "Audio player" });
  await expect(player).toBeVisible();
  // Give any runtime icon fetch a chance to happen.
  await page.waitForLoadState("networkidle", { timeout: 5_000 }).catch(() => {});
  return {
    requests,
    cspViolations: () => page.evaluate(() => (window as unknown as { __csp: string[] }).__csp),
  };
}

async function expectVisibleIcon(page: Page, buttonName: RegExp, minSize = 1) {
  const player = page.getByRole("group", { name: "Audio player" });
  const button = player.getByRole("button", { name: buttonName });
  await expect(button).toBeVisible();
  const svg = button.locator("svg").first();
  await expect(svg).toBeVisible();
  const box = await svg.boundingBox();
  expect(box, `icon box for ${buttonName}`).not.toBeNull();
  expect(box!.width).toBeGreaterThanOrEqual(minSize);
  expect(box!.height).toBeGreaterThanOrEqual(minSize);
}

for (const vp of VIEWPORTS) {
  test.describe(`story audio player (${vp.name})`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test("play/pause button shows an icon at least 24x24", async ({ page, baseURL }) => {
      await openStoryWithPlayer(page, baseURL);
      await expectVisibleIcon(page, /^(Play|Pause)$/, 24);
    });

    test("rewind, forward, loop and volume buttons show icons", async ({ page, baseURL }) => {
      await openStoryWithPlayer(page, baseURL);
      await expectVisibleIcon(page, /^Rewind$/);
      await expectVisibleIcon(page, /^Forward$/);
      await expectVisibleIcon(page, /^(Enable|Disable) loop$/);
      await expectVisibleIcon(page, /^(Mute|Unmute)$/);
    });

    test("no request goes to the Iconify API hosts", async ({ page, baseURL }) => {
      const rec = await openStoryWithPlayer(page, baseURL);
      const isIconify = (url: string) => ICONIFY_HOSTS.some((h) => url.includes(h));
      // A CSP-blocked fetch may never reach the network layer, so check violations as well as requests.
      expect(rec.requests.filter(isIconify)).toEqual([]);
      expect((await rec.cspViolations()).filter(isIconify)).toEqual([]);
    });

    test("play/pause toggles its name and keeps a visible icon", async ({ page, baseURL }) => {
      await openStoryWithPlayer(page, baseURL);
      const player = page.getByRole("group", { name: "Audio player" });
      const button = player.getByRole("button", { name: /^(Play|Pause)$/ });
      const before = await button.getAttribute("aria-label");
      const after = before === "Play" ? "Pause" : "Play";
      await button.click();
      const toggled = player.getByRole("button", { name: after, exact: true });
      await expect(toggled).toBeVisible();
      await expect(toggled.locator("svg").first()).toBeVisible();
      await toggled.click();
      const back = player.getByRole("button", { name: before!, exact: true });
      await expect(back).toBeVisible();
      await expect(back.locator("svg").first()).toBeVisible();
    });

    test("story page with the player reports no CSP violation", async ({ page, baseURL }) => {
      const rec = await openStoryWithPlayer(page, baseURL);
      // Every page already reports one inline-script violation: Mantine's color-scheme bootstrap script is
      // rendered without the CSP nonce (pre-existing, not the player's). Any other violation fails the test.
      const violations = (await rec.cspViolations()).filter((v) => v !== "script-src-elem inline");
      expect(violations).toEqual([]);
    });
  });
}
