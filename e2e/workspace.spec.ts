import { expect, openChat, openThread, test, thread } from "./fixtures";

test("the inbox opens one of your own chats and keeps the chosen view marked", async ({ page }) => {
  await page.goto("workspace/inbox");
  await expect(thread(page, "Lucía Romero")).toBeVisible();
  await page.getByRole("link", { name: "Resolved", exact: true }).click();
  await expect(thread(page, "David Okafor")).toBeVisible();
  await expect(page.getByRole("link", { name: "Resolved", exact: true })).toHaveAttribute("aria-current", "page");
});

test("a simulated visitor answers a suggested reply", async ({ page }) => {
  await page.goto("workspace/inbox");
  const chat = await openThread(page, "Nora Lindqvist");
  await chat.getByRole("button", { name: /Suggested reply/ }).click();
  await chat.getByRole("button", { name: "Send", exact: true }).click();
  await expect(chat.getByText("Typing, not sent yet")).toBeVisible();
  await expect(chat.getByText("That would be great. Could they arrive before 20 January?")).toBeVisible();
  await expect(chat.getByText("Typing, not sent yet")).toHaveCount(0);
});

test("inbox actions change the conversation", async ({ page }) => {
  await page.goto("workspace/inbox/q7m2xk4bw");
  const chat = thread(page, "Nora Lindqvist");
  const action = async (menu: string, item: string | RegExp) => {
    await chat.getByRole("button", { name: menu, exact: true }).click();
    await chat.getByRole("button", { name: item }).click();
  };
  await action("Assign", /Omar Haddad/);
  await expect(chat.getByText("Assigned to Omar Haddad")).toBeVisible();
  await action("Transfer", "Billing");
  await expect(chat.locator("header")).toContainText("Billing");
  await expect(chat.locator("header")).toContainText("Unassigned");
  await action("More actions", "Set high priority");
  await expect(page.getByRole("link", { name: /Nora Lindqvist/ })).toContainText("High");
  await action("More actions", "Summarise");
  await expect(chat.getByRole("region", { name: "Summary" })).toContainText("wholesale prices");

  const details = page.getByRole("complementary", { name: "Visitor details" });
  await details.getByRole("button", { name: "Add tag" }).click();
  await details.getByRole("textbox", { name: "New tag" }).fill("vip");
  await page.keyboard.press("Enter");
  await expect(details.getByText("vip", { exact: true })).toBeVisible();
  await details.getByRole("button", { name: "Remove tag wholesale" }).click();
  await expect(details.getByRole("button", { name: "Remove tag wholesale" })).toHaveCount(0);

  await action("More actions", "Mark as spam");
  const pages = page.getByRole("navigation", { name: "Workspace pages" });
  await pages.getByRole("link", { name: "Spam" }).click();
  await openThread(page, "Nora Lindqvist");
  await action("More actions", "Not spam");
  await action("More actions", "Delete");
  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  await pages.getByRole("link", { name: "All", exact: true }).click();
  await expect(page.getByRole("link", { name: /Nora Lindqvist/ })).toHaveCount(0);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("link", { name: /Nora Lindqvist/ })).toBeVisible();
});

test("views, search and filters narrow the list", async ({ page }) => {
  await page.goto("workspace/inbox/view/resolved");
  const list = page.getByRole("region", { name: "Conversations", exact: true });
  await expect(list.getByRole("link")).toHaveCount(2);
  await page.goto("workspace/inbox");
  await list.getByRole("searchbox").fill("neighbour");
  await expect(list.getByRole("link")).toHaveCount(1);
  await list.getByRole("searchbox").fill("nothing like this");
  await expect(list.getByText("No conversations")).toBeVisible();
  await list.getByRole("searchbox").fill("");
  await list.getByRole("combobox", { name: "Department" }).selectOption("Sales");
  await expect(list.getByRole("link", { name: /Lucía/ })).toHaveCount(0);
});

