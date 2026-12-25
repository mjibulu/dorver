import { useMemo, useState } from "react";
import { CircleCheck, Clock, MessagesSquare, PhoneMissed, Send, Star, Timer } from "lucide-react";
import { addDays, createHistory, perDay, recordsBetween, startOfDay, totals, type ChatRecord } from "../store/insights";
import { useDemo } from "../store/store";
import { Avatar } from "../ui";
import { date, duration } from "../ui/format";
import "./insights.css";

const ranges = [{ days: 7, label: "7 days" }, { days: 14, label: "14 days" }, { days: 30, label: "30 days" }];
const rating = (value: number | null) => (value === null ? "–" : `${value.toFixed(1)} / 5`);

function Chart({ days }: { days: { day: number; chats: number }[] }) {
  const highest = Math.max(1, ...days.map((day) => day.chats));
  const every = Math.ceil(days.length / 7);
  return (
    <ul className="chart" aria-label="Conversations per day">
      {days.map(({ day, chats }, index) => (
        <li key={day} tabIndex={0} aria-label={`${date(day)}: ${chats}`}>
          <span className="chart-tip" aria-hidden="true"><b>{chats}</b> {date(day)}</span>
          <span className="chart-space"><i style={{ height: `${(chats / highest) * 100}%` }} /></span>
          <small>{(days.length - 1 - index) % every === 0 ? new Date(day).toLocaleDateString("en", { day: "numeric", month: "short" }) : "\u00a0"}</small>
        </li>
      ))}
    </ul>
  );
}

function Report({ title, rows }: { title: string; rows: { id: string; name: string; color?: string; records: ChatRecord[] }[] }) {
  return (
    <section className="panel table-panel" tabIndex={0} aria-label={title}>
      <h2>{title}</h2>
      <table>
        <thead><tr><th>Name</th><th className="number">Chats</th><th className="number">Resolved</th><th className="number">First response</th><th className="number">Resolution</th><th className="number">Rating</th></tr></thead>
        <tbody>
          {rows.map(({ id, name, color, records }) => {
            const sum = totals(records);
            return <tr key={id}><td><span className="person">{color ? <span className="department-dot" style={{ background: color }} /> : <Avatar name={name} size={32} />}{name}</span></td><td className="number">{sum.chats}</td><td className="number">{sum.resolved}</td><td className="number">{duration(sum.firstResponse)}</td><td className="number">{duration(sum.resolution)}</td><td className="number">{rating(sum.rating)}</td></tr>;
          })}
        </tbody>
      </table>
    </section>
  );
}

export function Insights() {
  const state = useDemo();
  const history = useMemo(() => createHistory(state.startedAt), [state.startedAt]);
  const [days, setDays] = useState(14);
  const [department, setDepartment] = useState("");
  const to = startOfDay(Date.now());
  const from = addDays(to, 1 - days);
  const all = recordsBetween(state, history, from, to);
  const records = department ? all.filter((record) => record.departmentId === department) : all;
  const sum = totals(records);
  const cards = [
    [MessagesSquare, "Conversations", sum.chats], [CircleCheck, "Resolved", sum.resolved], [PhoneMissed, "Missed", sum.missed], [Send, "Messages", sum.messages],
    [Clock, "First response", duration(sum.firstResponse)], [Timer, "Resolution time", duration(sum.resolution)], [Star, "Rating", rating(sum.rating)],
  ] as const;
  return (
    <div className="page">
      <header className="page-head"><h1>Insights</h1><span className="chip">Sample data</span><span className="spacer" />
        <select className="input auto" aria-label="Department" value={department} onChange={(event) => setDepartment(event.target.value)}>
          <option value="">All departments</option>{state.departments.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
        <select className="input auto" aria-label="Period" value={days} onChange={(event) => setDays(Number(event.target.value))}>
          {ranges.map((range) => <option key={range.days} value={range.days}>{range.label}</option>)}
        </select>
      </header>
      <dl className="cards">{cards.map(([Icon, label, value]) => <div key={label}><dt><Icon size={16} aria-hidden="true" />{label}</dt><dd>{value}</dd></div>)}</dl>
      <section className="panel"><h2>Conversations per day</h2><Chart days={perDay(records, from, to)} /></section>
      {!department && <Report title="Departments" rows={state.departments.map((item) => ({ ...item, records: all.filter((record) => record.departmentId === item.id) }))} />}
      <Report title="Agents" rows={state.members.map((item) => ({ ...item, records: records.filter((record) => record.agentId === item.id) }))} />
    </div>
  );
}
