import type { Conversation, State } from "../types";
import { publicMessages } from "./ai";

const DAY = 86_400_000;

export interface ChatRecord {
  at: number;
  departmentId: string;
  agentId: string | null;
  firstResponse: number | null;
  resolution: number | null;
  rating: number | null;
  missed: boolean;
  messages: number;
}

/** A small repeatable generator: the same day always gets the same figures. */
function generator(seed: number) {
  let value = seed;
  return () => {
    value = (value + 0x6d2b79f5) | 0;
    let mixed = Math.imul(value ^ (value >>> 15), 1 | value);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4_294_967_296;
  };
}

export const startOfDay = (time: number) => new Date(time).setHours(0, 0, 0, 0);

/** Calendar days, so a clock change does not shift the result. */
export function addDays(day: number, days: number): number {
  const date = new Date(day);
  date.setDate(date.getDate() + days);
  return date.getTime();
}

const TEAM: Record<string, string[]> = { support: ["omar", "omar", "sarah", "lena"], sales: ["lena", "lena", "sarah"], billing: ["tom", "tom", "sarah"] };

/** Sample chats of the 30 days before the demo started. */
export function createHistory(startedAt: number): ChatRecord[] {
  const records: ChatRecord[] = [];
  const today = startOfDay(startedAt);
  for (let back = 30; back >= 1; back--) {
    const day = addDays(today, -back);
    const random = generator(Math.round(day / DAY));
    const weekend = [0, 6].includes(new Date(day).getDay());
    const count = Math.round((weekend ? 9 : 20) + random() * 10 + (30 - back) / 5);
    for (let index = 0; index < count; index++) {
      const pick = random();
      const departmentId = pick < 0.55 ? "support" : pick < 0.82 ? "sales" : "billing";
      const team = TEAM[departmentId]!;
      const missed = random() < 0.05;
      records.push({
        at: day + (8 + random() * 11) * 3_600_000,
        departmentId,
        agentId: missed ? null : team[Math.floor(random() * team.length)]!,
        firstResponse: missed ? null : Math.round(14 + random() ** 2 * 170),
        resolution: missed ? null : Math.round(180 + random() ** 2 * 2400),
        rating: missed || random() > 0.45 ? null : random() < 0.72 ? 5 : random() < 0.75 ? 4 : 3,
        missed,
        messages: missed ? 1 : 4 + Math.floor(random() * 12),
      });
    }
  }
  return records;
}

export function toRecord(conversation: Conversation): ChatRecord {
  const messages = publicMessages(conversation);
  const asked = messages.find((message) => message.from === "visitor");
  const answer = asked && messages.find((message) => message.from !== "visitor" && message.at >= asked.at);
  return {
    at: conversation.createdAt,
    departmentId: conversation.departmentId,
    agentId: conversation.agentId,
    firstResponse: asked && answer ? (answer.at - asked.at) / 1000 : null,
    resolution: conversation.resolvedAt ? (conversation.resolvedAt - conversation.createdAt) / 1000 : null,
    rating: conversation.rating,
    missed: conversation.missed,
    messages: messages.length,
  };
}

const average = (values: (number | null)[]) => {
  const known = values.filter((value) => value !== null);
  return known.length ? known.reduce((sum, value) => sum + value, 0) / known.length : null;
};

export function totals(records: ChatRecord[]) {
  return {
    chats: records.length,
    resolved: records.filter((record) => record.resolution !== null).length,
    missed: records.filter((record) => record.missed).length,
    messages: records.reduce((sum, record) => sum + record.messages, 0),
    firstResponse: average(records.map((record) => record.firstResponse)),
    resolution: average(records.map((record) => record.resolution)),
    rating: average(records.map((record) => record.rating)),
  };
}

/** Sample history and the chats of this demo between two days, both included. */
export function recordsBetween(state: State, history: ChatRecord[], from: number, to: number): ChatRecord[] {
  const end = addDays(to, 1);
  return [...history, ...state.conversations.filter((conversation) => !conversation.spam).map(toRecord)]
    .filter((record) => record.at >= from && record.at < end);
}

export function perDay(records: ChatRecord[], from: number, to: number) {
  const days: { day: number; chats: number }[] = [];
  for (let day = from; day <= to; day = addDays(day, 1)) {
    const end = addDays(day, 1);
    days.push({ day, chats: records.filter((record) => record.at >= day && record.at < end).length });
  }
  return days;
}
