import { describe, expect, it } from "vitest";
import { samples, scripts } from "../src/data/scripts";
import { createState } from "../src/data/seed";
import { findHelpText, routeDepartment, suggestReply, summarise } from "../src/store/ai";
import { addDays, createHistory, perDay, recordsBetween, startOfDay, totals } from "../src/store/insights";
import { reduce, type Action } from "../src/store/reducer";
import { simulate, YOU } from "../src/store/simulate";
import type { State } from "../src/types";

const START = new Date("2026-06-15T10:00:00").getTime();
let count = 0;
const id = () => `t${++count}`;
const apply = (state: State, ...actions: Action[]) => actions.reduce(reduce, state);
const start = (state: State, text: string, at = START): [State, string] => {
  const conversationId = id();
  return [reduce(state, { type: "start", id: conversationId, messageId: id(), visitorId: YOU, text, at }), conversationId];
};
const chat = (state: State, conversationId: string) => state.conversations.find((item) => item.id === conversationId)!;
const run = (state: State, from: number, seconds: number, only?: Action["type"][]) => {
  for (let now = from; now <= from + seconds * 1000; now += 500) {
    for (const action of simulate(state, now, () => 0.3, id)) if (!only || only.includes(action.type)) state = reduce(state, action);
  }
  return state;
};
const reply = (conversationId: string, text: string, at: number): Action => ({ type: "message", conversationId, message: { id: id(), from: "agent", agentId: "sarah", text, at } });

describe("AI agent", () => {
  const { ai, departments } = createState(START);
  it.each([
    ["How do returns work?", "returns"],
    ["Hi, where's my order #4821?", "tracking"],
    ["Hola, ¿la vela de cerámica viene en otros colores?", "colours"],
    ["How do I update my billing address?", "address"],
    ["How long does delivery take?", "delivery"],
  ])("answers %s", (question, expected) => expect(findHelpText(ai.helpTexts, question)?.id).toBe(expected));

  it("has no answer to the simulated visitors, so an agent gets them", () => {
    for (const { lines } of scripts) expect(findHelpText(ai.helpTexts, lines[0]!.text), lines[0]!.text).toBeNull();
  });

  it.each([["wholesale", "sales"], ["broken", "support"], ["invoice", "billing"], ["wedding", "sales"], ["address", "support"], ["scent", "sales"]])(
    "routes %s to %s", (script, department) =>
      expect(routeDepartment(departments, scripts.find((item) => item.id === script)!.lines[0]!.text)).toBe(department));

  it("skips a closed department", () => {
    const closed = departments.map((item) => ({ ...item, open: item.id !== "billing" }));
    expect(routeDepartment(closed, "A refund please")).toBe("support");
  });

  it("answers the visitor in their language, then stops when an agent replies", () => {
    let [state, conversationId] = start(createState(START), samples[1]!.text);
    state = run(state, START, 4);
    const answer = chat(state, conversationId).messages.at(-1)!;
    expect(answer).toMatchObject({ from: "ai", translation: samples[1]!.replyTranslation });
    state = apply(state, reply(conversationId, "Hi Alex", START + 9000), { type: "message", conversationId, message: { id: id(), from: "visitor", text: "How do returns work?", at: START + 10_000 } });
    state = run(state, START + 10_000, 10);
    expect(chat(state, conversationId).messages.at(-1)!.from).toBe("visitor");
  });

  it("hands over when asked for a person", () => {
    let [state, conversationId] = start(createState(START), "Can I talk to a person?");
    state = run(state, START, 5);
    expect(chat(state, conversationId).ai).toBe(false);
    expect(chat(state, conversationId).messages.map((message) => message.from)).toEqual(["visitor", "ai", "system"]);
  });

  it("answers from a help text added in the demo", () => {
    const state = reduce(createState(START), { type: "saveHelp", help: { id: "x", title: "Engraving", text: "We engrave names for $4." } });
    expect(findHelpText(state.ai.helpTexts, "Do you offer engraving?")?.id).toBe("x");
  });
});

