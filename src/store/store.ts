import { useSyncExternalStore } from "react";
import { createState } from "../data/seed";
import type { State } from "../types";
import { reduce, type Action } from "./reducer";
import { simulate } from "./simulate";

const KEY = "dorver-demo";
const VERSION = 1;
/** Saved data older than this starts again, so the sample chats never look weeks old. */
const MAX_AGE = 12 * 60 * 60 * 1000;

type Packet = { kind: "action"; action: Action } | { kind: "hello" } | { kind: "state"; state: State };

export const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(9)), (byte) => (byte % 36).toString(36)).join("");

function load(): State | null {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "null") as { version: number; state: State } | null;
    if (saved?.version === VERSION && Date.now() - saved.state.startedAt < MAX_AGE) return saved.state;
  } catch { /* Unreadable or blocked storage: start with fresh sample data. */ }
  return null;
}

const saved = load();
let state = saved ?? createState(Date.now());
/** What this window did since it asked the others for their state. Null once it has joined them. */
let early: Action[] | null = [];
const listeners = new Set<() => void>();
const channel = new BroadcastChannel(KEY);
let saveTimer: ReturnType<typeof setTimeout> | undefined;

function save() {
  clearTimeout(saveTimer);
  saveTimer = undefined;
  try {
    localStorage.setItem(KEY, JSON.stringify({ version: VERSION, state }));
  } catch { /* Full or blocked storage: the demo goes on in memory. */ }
}

// Another window may open at any moment: it must find this demo and not start its own.
if (!saved) save();

function set(next: State) {
  state = next;
  saveTimer ??= setTimeout(save, 300);
  for (const listener of listeners) listener();
}

export function dispatch(action: Action) {
  early?.push(action);
  set(reduce(state, action));
  channel.postMessage({ kind: "action", action } satisfies Packet);
}

export const getState = () => state;
export const reset = () => dispatch({ type: "reset", state: createState(Date.now()) });

/** The first answer to our hello is the running demo: take it over and add what happened here in the meantime. */
function receive(other: State) {
  const same = other.startedAt === state.startedAt;
  if (early && (!saved || other.startedAt > state.startedAt || (same && other.revision >= saved.revision))) {
    const own = early;
    early = null;
    set(own.reduce(reduce, other));
  } else if (other.startedAt > state.startedAt || (same && other.revision > state.revision)) set(other);
}

channel.onmessage = ({ data }: MessageEvent<Packet>) => {
  if (data.kind === "action") set(reduce(state, data.action));
  else if (data.kind === "hello") channel.postMessage({ kind: "state", state } satisfies Packet);
  else receive(data.state);
};
channel.postMessage({ kind: "hello" } satisfies Packet);
setTimeout(() => { early = null; }, 2000);
window.addEventListener("pagehide", save);

/** Runs in one visible window at a time: browsers slow down timers of hidden ones. */
export function startSimulation() {
  let release: (() => void) | undefined;
  let waiting: AbortController | undefined;
  const run = () => new Promise<void>((resolve) => {
    const timer = setInterval(() => {
      for (const action of simulate(state, Date.now(), Math.random, newId)) dispatch(action);
    }, 500);
    release = () => { clearInterval(timer); release = undefined; resolve(); };
  });
  const update = () => {
    if (document.visibilityState === "hidden") {
      waiting?.abort();
      waiting = undefined;
      release?.();
    } else if (!waiting) {
      waiting = new AbortController();
      navigator.locks.request(`${KEY}-simulation`, { signal: waiting.signal }, run).catch(() => { /* Hidden before its turn came. */ });
    }
  };
  document.addEventListener("visibilitychange", update);
  update();
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};

export const useDemo = (): State => useSyncExternalStore(subscribe, getState);
