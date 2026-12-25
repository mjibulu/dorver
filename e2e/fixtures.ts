import { expect, test as base, type Page } from "@playwright/test";

/** Every test fails on a console error, a page error or a request to another host. */
export const test = base.extend<{ watch: void }>({
  watch: [async ({ context, baseURL }, use) => {
    const problems: string[] = [];
    context.on("console", (message) => {
      // The browser logs the 404 status of a chat's own address; 404.html still opens it.
      if (["error", "warning"].includes(message.type()) && !message.text().includes("status of 404")) problems.push(message.text());
    });
    context.on("weberror", (error) => problems.push(error.error().message));
    context.on("request", (request) => {
      if (/^https?:/.test(request.url()) && !request.url().startsWith(baseURL!)) problems.push(`Outside request: ${request.url()}`);
    });
    await use();
    expect(problems).toEqual([]);
  }, { auto: true }],
});
export { expect };

export async function openChat(page: Page) {
  await page.getByRole("button", { name: /Open chat/ }).click();
  return page.getByRole("dialog", { name: /Chat with/ });
}

export async function writeInShop(page: Page, text: string) {
  await page.goto("shop");
  const widget = await openChat(page);
  await widget.getByRole("button", { name: "Start a conversation" }).click();
  await widget.getByRole("textbox", { name: "Write a message" }).fill(text);
  await widget.getByRole("button", { name: "Send", exact: true }).click();
  return widget;
}

export const thread = (page: Page, name = "Alex Johnson") => page.getByRole("region", { name: `Conversation with ${name}` });
export async function openThread(page: Page, name = "Alex Johnson") {
  await page.getByRole("region", { name: "Conversations", exact: true }).getByRole("link", { name: new RegExp(name) }).first().click();
  return thread(page, name);
}
