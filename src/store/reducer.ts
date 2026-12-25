import { translateToEnglish } from "../data/scripts";
import { itemsTotal } from "../data/shop";
import type { Conversation, Department, HelpText, Member, Message, SavedReply, State, Visitor, WidgetSettings } from "../types";
import { replyTranslation, routeDepartment } from "./ai";

/**
 * Everything that can happen in the demo. Ids and times travel inside the action,
 * so every open window that applies it ends up with the same state.
 */
export type Action =
  | { type: "visit"; visitorId: string; path: string; at: number }
  | { type: "leave"; visitorId: string }
  | { type: "contact"; visitorId: string; patch: Partial<Pick<Visitor, "name" | "email" | "phone" | "company" | "notes">> }
  | { type: "start"; id: string; messageId: string; visitorId: string; text: string; image?: string; script?: string; tags?: string[]; high?: boolean; at: number }
  | { type: "invite"; id: string; messageId: string; visitorId: string; agentId: string; text: string; at: number }
  | { type: "message"; conversationId: string; message: Message; step?: number }
  | { type: "visitorTyping"; conversationId: string; text: string }
  | { type: "agentTyping"; conversationId: string; at: number }
  | { type: "handover"; conversationId: string; eventId: string; text: string; at: number }
  | { type: "read"; conversationId: string; by: "visitor" | "agent"; at: number }
  | { type: "assign"; conversationId: string; agentId: string | null; eventId: string; at: number }
  | { type: "transfer"; conversationId: string; departmentId: string; eventId: string; at: number }
  | { type: "priority"; conversationId: string; priority: Conversation["priority"] }
  | { type: "tags"; conversationId: string; tags: string[] }
  | { type: "status"; conversationId: string; status: Conversation["status"]; eventId: string; at: number }
  | { type: "spam"; conversationId: string; spam: boolean }
  | { type: "delete"; conversationId: string }
  | { type: "restore"; conversation: Conversation }
  | { type: "rate"; conversationId: string; rating: number }
  | { type: "share"; conversationId: string; share: Conversation["share"]; eventId: string; at: number }
  | { type: "call"; conversationId: string; by: "visitor" | "agent"; at: number }
  | { type: "answer"; at: number }
  | { type: "hangUp"; eventId: string; at: number }
  | { type: "basket"; product: string; quantity: number }
  | { type: "order"; number: string; at: number }
  | { type: "saveReply"; reply: SavedReply }
  | { type: "deleteReply"; id: string }
  | { type: "saveHelp"; help: HelpText }
  | { type: "deleteHelp"; id: string }
  | { type: "aiDepartments"; departments: string[] }
  | { type: "widget"; patch: Partial<WidgetSettings> }
  | { type: "department"; id: string; patch: Partial<Omit<Department, "id">> }
  | { type: "member"; id: string; patch: Partial<Omit<Member, "id">> }
  | { type: "addMember"; member: Member }
  | { type: "removeMember"; id: string }
  | { type: "reset"; state: State };

const conversationOf = (state: State, id: string) => state.conversations.find((item) => item.id === id);

function note(conversation: Conversation, id: string, text: string, at: number) {
  conversation.messages.push({ id, from: "system", text, at });
}

export function newConversation(values: Pick<Conversation, "id" | "visitorId" | "departmentId" | "createdAt"> & Partial<Conversation>): Conversation {
  return {
    agentId: null, status: "open", spam: false, missed: false, priority: "normal", tags: [], ai: false, messages: [],
    resolvedAt: null, agentReadAt: 0, visitorReadAt: 0, visitorTyping: "", agentTypingAt: 0, share: "none", shareAt: 0,
    rating: null, script: null, step: 0, ...values,
  };
}

function endCall(state: State, eventId: string, at: number) {
  const { call } = state;
  if (!call) return;
  state.call = null;
  const conversation = conversationOf(state, call.conversationId);
  if (!conversation) return;
  const seconds = Math.round((at - call.at) / 1000);
  note(conversation, eventId, call.status === "active" ? `Audio call, ${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}` : "Missed audio call", at);
}

