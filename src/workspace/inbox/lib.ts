import { ME } from "../../data/seed";
import { lastPublicMessage } from "../../store/ai";
import type { Conversation } from "../../types";

export const views = [
  { key: "all", label: "All" },
  { key: "mine", label: "Mine" },
  { key: "unassigned", label: "Unassigned" },
  { key: "resolved", label: "Resolved" },
  { key: "missed", label: "Missed" },
  { key: "spam", label: "Spam" },
] as const;

export type View = (typeof views)[number]["key"];
export const isView = (value: string | undefined): value is View => views.some((view) => view.key === value);
export const conversationPath = (id: string) => `/workspace/inbox/${id}`;

export function inView(conversation: Conversation, view: View): boolean {
  if (view === "spam") return conversation.spam;
  if (conversation.spam) return false;
  if (view === "resolved") return conversation.status === "resolved";
  if (view === "missed") return conversation.missed;
  if (conversation.status === "resolved") return false;
  return view === "all" || conversation.agentId === (view === "mine" ? ME : null);
}

export const unreadCount = (conversation: Conversation) =>
  conversation.messages.filter((message) => message.from === "visitor" && message.at > conversation.agentReadAt).length;

export const lastActivity = (conversation: Conversation) => lastPublicMessage(conversation)?.at ?? conversation.createdAt;
