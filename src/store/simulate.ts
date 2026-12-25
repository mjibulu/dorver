import { scripts } from "../data/scripts";
import { shopPaths } from "../data/shop";
import type { State } from "../types";
import { asksForPerson, findHelpText, lastPublicMessage } from "./ai";
import type { Action } from "./reducer";

export const YOU = "alex";
const SECOND = 1000;
const AI_THINKS = 1.2 * SECOND;
const AI_ANSWERS = 3 * SECOND;
const VISITOR_READS = 3 * SECOND;
const CHARACTERS_PER_SECOND = 18;
const MAX_WAITING = 3;

/**
 * One step of the simulation: what the AI agent and the sample visitors do now.
 * It only reads the state, so it can be tested with any clock.
 */
export function simulate(state: State, now: number, random: () => number, newId: () => string): Action[] {
  const actions: Action[] = [];
  const online = state.visitors.filter((visitor) => visitor.online && visitor.id !== YOU);

  for (const conversation of state.conversations) {
    if (conversation.status !== "open" || conversation.spam) continue;
    const conversationId = conversation.id;
    const last = lastPublicMessage(conversation);
    const waited = last ? now - last.at : 0;

    if (conversation.ai && last?.from === "visitor" && !conversation.visitorTyping) {
      if (waited >= AI_ANSWERS) {
        const help = asksForPerson(last.text) ? null : findHelpText(state.ai.helpTexts, last.text);
        actions.push({
          type: "message", conversationId,
          message: { id: newId(), from: "ai", text: help?.text ?? "I'll pass you to a colleague.", at: now },
        });
        if (!help) actions.push({ type: "handover", conversationId, eventId: newId(), text: "Handed over by the AI agent", at: now });
      } else if (waited >= AI_THINKS && !conversation.agentTypingAt) {
        actions.push({ type: "agentTyping", conversationId, at: now });
      }
    } else if (conversation.agentTypingAt && now - conversation.agentTypingAt > 4 * SECOND) {
      actions.push({ type: "agentTyping", conversationId, at: 0 });
    }

    const script = scripts.find((item) => item.id === conversation.script);
    const line = script?.lines[conversation.step];
    if (script && line && last?.from === "agent" && waited > VISITOR_READS) {
      const typed = Math.floor(((waited - VISITOR_READS) / SECOND) * CHARACTERS_PER_SECOND);
      if (typed < line.text.length) actions.push({ type: "visitorTyping", conversationId, text: line.text.slice(0, typed) });
      else actions.push({ type: "message", conversationId, step: conversation.step + 1, message: { id: newId(), from: "visitor", text: line.text, at: now } });
    }
    if (conversation.share === "requested" && conversation.visitorId !== YOU && now - conversation.shareAt > 2.5 * SECOND) {
      actions.push({ type: "share", conversationId, share: "active", eventId: newId(), at: now });
    }
  }

  for (const conversation of state.conversations) {
    const script = scripts.find((item) => item.id === conversation.script);
    if (script && conversation.rating === null && conversation.resolvedAt && now - conversation.resolvedAt > 4 * SECOND) {
      actions.push({ type: "rate", conversationId: conversation.id, rating: script.rating });
    }
  }

  if (state.call?.status === "ringing") {
    const caller = state.conversations.find((item) => item.id === state.call?.conversationId);
    const rang = now - state.call.at;
    if (state.call.by === "agent" && caller?.visitorId !== YOU && rang > 2.5 * SECOND) actions.push({ type: "answer", at: now });
    else if (rang > 30 * SECOND) actions.push({ type: "hangUp", eventId: newId(), at: now });
  }

  for (const visitor of online) {
    const page = visitor.pages[0];
    // Each page holds a visitor for 9 to 27 seconds, depending on who and which page.
    const stay = (9 + ((visitor.name.length * 7 + visitor.pages.length * 5) % 19)) * SECOND;
    if (page && now - page.at < stay) continue;
    const chatting = state.conversations.some((item) => item.visitorId === visitor.id && item.status === "open");
    if (!chatting && visitor.pages.length > 7 && online.length > 4) actions.push({ type: "leave", visitorId: visitor.id });
    else actions.push({ type: "visit", visitorId: visitor.id, path: shopPaths[Math.floor(random() * 6)] ?? "/", at: now });
  }

  const away = state.visitors.filter((visitor) => !visitor.online && visitor.id !== YOU);
  if (away.length && now - state.lastArrivalAt > 15 * SECOND) {
    const next = away[Math.floor(random() * away.length)];
    if (next) actions.push({ type: "visit", visitorId: next.id, path: "/", at: now });
  }

  const waiting = state.conversations.filter((item) => item.script && item.status === "open" && lastPublicMessage(item)?.from !== "agent").length;
  const script = scripts.find((item) => !state.conversations.some((conversation) => conversation.script === item.id || (conversation.visitorId === item.visitorId && conversation.status === "open")));
  const first = script?.lines[0];
  if (script && first && waiting < MAX_WAITING && now - state.lastScriptAt > 35 * SECOND) {
    if (!online.some((visitor) => visitor.id === script.visitorId)) actions.push({ type: "visit", visitorId: script.visitorId, path: "/", at: now });
    actions.push({ type: "start", id: newId(), messageId: newId(), visitorId: script.visitorId, text: first.text, script: script.id, tags: script.tags, high: script.high, at: now });
  }
  return actions;
}