function change(state: State, action: Action): void {
  switch (action.type) {
    case "visit": {
      const visitor = state.visitors.find((item) => item.id === action.visitorId);
      if (!visitor) return;
      if (!visitor.online) {
        visitor.online = true;
        visitor.since = action.at;
        visitor.pages = [];
        if (visitor.id !== "alex") state.lastArrivalAt = action.at;
      }
      if (visitor.pages[0]?.path !== action.path) visitor.pages = [{ path: action.path, at: action.at }, ...visitor.pages].slice(0, 12);
      return;
    }
    case "leave": {
      const visitor = state.visitors.find((item) => item.id === action.visitorId);
      if (visitor) visitor.online = false;
      for (const conversation of state.conversations) {
        if (conversation.visitorId === action.visitorId && conversation.status === "open" && conversation.messages.every((message) => message.from === "visitor" || message.from === "system")) {
          conversation.missed = true;
        }
      }
      return;
    }
    case "contact": {
      const visitor = state.visitors.find((item) => item.id === action.visitorId);
      if (visitor) Object.assign(visitor, action.patch);
      return;
    }
    case "start": {
      const departmentId = routeDepartment(state.departments, action.text);
      state.conversations.push(newConversation({
        id: action.id, visitorId: action.visitorId, departmentId, createdAt: action.at, visitorReadAt: action.at,
        ai: state.ai.departments.includes(departmentId), script: action.script ?? null, step: 1,
        tags: action.tags ?? [], priority: action.high ? "high" : "normal",
        messages: [{ id: action.messageId, from: "visitor", text: action.text, translation: translateToEnglish(action.text), image: action.image, at: action.at }],
      }));
      if (action.script) state.lastScriptAt = action.at;
      return;
    }
    case "invite":
      state.conversations.push(newConversation({
        id: action.id, visitorId: action.visitorId, departmentId: state.departments[0]?.id ?? "", createdAt: action.at,
        agentId: action.agentId, agentReadAt: action.at,
        messages: [{ id: action.messageId, from: "agent", agentId: action.agentId, text: action.text, at: action.at }],
      }));
      return;
    case "basket":
      state.basket = state.basket.filter((item) => item.product !== action.product);
      if (action.quantity > 0) state.basket.push({ product: action.product, quantity: action.quantity });
      return;
    case "order":
      if (!state.basket.length) return;
      state.orders.unshift({ number: action.number, items: state.basket, total: itemsTotal(state.basket), status: "Processing", at: action.at });
      state.basket = [];
      return;
    case "saveReply": {
      const index = state.savedReplies.findIndex((item) => item.id === action.reply.id);
      if (index < 0) state.savedReplies.push(action.reply);
      else state.savedReplies[index] = action.reply;
      return;
    }
    case "deleteReply":
      state.savedReplies = state.savedReplies.filter((item) => item.id !== action.id);
      return;
    case "saveHelp": {
      const texts = state.ai.helpTexts;
      const index = texts.findIndex((item) => item.id === action.help.id);
      if (index < 0) texts.push(action.help);
      else texts[index] = action.help;
      return;
    }
    case "deleteHelp":
      state.ai.helpTexts = state.ai.helpTexts.filter((item) => item.id !== action.id);
      return;
    case "aiDepartments":
      state.ai.departments = action.departments;
      return;
    case "widget":
      Object.assign(state.widget, action.patch);
      return;
    case "department": {
      const department = state.departments.find((item) => item.id === action.id);
      if (department) Object.assign(department, action.patch);
      return;
    }
    case "member": {
      const member = state.members.find((item) => item.id === action.id);
      if (member) Object.assign(member, action.patch);
      if (member && member.access !== "Read and reply") unassign(state, member.id);
      return;
    }
    case "addMember":
      state.members.push(action.member);
      return;
    case "removeMember":
      state.members = state.members.filter((item) => item.id !== action.id);
      unassign(state, action.id);
      return;
    case "answer":
      if (state.call) state.call = { ...state.call, status: "active", at: action.at };
      return;
    case "hangUp":
      endCall(state, action.eventId, action.at);
      return;
    case "restore":
      if (!conversationOf(state, action.conversation.id)) state.conversations.push(action.conversation);
      return;
    case "delete":
      state.conversations = state.conversations.filter((item) => item.id !== action.conversationId);
      if (state.call?.conversationId === action.conversationId) state.call = null;
      return;
    case "reset":
      return;
    default: {
      const conversation = conversationOf(state, action.conversationId);
      if (conversation) changeConversation(state, conversation, action);
    }
  }
}