test("a new saved reply works with the slash command", async ({ page }) => {
  await page.goto("workspace/saved-replies");
  await page.getByRole("button", { name: "Add saved reply" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Shortcut").fill("hello");
  await dialog.getByLabel("Reply").fill("Our workshop is open from 9 to 5.");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog.getByText("This shortcut is already used.")).toBeVisible();
  await dialog.getByLabel("Shortcut").fill("workshop");
  await dialog.getByRole("button", { name: "Save" }).click();
  await page.goto("workspace/inbox/q7m2xk4bw");
  const input = thread(page, "Nora Lindqvist").getByLabel("Reply", { exact: true });
  await input.pressSequentially("/wor");
  await page.keyboard.press("Enter");
  await expect(input).toHaveValue("Our workshop is open from 9 to 5.");
  await page.goto("workspace/saved-replies");
  await page.getByRole("button", { name: "Delete /workshop" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("/workshop", { exact: true })).toHaveCount(0);
});

test("live view starts a chat with a visitor", async ({ page }) => {
  await page.goto("workspace/live-view");
  await page.getByRole("button", { name: "Emma Clarke, Melbourne" }).click();
  await page.getByRole("button", { name: "Start conversation" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Send" }).click();
  await expect(thread(page, "Emma Clarke").getByText("Hi, can I help you find something?")).toBeVisible();
});

test("contacts can be found and edited, without links in names", async ({ page }) => {
  await page.goto("workspace/contacts");
  await page.getByRole("searchbox").fill("osaka");
  await page.getByRole("link", { name: "Yuki Tanaka" }).click();
  await page.getByRole("button", { name: "Edit contact" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Name").fill("www.spam.example");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(dialog.getByText("A name cannot contain a link.")).toBeVisible();
  await dialog.getByLabel("Name").fill("Yuki St.John");
  await dialog.getByLabel("Company").fill("Tanaka Studio");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("heading", { name: "Yuki St.John" })).toBeVisible();
  await page.reload();
  await expect(page.getByText("Tanaka Studio")).toBeVisible();
});

test("widget setup changes the shop at once", async ({ page, context }) => {
  await page.goto("workspace/widget-setup");
  const shop = await context.newPage();
  await shop.goto("shop");
  const widget = await openChat(shop);
  await page.getByLabel("Name").fill("Candle desk");
  await page.getByLabel("Welcome message").fill("Ask us about candles");
  await page.getByRole("button", { name: "Amber" }).click();
  await page.getByRole("radio", { name: "Left" }).check();
  await page.locator("input[type=file]").setInputFiles("public/favicon.png");
  await expect(widget.getByText("Candle desk")).toBeVisible();
  await expect(widget.getByText("Ask us about candles")).toBeVisible();
  await expect(shop.locator(".w-head")).toHaveCSS("background-color", "rgb(242, 184, 75)");
  await expect(shop.locator(".w-head")).toHaveCSS("color", "rgb(29, 27, 32)");
  await expect(shop.locator(".w-logo")).toBeVisible();
  expect((await widget.boundingBox())!.x).toBeLessThan(100);
});

test("a new help text answers in the shop", async ({ page }) => {
  await page.goto("workspace/ai-assistant");
  await page.getByRole("button", { name: "Add help text" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Title").fill("Workshop visits");
  await dialog.getByLabel("Answer").fill("Visit our workshop every Friday from 2 to 5.");
  await dialog.getByRole("button", { name: "Save" }).click();
  await page.getByLabel("Question").fill("Can I visit your workshop?");
  await expect(page.locator(".answer-box")).toContainText("every Friday");
  await page.goto("shop");
  const widget = await openChat(page);
  await widget.getByRole("button", { name: "Start a conversation" }).click();
  await widget.getByRole("textbox").fill("Can I visit your workshop?");
  await widget.getByRole("textbox").press("Enter");
  await expect(widget.getByText(/every Friday/)).toBeVisible();
});

test("departments and team can be changed", async ({ page }) => {
  await page.goto("workspace/departments");
  await page.getByRole("switch", { name: "Billing open for new chats" }).uncheck();
  await expect(page.getByText("Closed for new chats")).toBeVisible();
  await page.getByRole("button", { name: "Edit Sales" }).click();
  await page.getByRole("dialog").getByLabel("Name").fill("Shop advice");
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("heading", { name: "Shop advice" })).toBeVisible();

  await page.goto("workspace/team");
  await page.getByRole("button", { name: "Add member" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Name").fill("Ines Costa");
  await dialog.getByLabel("Email").fill("ines@northpine.example");
  await dialog.getByRole("button", { name: "Add" }).click();
  await expect(page.getByRole("row", { name: /Ines Costa/ })).toBeVisible();
  await page.getByLabel("Chat access for Lena Fischer").selectOption("Read only");
  await expect(page.getByRole("row", { name: /Lena Fischer/ }).getByRole("cell").nth(4)).toHaveText("0");
  await page.getByRole("button", { name: "Remove Ines Costa" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Remove" }).click();
  await expect(page.getByRole("row", { name: /Ines Costa/ })).toHaveCount(0);
});

test("insights follow the filters and reset restores the sample data", async ({ page }) => {
  await page.goto("workspace/insights");
  const chats = page.locator(".cards dd").first();
  const twoWeeks = Number(await chats.textContent());
  await page.getByLabel("Period").selectOption("30 days");
  expect(Number(await chats.textContent())).toBeGreaterThan(twoWeeks);
  await page.getByRole("combobox", { name: "Department" }).selectOption("Billing");
  expect(Number(await chats.textContent())).toBeLessThan(twoWeeks);
  await page.goto("workspace/saved-replies");
  await page.getByRole("button", { name: "Delete /bye" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("/bye", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Reset demo" }).click();
  await expect(page.getByText("/bye", { exact: true })).toBeVisible();
});