describe("conversations", () => {
  it("does not change the previous state", () => {
    const before = createState(START);
    const copy = structuredClone(before);
    reduce(before, { type: "delete", conversationId: before.conversations[0]!.id });
    expect(before).toEqual(copy);
  });

  it("gives every window the same result for the same actions", () => {
    let one = createState(START);
    let two = structuredClone(one);
    for (let now = START; now < START + 120_000; now += 500) {
      for (const action of simulate(one, now, () => 0.6, id)) {
        one = reduce(one, action);
        two = reduce(two, structuredClone(action));
      }
    }
    expect(one.revision).toBeGreaterThan(20);
    expect(two).toEqual(one);
  });

  it("applies a message once", () => {
    const [state, conversationId] = start(createState(START), "Hello");
    const action = reply(conversationId, "Hi", START + 1);
    expect(chat(apply(state, action, action), conversationId).messages).toHaveLength(2);
  });

  it("reopens a resolved chat when the visitor writes", () => {
    let [state, conversationId] = start(createState(START), "Hello");
    state = apply(state, { type: "status", conversationId, status: "resolved", eventId: id(), at: START + 1 }, { type: "rate", conversationId, rating: 4 });
    expect(chat(state, conversationId)).toMatchObject({ status: "resolved", rating: 4 });
    state = reduce(state, { type: "message", conversationId, message: { id: id(), from: "visitor", text: "One more thing", at: START + 2 } });
    expect(chat(state, conversationId)).toMatchObject({ status: "open", rating: null, resolvedAt: null });
  });

  it("restores a deleted chat once", () => {
    const before = createState(START);
    const conversation = before.conversations[0]!;
    const restore: Action = { type: "restore", conversation };
    const state = apply(before, { type: "delete", conversationId: conversation.id }, restore, restore);
    expect(state.conversations.filter((item) => item.id === conversation.id)).toHaveLength(1);
  });

  it("returns chats to the queue when a member is removed or may only read", () => {
    const before = createState(START);
    for (const action of [{ type: "removeMember", id: "lena" }, { type: "member", id: "lena", patch: { access: "Read only" } }] satisfies Action[]) {
      expect(reduce(before, action).conversations.some((item) => item.agentId === "lena" && item.status === "open")).toBe(false);
    }
  });

  it("marks a chat as missed only when nobody answered", () => {
    let state = createState(START);
    state = apply(state, { type: "leave", visitorId: "nora" }, { type: "leave", visitorId: "ben" });
    expect(state.conversations.find((item) => item.visitorId === "nora")!.missed).toBe(true);
    expect(state.conversations.find((item) => item.visitorId === "ben")!.missed).toBe(false);
  });

  it("offers a prepared reply until an agent answers", () => {
    let [state, conversationId] = start(createState(START), samples[0]!.text);
    expect(suggestReply(state.ai.helpTexts, chat(state, conversationId))).toBe(samples[0]!.reply);
    expect(summarise(chat(state, conversationId), "Alex")).toContain("Waiting for a reply.");
    state = reduce(state, reply(conversationId, "On its way", START + 1));
    expect(suggestReply(state.ai.helpTexts, chat(state, conversationId))).toBeNull();
  });
});

describe("simulated visitors", () => {
  it("types an answer, sends it and stops at the end of the script", () => {
    let state = createState(START);
    const { id: conversationId } = state.conversations.find((item) => item.script === "wholesale")!;
    let now = START;
    for (const line of scripts[0]!.lines.slice(0, 2)) {
      state = reduce(state, reply(conversationId, line.reply, now));
      state = run(state, now, 4, ["visitorTyping", "message"]);
      expect(chat(state, conversationId).visitorTyping).not.toBe("");
      state = run(state, now + 4000, 12, ["visitorTyping", "message"]);
      expect(chat(state, conversationId).visitorTyping).toBe("");
      now += 20_000;
    }
    expect(chat(state, conversationId).messages.at(-1)!.text).toBe(scripts[0]!.lines[2]!.text);
    state = reduce(state, reply(conversationId, "Bye", now));
    const { length } = chat(state, conversationId).messages;
    state = run(state, now, 20, ["visitorTyping", "message"]);
    expect(chat(state, conversationId).messages).toHaveLength(length);
  });

  it("never lets more than three visitors wait", () => {
    const state = run(createState(START), START, 400);
    expect(state.conversations.filter((item) => item.script)).toHaveLength(3);
    expect(state.visitors.filter((item) => item.online).length).toBeGreaterThan(3);
  });

  it("accepts a call, and leaves a call to the person in the shop alone", () => {
    const before = createState(START);
    const conversationId = before.conversations[0]!.id;
    let state = run(reduce(before, { type: "call", conversationId, by: "agent", at: START }), START, 4, ["answer", "hangUp"]);
    expect(state.call?.status).toBe("active");
    state = reduce(state, { type: "hangUp", eventId: id(), at: START + 63_000 });
    expect(chat(state, conversationId).messages.at(-1)!.text).toMatch(/^Audio call, 1:0\d$/);
    let [mine, own] = start(before, "Hello");
    mine = reduce(mine, { type: "call", conversationId: own, by: "agent", at: START });
    expect(run(mine, START, 10, ["answer", "hangUp"]).call?.status).toBe("ringing");
    mine = run(mine, START, 32, ["answer", "hangUp"]);
    expect(mine.call).toBeNull();
    expect(chat(mine, own).messages.at(-1)!.text).toBe("Missed audio call");
  });
});

describe("shop and insights", () => {
  it("turns the basket into an order", () => {
    const state = apply(createState(START), { type: "basket", product: "ceramic-candle", quantity: 2 }, { type: "order", number: "4822", at: START });
    expect(state.basket).toEqual([]);
    expect(state.orders[0]).toMatchObject({ number: "4822", total: 68 });
  });

  it("counts chats of the demo together with the sample days", () => {
    const [state, conversationId] = start(createState(START), "Hello", START);
    const history = createHistory(START);
    const today = startOfDay(START);
    const from = addDays(today, -6);
    const records = recordsBetween(state, history, from, today);
    expect(perDay(records, from, today)).toHaveLength(7);
    expect(perDay(records, from, today).reduce((sum, day) => sum + day.chats, 0)).toBe(records.length);
    const before = totals(records);
    const answered = reduce(state, reply(conversationId, "Hi", START + 30_000));
    const after = totals(recordsBetween(answered, history, from, today));
    expect(after.messages).toBe(before.messages + 1);
    expect(createHistory(START)).toEqual(history);
  });

  it("shows no average without data", () => expect(totals([])).toMatchObject({ chats: 0, rating: null, firstResponse: null }));
});
