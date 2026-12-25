import { afterEach, beforeEach, expect, test, vi } from "vitest";

type Store = typeof import("../src/store/store");

const saved = new Map<string, string>();
const channels: BroadcastChannel[] = [];
const Channel = globalThis.BroadcastChannel;
const settled = () => new Promise((resolve) => { setTimeout(resolve, 60); });
/** Every import is a window of its own; they share the storage and the channel. */
const openWindow = async (): Promise<Store> => { vi.resetModules(); return import("../src/store/store"); };
const start = (store: Store, id: string) => store.dispatch({ type: "start", id, messageId: `${id}-1`, visitorId: "alex", text: "Hello", at: Date.now() });

beforeEach(() => {
  saved.clear();
  vi.stubGlobal("localStorage", { getItem: (key: string) => saved.get(key) ?? null, setItem: (key: string, value: string) => { saved.set(key, value); } });
  vi.stubGlobal("BroadcastChannel", class extends Channel { constructor(name: string) { super(name); channels.push(this); } });
  vi.stubGlobal("window", { addEventListener: () => undefined });
});
// Close the windows of this test, so they do not answer those of the next one.
afterEach(() => {
  for (const channel of channels.splice(0)) channel.close();
  vi.unstubAllGlobals();
});

test("a window opened right after a change joins the running demo", async () => {
  const shop = await openWindow();
  start(shop, "first");
  const desk = await openWindow();
  await settled();
  shop.dispatch({ type: "call", conversationId: "first", by: "visitor", at: Date.now() });
  await settled();
  expect(desk.getState().call?.conversationId).toBe("first");
  expect(desk.getState()).toEqual(shop.getState());
});

test("changes made while joining are kept in both windows", async () => {
  const shop = await openWindow();
  start(shop, "first");
  const desk = await openWindow();
  desk.dispatch({ type: "widget", patch: { name: "Candle desk" } });
  await settled();
  for (const store of [shop, desk]) {
    expect(store.getState().widget.name).toBe("Candle desk");
    expect(store.getState().conversations.some((item) => item.id === "first")).toBe(true);
  }
});

test("without shared storage a later window still joins", async () => {
  const shop = await openWindow();
  start(shop, "first");
  saved.clear();
  const desk = await openWindow();
  await settled();
  expect(desk.getState()).toEqual(shop.getState());
});

test("a reset reaches every window", async () => {
  const shop = await openWindow();
  const desk = await openWindow();
  start(shop, "first");
  await settled();
  desk.reset();
  await settled();
  expect(shop.getState().conversations.some((item) => item.id === "first")).toBe(false);
  expect(shop.getState()).toEqual(desk.getState());
});
