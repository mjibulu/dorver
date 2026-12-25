import { expect, test } from "./fixtures";

const views = [["Write as a customer", /\/shop$/], ["Answer as an agent", /\/workspace\/inbox\//], ["See both sides", /\/side-by-side$/]] as const;

for (const button of ["Try the chat", "Open Chat"]) {
  test(`every "${button}" button offers the views`, async ({ page }) => {
    await page.goto("");
    await expect(page.getByRole("button", { name: button }).first()).toBeVisible();
    const count = await page.getByRole("button", { name: button }).count();
    for (let index = 0; index < count; index++) {
      await page.getByRole("button", { name: button }).nth(index).click();
      await expect(page.getByRole("dialog", { name: "Choose a view" }).getByRole("link")).toHaveCount(3);
      await page.keyboard.press("Escape");
      await expect(page.getByRole("dialog")).toHaveCount(0);
    }
  });
}

test("each choice opens its view", async ({ page }) => {
  for (const [name, address] of views) {
    await page.goto("");
    await page.getByRole("button", { name: "Try the chat" }).first().click();
    await page.getByRole("dialog").getByRole("link", { name }).click();
    await expect(page).toHaveURL(address);
  }
});

test("the ways to talk change with a click and the arrow keys", async ({ page }) => {
  await page.goto("");
  await page.getByRole("tab", { name: /Audio calls/ }).click();
  await expect(page.getByRole("tabpanel")).toContainText("04:12");
  for (const text of ["Emma", "Where is my order?", "Your help text", "Daniel Kim", "Typing, not sent yet"]) {
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("tabpanel")).toContainText(text);
  }
});

test("the header leads to each section", async ({ page }) => {
  await page.goto("");
  for (const [name, heading] of [["Chat", "Dorver Chat"], ["Features", "Chat, call or share a screen"], ["Engineering", "How it is made"]] as const) {
    await page.getByRole("navigation", { name: "Main" }).getByRole("button", { name }).click();
    await expect(page.getByRole("heading", { name: heading })).toBeInViewport();
  }
});