/** Open chats of someone who can no longer answer go back to the queue. */
function unassign(state: State, agentId: string) {
  for (const conversation of state.conversations) {
    if (conversation.agentId === agentId && conversation.status === "open") conversation.agentId = null;
  }
}

function changeConversation(state: State, conversation: Conversation, action: Extract<Action, { conversationId: string }>): void {
  const nameOf = (id: string | null) => state.members.find((member) => member.id === id)?.name;
  switch (action.type) {
    case "message": {
      const message = { ...action.message };
      if (conversation.messages.some((item) => item.id === message.id)) return;
      if (message.from === "visitor") {
        message.translation ??= translateToEnglish(message.text);
        conversation.visitorTyping = "";
        conversation.visitorReadAt = message.at;
        conversation.missed = false;
        if (action.step !== undefined) conversation.step = action.step;
        if (conversation.status === "resolved") {
          conversation.status = "open";
          conversation.resolvedAt = null;
          conversation.rating = null;
        }
      } else if (!message.note) {
        message.translation ??= replyTranslation(conversation, message.text);
        conversation.agentTypingAt = 0;
        conversation.missed = false;
        if (message.from === "agent") {
          conversation.ai = false;
          conversation.agentId ??= message.agentId ?? null;
        }
      }
      conversation.messages.push(message);
      return;
    }
    case "visitorTyping":
      conversation.visitorTyping = action.text;
      return;
    case "agentTyping":
      conversation.agentTypingAt = action.at;
      return;
    case "handover":
      conversation.ai = false;
      note(conversation, action.eventId, action.text, action.at);
      return;
    case "read":
      if (action.by === "agent") conversation.agentReadAt = Math.max(conversation.agentReadAt, action.at);
      else conversation.visitorReadAt = Math.max(conversation.visitorReadAt, action.at);
      return;
    case "assign":
      if (conversation.agentId === action.agentId) return;
      conversation.agentId = action.agentId;
      if (action.agentId) conversation.ai = false;
      note(conversation, action.eventId, action.agentId ? `Assigned to ${nameOf(action.agentId)}` : "Unassigned", action.at);
      return;
    case "transfer": {
      const department = state.departments.find((item) => item.id === action.departmentId);
      if (!department || conversation.departmentId === department.id) return;
      conversation.departmentId = department.id;
      conversation.agentId = null;
      note(conversation, action.eventId, `Transferred to ${department.name}`, action.at);
      return;
    }
    case "priority":
      conversation.priority = action.priority;
      return;
    case "tags":
      conversation.tags = action.tags;
      return;
    case "status":
      if (conversation.status === action.status) return;
      conversation.status = action.status;
      conversation.resolvedAt = action.status === "resolved" ? action.at : null;
      conversation.visitorTyping = "";
      conversation.share = "none";
      if (action.status === "resolved") conversation.ai = false;
      note(conversation, action.eventId, action.status === "resolved" ? "Conversation resolved" : "Conversation reopened", action.at);
      return;
    case "spam":
      conversation.spam = action.spam;
      conversation.ai = false;
      return;
    case "rate":
      conversation.rating = action.rating;
      return;
    case "share": {
      const before = conversation.share;
      if (before === action.share) return;
      conversation.share = action.share;
      conversation.shareAt = action.at;
      note(conversation, action.eventId, action.share === "requested" ? "Screen sharing requested" : action.share === "active" ? "Screen sharing started" : before === "requested" ? "Screen sharing declined" : "Screen sharing ended", action.at);
      return;
    }
    case "call":
      if (!state.call) state.call = { conversationId: conversation.id, by: action.by, status: "ringing", at: action.at };
  }
}

export function reduce(state: State, action: Action): State {
  if (action.type === "reset") return action.state;
  const next = structuredClone(state);
  change(next, action);
  next.revision += 1;
  return next;
}
