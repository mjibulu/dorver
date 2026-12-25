import { expect, openChat, openThread, test, thread, writeInShop } from "./fixtures";

test("shop and workspace chat live across two windows", async ({ page, context }) => {
  const widget = await writeInShop(page, "Do you sell matches too?");
  await expect(widget.getByText("I'll pass you to a colleague.")).toBeVisible();

  const desk = await context.newPage();
  await desk.goto("workspace/inbox");
  const chat = await openThread(desk);
  await expect(chat.getByText("Handed over by the AI agent")).toBeVisible();

  await widget.getByRole("textbox").pressSequentially("Long ones");
  await expect(chat.getByText("Long ones")).toBeVisible();
  await expect(chat.getByText("Typing, not sent yet")).toBeVisible();
  await widget.getByRole("textbox").press("Enter");
  await expect(chat.getByText("Typing, not sent yet")).toHaveCount(0);

  await chat.getByRole("textbox", { name: "Reply" }).pressSequentially("Yes, 20 cm");
  await expect(widget.getByRole("img", { name: "Typing" })).toBeVisible();
  await chat.getByRole("textbox", { name: "Reply" }).press("Enter");
  await expect(widget.getByText("Yes, 20 cm")).toBeVisible();

  await chat.getByRole("button", { name: "Note", exact: true }).click();
  await chat.getByRole("textbox", { name: "Internal note" }).fill("Order more matches");
  await chat.getByRole("button", { name: "Save note" }).click();
  await expect(chat.getByText("Order more matches")).toBeVisible();
  await expect(widget.getByText("Order more matches")).toHaveCount(0);

  await chat.getByRole("button", { name: "Resolve" }).click();
  await widget.getByRole("button", { name: "4 of 5" }).click();
  await expect(widget.getByText("Thanks for your rating")).toBeVisible();
  await expect(chat.getByText("Rated 4 of 5")).toBeVisible();
});

test("the AI agent answers a Spanish question in Spanish", async ({ page }) => {
  await page.goto("shop");
  const widget = await openChat(page);
  await widget.getByRole("button", { name: "Ask in Spanish" }).click();
  await widget.getByRole("button", { name: "Send", exact: true }).click();
  await expect(widget.getByText(/Viene en marfil/)).toBeVisible();
  await page.goto("workspace/inbox");
  const chat = await openThread(page);
  await expect(chat.getByText("Hi, does the ceramic candle come in other colours?")).toBeVisible();
  await expect(chat.getByText(/It comes in ivory/)).toBeVisible();
});

test("unread replies are counted on the closed chat", async ({ page }) => {
  const widget = await writeInShop(page, "How do returns work?");
  await widget.getByRole("button", { name: "Close chat" }).click();
  await expect(page.getByRole("button", { name: "Open chat, 1 new" })).toBeVisible();
  await page.getByRole("button", { name: "Open chat, 1 new" }).click();
  await expect(page.getByRole("dialog").getByText(/within 30 days/)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Open chat", exact: true })).toBeFocused();
});

test("calls and screen sharing work in both directions", async ({ page, context }) => {
  const widget = await writeInShop(page, "Can I talk to a person?");
  const desk = await context.newPage();
  await desk.goto("workspace/insights");
  await widget.getByRole("button", { name: "Audio call" }).click();
  await desk.getByRole("alertdialog").getByRole("button", { name: "Answer" }).click();
  const chat = thread(desk);
  await expect(chat.getByRole("region", { name: "Audio call" })).toContainText("0:0");
  await widget.getByRole("button", { name: "Mute" }).click();
  await widget.getByRole("button", { name: "End call" }).click();
  await expect(chat.getByText(/^Audio call, 0:/)).toBeVisible();

  await chat.getByRole("button", { name: "Audio call" }).click();
  await widget.getByRole("button", { name: "Decline" }).click();
  await expect(chat.getByText("Missed audio call")).toBeVisible();

  await chat.getByRole("button", { name: "More actions" }).click();
  await chat.getByRole("button", { name: "Request screen sharing" }).click();
  await widget.getByRole("button", { name: "Share", exact: true }).click();
  await page.getByRole("link", { name: "Orders" }).click();
  await expect(chat.getByRole("img", { name: "Alex Johnson is on Orders" })).toBeVisible();
  await page.getByRole("dialog").getByRole("button", { name: "Stop" }).click();
  await expect(chat.getByRole("region", { name: "Screen sharing" })).toHaveCount(0);
});

test("a picture from the shop reaches the agent", async ({ page }) => {
  const widget = await writeInShop(page, "Look at this");
  await widget.locator("input[type=file]").setInputFiles("public/candle.webp");
  await expect(widget.getByRole("img", { name: "Sent picture" })).toBeVisible();
  await page.goto("workspace/inbox");
  await expect((await openThread(page)).getByRole("img", { name: "Picture from the visitor" })).toBeVisible();
});

test("a sample order shows up beside the chat", async ({ page }) => {
  await writeInShop(page, "Can I talk to a person?");
  await page.keyboard.press("Escape");
  await page.getByRole("link", { name: /Bottle vase/ }).click();
  await page.getByRole("button", { name: "Add to basket" }).click();
  await page.getByRole("link", { name: "Basket, 1" }).click();
  await page.getByRole("button", { name: "One more Bottle vase" }).click();
  await expect(page.getByText("$56.00")).toBeVisible();
  await page.getByRole("button", { name: "Place sample order" }).click();
  await expect(page.getByRole("region", { name: "Order #4822" })).toBeVisible();
  await page.goto("workspace/inbox");
  await openThread(page);
  await expect(page.getByRole("complementary", { name: "Visitor details" })).toContainText("#4822");
});

test("side by side keeps both views in step", async ({ page }) => {
  await page.goto("side-by-side");
  const shop = page.frameLocator('iframe[title="Shop"]');
  const desk = page.frameLocator('iframe[title="Workspace"]');
  await shop.getByRole("button", { name: "Update billing details" }).click();
  await shop.getByRole("button", { name: "Send", exact: true }).click();
  await expect(desk.getByRole("link", { name: /Alex Johnson/ })).toContainText("Billing");
  await expect(shop.getByText(/Change your address in Account/)).toBeVisible();
});
