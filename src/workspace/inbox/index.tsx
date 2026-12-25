import { useState } from "react";
import { Check, Search } from "lucide-react";
import { Link, Navigate, useLocation, useParams } from "react-router";
import { ME } from "../../data/seed";
import { lastPublicMessage } from "../../store/ai";
import { useDemo } from "../../store/store";
import type { Conversation, Department, Member, Visitor } from "../../types";
import { Avatar } from "../../ui";
import { ago, useNow } from "../../ui/format";
import { conversationPath, inView, isView, lastActivity, unreadCount, views, type View } from "./lib";
import { Thread } from "./thread";
import "./inbox.css";

function Row({ conversation, visitor, department, agent, view, current, now }: { conversation: Conversation; visitor: Visitor; department?: Department; agent?: Member; view: View; current: boolean; now: number }) {
  const last = lastPublicMessage(conversation);
  const unread = unreadCount(conversation);
  const text = last ? last.from === "visitor" ? last.translation ?? last.text : last.text : "";
  const fresh = !conversation.messages.some((message) => message.from === "agent" || message.from === "ai");
  return (
    <li>
      <Link className={`chat-row${unread ? " unread" : ""}`} to={conversationPath(conversation.id)} state={{ view }} aria-current={current ? "true" : undefined}>
        <Avatar name={visitor.name} size={44} online={visitor.online} country={visitor.country} />
        <span className="chat-row-body">
          <span className="row-between"><b className="ellipsis">{visitor.name}</b><time>{ago(lastActivity(conversation), now)}</time></span>
          <span className="row-between">
            <span className="ellipsis muted">
              {conversation.visitorTyping ? <i>Typing…</i> : `${last?.from === "agent" ? last.agentId === ME ? "You: " : "" : last?.from === "ai" ? "AI: " : ""}${text || "Picture"}`}
            </span>
            {unread > 0 && <span className="count" aria-label={`${unread} unread`}>{unread}</span>}
          </span>
          <span className="chat-row-meta">
            <span className="department-dot" style={{ background: department?.color }} />{department?.name}
            {conversation.priority === "high" && <span className="chip danger">High</span>}
            {fresh && !conversation.missed && conversation.status === "open" && <span className="chip warning">New</span>}
            {conversation.missed && <span className="chip danger">Missed</span>}
            {conversation.ai && <span className="chip">AI agent</span>}
            <span className="spacer" />
            {conversation.status === "resolved" ? <span className="done"><Check size={12} strokeWidth={3} aria-label="Resolved" /></span> : agent && <span title={agent.name}><Avatar name={agent.name} size={20} /></span>}
          </span>
        </span>
      </Link>
    </li>
  );
}

export function Inbox() {
  const state = useDemo();
  const { slug, view: viewParam } = useParams();
  const location = useLocation();
  const now = useNow(10_000);
  const [query, setQuery] = useState("");
  const [department, setDepartment] = useState("");
  const [sort, setSort] = useState("newest");
  const fromState = (location.state as { view?: string } | null)?.view;
  const view: View = isView(viewParam) ? viewParam : isView(fromState) ? fromState : "all";
  const conversation = state.conversations.find((item) => item.id === slug);
  const visitorOf = (item: Conversation) => state.visitors.find((visitor) => visitor.id === item.visitorId)!;
  const search = query.trim().toLowerCase();
  const list = state.conversations
    .filter((item) => (inView(item, view) || item.id === slug) && (!department || item.departmentId === department))
    .filter((item) => !search || [visitorOf(item).name, visitorOf(item).email, ...item.tags, ...item.messages.flatMap((message) => [message.text, message.translation ?? ""])].some((text) => text.toLowerCase().includes(search)))
    .sort((one, two) => (sort === "newest" ? lastActivity(two) - lastActivity(one) : lastActivity(one) - lastActivity(two)));
  if ((slug && !conversation) || (viewParam && !isView(viewParam))) return <Navigate to="/workspace/inbox" replace />;
  // With room for both, a chat is always open beside the list: one of your own if there is one.
  const first = !slug && !search && !department && window.innerWidth > 860 ? list.find((item) => item.agentId === ME && !unreadCount(item)) ?? list[0] : undefined;
  if (first) return <Navigate to={conversationPath(first.id)} state={{ view }} replace />;

  return (
    <div className={`inbox${conversation ? " has-chat" : ""}`}>
      <section className="chat-list" aria-label="Conversations">
        <div className="chat-list-head">
          <h1>{view === "all" ? "Inbox" : views.find((item) => item.key === view)!.label}</h1>
          <div className="search"><Search size={18} aria-hidden="true" /><input className="input" type="search" placeholder="Search" aria-label="Search conversations" maxLength={100} value={query} onChange={(event) => setQuery(event.target.value)} /></div>
          <div className="chat-filters">
            <select className="input" aria-label="Department" value={department} onChange={(event) => setDepartment(event.target.value)}>
              <option value="">All departments</option>
              {state.departments.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
            <select className="input" aria-label="Sort by" value={sort} onChange={(event) => setSort(event.target.value)}>
              <option value="newest">Newest first</option><option value="oldest">Oldest first</option>
            </select>
          </div>
        </div>
        {list.length ? (
          <ul>{list.map((item) => (
            <Row key={item.id} conversation={item} visitor={visitorOf(item)} department={state.departments.find(({ id }) => id === item.departmentId)} agent={state.members.find(({ id }) => id === item.agentId)} view={view} current={item.id === slug} now={now} />
          ))}</ul>
        ) : <p className="empty">No conversations</p>}
      </section>
      {conversation ? <Thread key={conversation.id} conversation={conversation} visitor={visitorOf(conversation)} view={view} /> : <p className="empty no-chat">Select a conversation</p>}
    </div>
  );
}
