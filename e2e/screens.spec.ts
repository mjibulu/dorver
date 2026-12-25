import AxeBuilder from "@axe-core/playwright";
import { expect, openChat, test } from "./fixtures";

const pages = [
  "", "shop", "shop/products/ceramic-candle", "shop/basket", "shop/orders", "shop/account", "side-by-side",
  "workspace/inbox", "workspace/inbox/h3v9tn5cz", "workspace/inbox/view/missed", "workspace/live-view", "workspace/contacts", "workspace/contacts/nora",
  "workspace/insights", "workspace/saved-replies", "workspace/departments", "workspace/team", "workspace/widget-setup", "workspace/ai-assistant", "no/such/page",
];

for (const path of pages) for (const theme of ["light", "dark"] as const) {
  test(`/${path} fits every width and passes axe, ${theme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: theme, reducedMotion: "reduce" });
    for (const width of [1440, 1024, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      await page.goto(path);
      await expect(page.locator("main").first()).toBeVisible();
      if (path === "shop") await openChat(page);
      const wide = await page.evaluate(() => [document.documentElement, ...document.querySelectorAll(".demo-body, .landing, .content > main, .chat-list ul")].filter((element) => element.scrollWidth > element.clientWidth + 1).map((element) => element.className || element.tagName));
      expect(wide, `${width}`).toEqual([]);
      const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
      // Map pins of nearby cities may overlap: the visitor list beside the map has the same action at full size.
      for (const violation of violations) if (violation.id === "target-size") violation.nodes = violation.nodes.filter((node) => !node.html.includes('class="pin"'));
      expect(violations.filter(({ nodes }) => nodes.length).map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.target.join(" ")).join(", ")}`), `${width}`).toEqual([]);
    }
  });
}

test("the chat chooser passes axe", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("");
  await page.getByRole("button", { name: "Try the chat" }).first().click();
  const { violations } = await new AxeBuilder({ page }).include("dialog").analyze();
  expect(violations.map(({ id }) => id)).toEqual([]);
});

test("the phone menu opens, closes with Escape and leads to a page", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("workspace/inbox");
  await page.getByRole("button", { name: "Open menu" }).click();
  await expect(page.getByRole("button", { name: "Close menu" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("link", { name: "Team" })).toBeHidden();
  await page.getByRole("button", { name: "Open menu" }).click();
  await page.getByRole("link", { name: "Team" }).click();
  await expect(page.getByRole("heading", { name: "Team" })).toBeVisible();
});

test("the theme choice is kept", async ({ page }) => {
  await page.goto("");
  await page.getByRole("button", { name: "Dark theme" }).click();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});
