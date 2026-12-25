import { preparedReply, translateReply, translateToEnglish } from "../data/scripts";
import type { Conversation, Department, HelpText, Message } from "../types";

const COMMON = new Set(
  "a an and are as at be by can come could do does for from get have hello help hi how i if in is it its me my of on or our please that the their them there they this to us want was we what when where which will with would you your".split(" "),
);

/** Words that carry meaning, reduced to a rough stem so "candles" meets "candle". */
export function keywords(text: string): string[] {
  const words = text.toLowerCase().normalize("NFKD").replace(/\p{M}/gu, "").match(/\p{L}+/gu) ?? [];
  return [...new Set(words.filter((word) => word.length > 2 && !COMMON.has(word)).map((word) => word.replace(/(ing|ed|es|s|e)$/, "")))];
}

/** The help text that fits the question best. It has to cover a third of the question's words, so one word in passing is not enough. */
export function findHelpText(helpTexts: HelpText[], question: string): HelpText | null {
  const asked = keywords(translateToEnglish(question) ?? question);
  let best: HelpText | null = null;
  let bestScore = 1;
  for (const help of helpTexts) {
    const title = new Set(keywords(help.title));
    const body = new Set(keywords(help.text));
    const found = asked.filter((word) => title.has(word) || body.has(word));
    const score = found.reduce((sum, word) => sum + (title.has(word) ? 2 : 1), 0);
    if (found.length * 3 >= asked.length && score > bestScore) {
      best = help;
      bestScore = score;
    }
  }
  return best;
}

export const asksForPerson = (text: string) => /\b(person|human|agent|someone|colleague)\b/i.test(translateToEnglish(text) ?? text);

export const publicMessages = (conversation: Conversation) =>
  conversation.messages.filter((message) => message.from !== "system" && !message.note);

export const lastPublicMessage = (conversation: Conversation): Message | undefined => publicMessages(conversation).at(-1);

export const lastQuestion = (conversation: Conversation): Message | undefined =>
  conversation.messages.findLast((message) => message.from === "visitor");

/** What the workspace offers the agent as a reply to the last question. */
export function suggestReply(helpTexts: HelpText[], conversation: Conversation): string | null {
  const question = lastQuestion(conversation);
  if (!question || lastPublicMessage(conversation) !== question) return null;
  return preparedReply(question.text) ?? findHelpText(helpTexts, question.text)?.text ?? null;
}

export function replyTranslation(conversation: Conversation, text: string): string | undefined {
  return translateReply(lastQuestion(conversation)?.text, text);
}

/** Sends a new chat to the open department that knows most of its words, otherwise to the first one. */
export function routeDepartment(departments: Department[], question: string): string {
  const text = (translateToEnglish(question) ?? question).toLowerCase();
  let best = departments.find((department) => department.open) ?? departments[0];
  let bestCount = 0;
  for (const department of departments) {
    const count = department.keywords.filter((word) => text.includes(word.toLowerCase())).length;
    if (department.open && count > bestCount) {
      best = department;
      bestCount = count;
    }
  }
  return best?.id ?? "";
}

/** A summary put together from the messages: the first question, the last one and where the chat stands. */
export function summarise(conversation: Conversation, visitorName: string): string[] {
  const messages = publicMessages(conversation);
  const asked = messages.filter((message) => message.from === "visitor").map((message) => message.translation ?? message.text);
  const answer = messages.findLast((message) => message.from !== "visitor");
  const lines = [];
  if (asked[0]) lines.push(`${visitorName} asked: ${asked[0]}`);
  if (asked.length > 1) lines.push(`Latest message: ${asked.at(-1)}`);
  if (answer) lines.push(`${answer.from === "ai" ? "AI agent" : "Reply"}: ${answer.text}`);
  lines.push(conversation.status === "resolved" ? "Resolved." : messages.at(-1)?.from === "visitor" ? "Waiting for a reply." : "Waiting for the visitor.");
  return lines;
}
