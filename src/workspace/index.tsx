import { useEffect, useRef, useState } from "react";
import { Activity, BarChart2, BookOpen, BookUser, Bot, Building2, Inbox as InboxIcon, Menu as MenuIcon, Phone, PhoneOff, Settings2, UsersRound, X } from "lucide-react";
import { Link, Navigate, NavLink, Route, Routes, useLocation, useNavigate } from "react-router";
import { asset } from "../data/shop";
import { ME } from "../data/seed";
import { dispatch, newId, useDemo } from "../store/store";
import { Avatar, IconButton } from "../ui";
import { AiAssistant } from "./ai-assistant";
import { Contacts } from "./contacts";
import { Departments } from "./departments";
import { Inbox } from "./inbox";
import { conversationPath, inView, unreadCount, views } from "./inbox/lib";
import { Insights } from "./insights";
import { LiveView } from "./live-view";
import { SavedReplies } from "./saved-replies";
import { Team } from "./team";
import { WidgetSetup } from "./widget-setup";
import "./workspace.css";

const pages = [
  { to: "contacts", label: "Contacts", icon: BookUser },
  { to: "live-view", label: "Live view", icon: Activity },
  { to: "insights", label: "Insights", icon: BarChart2 },
  { to: "saved-replies", label: "Saved replies", icon: BookOpen },
  { to: "departments", label: "Departments", icon: Building2 },
  { to: "team", label: "Team", icon: UsersRound },
  { to: "widget-setup", label: "Widget setup", icon: Settings2 },
  { to: "ai-assistant", label: "AI assistant", icon: Bot },
];

function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const state = useDemo();
  const { pathname, state: from } = useLocation();
  const view = pathname.split("/view/")[1] ?? (from as { view?: string } | null)?.view ?? "all";
  const root = useRef<HTMLElement>(null);
  const me = state.members.find((member) => member.id === ME)!;
  const unread = state.conversations.filter((item) => inView(item, "all") && unreadCount(item)).length;
  useEffect(() => { if (open) root.current?.querySelector<HTMLElement>("button, a")?.focus(); }, [open]);
  return (
    <>
      {open && <div className="backdrop" onClick={onClose} />}
      <aside
        className={`sidebar${open ? " open" : ""}`} ref={root} aria-label="Workspace"
        onKeyDown={(event) => { if (event.key === "Escape") onClose(); }}
      >
        <div className="sidebar-head">
          <img className="light-only" src={asset("dorver-logo.svg")} alt="" width="24" height="26" />
          <img className="dark-only" src={asset("dorver-logo-dark-background.svg")} alt="" width="24" height="26" />
          <b className="ellipsis">North &amp; Pine</b>
          <span className="spacer" />
          <IconButton className="drawer-only" label="Close menu" side="end" onClick={onClose}><X size={18} /></IconButton>
        </div>
        <nav aria-label="Workspace pages" onClick={(event) => { if ((event.target as Element).closest("a")) onClose(); }}>
          <Link className="nav-link" to="/workspace/inbox" aria-current={pathname.startsWith("/workspace/inbox") ? "true" : undefined}>
            <InboxIcon size={18} aria-hidden="true" />Inbox{unread > 0 && <span className="count" aria-label={`${unread} unread`}>{unread}</span>}
          </Link>
          <div className="nav-views">
            {views.map((item) => (
              <Link key={item.key} className="nav-link" to={item.key === "all" ? "/workspace/inbox" : `/workspace/inbox/view/${item.key}`} aria-current={pathname.startsWith("/workspace/inbox") && item.key === view ? "page" : undefined}>{item.label}</Link>
            ))}
          </div>
          {pages.map(({ to, label, icon: Icon }) => <NavLink key={to} className="nav-link" to={`/workspace/${to}`}><Icon size={18} aria-hidden="true" />{label}</NavLink>)}
        </nav>
        <label className="me">
          <Avatar name={me.name} size={36} online={me.available} />
          <span><b>{me.name}</b><small>{me.available ? "Online" : "Away"}</small></span>
          <input className="switch" type="checkbox" role="switch" aria-label="Online" checked={me.available} onChange={() => dispatch({ type: "member", id: ME, patch: { available: !me.available } })} />
        </label>
      </aside>
    </>
  );
}

function IncomingCall() {
  const { call, conversations, visitors } = useDemo();
  const navigate = useNavigate();
  if (call?.status !== "ringing" || call.by !== "visitor") return null;
  const conversation = conversations.find((item) => item.id === call.conversationId);
  const name = visitors.find((visitor) => visitor.id === conversation?.visitorId)?.name ?? "Visitor";
  return (
    <div className="incoming" role="alertdialog" aria-label={`Incoming call from ${name}`}>
      <Avatar name={name} size={44} />
      <div><b>{name}</b><span className="muted">Sample call</span></div>
      <IconButton className="hang-up" label="Decline" onClick={() => dispatch({ type: "hangUp", eventId: newId(), at: Date.now() })}><PhoneOff size={18} /></IconButton>
      <IconButton
        className="answer" label="Answer" side="end"
        onClick={() => {
          const at = Date.now();
          dispatch({ type: "answer", at });
          if (conversation && !conversation.agentId) dispatch({ type: "assign", conversationId: conversation.id, agentId: ME, eventId: newId(), at });
          void navigate(conversationPath(call.conversationId));
        }}
      ><Phone size={18} /></IconButton>
    </div>
  );
}

export default function Workspace() {
  const [menu, setMenu] = useState(false);
  const { pathname } = useLocation();
  return (
    <div className="workspace">
      <Sidebar open={menu} onClose={() => setMenu(false)} />
      <div className="content">
        <div className="mobile-bar">
          <IconButton label="Open menu" side="start" onClick={() => setMenu(true)}><MenuIcon size={20} /></IconButton>
          <b>North &amp; Pine</b>
        </div>
        <main className={pathname.startsWith("/workspace/inbox") || pathname.startsWith("/workspace/live-view") ? undefined : "sheet"}>
          <Routes>
            <Route path="inbox" element={<Inbox />} />
            <Route path="inbox/view/:view" element={<Inbox />} />
            <Route path="inbox/:slug" element={<Inbox />} />
            <Route path="contacts" element={<Contacts />} />
            <Route path="contacts/:slug" element={<Contacts />} />
            <Route path="live-view" element={<LiveView />} />
            <Route path="insights" element={<Insights />} />
            <Route path="saved-replies" element={<SavedReplies />} />
            <Route path="departments" element={<Departments />} />
            <Route path="team" element={<Team />} />
            <Route path="widget-setup" element={<WidgetSetup />} />
            <Route path="ai-assistant" element={<AiAssistant />} />
            <Route path="*" element={<Navigate to="/workspace/inbox" replace />} />
          </Routes>
        </main>
      </div>
      <IncomingCall />
    </div>
  );
}
