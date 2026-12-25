import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  ArrowRightLeft, Bot, Check, CheckCheck, ChevronDown, ChevronLeft, CircleCheck, FileText, Flag, Info, Languages, Mic, MicOff, MonitorUp,
  MoreHorizontal, Phone, PhoneOff, RotateCcw, ShieldAlert, Trash2, UserRound, X,
} from "lucide-react";
import { useNavigate } from "react-router";
import { languageNames } from "../../data/scripts";
import { ME } from "../../data/seed";
import { ShopScreen } from "../../shop/screen";
import { summarise } from "../../store/ai";
import { dispatch, newId, useDemo } from "../../store/store";
import type { Conversation, Message, Visitor } from "../../types";
import { Avatar, Confirm, IconButton, Menu, useToast } from "../../ui";
import { clock, date, timer, useNow } from "../../ui/format";
import { VisitorDetails } from "../visitor-details";
import { Composer } from "./composer";
import type { View } from "./lib";

function Bubble({ message, visitor, seen, last, grouped }: { message: Message; visitor: Visitor; seen: boolean; last: boolean; grouped: boolean }) {
  const { members } = useDemo();
  if (message.from === "system") return <p className="event"><span>{message.text}</span></p>;
  const mine = message.from !== "visitor";
  const author = message.from === "ai" ? "AI agent" : mine ? members.find((member) => member.id === message.agentId)?.name ?? "Agent" : visitor.name;
  return (
    <article className={`bubble-row${mine ? " mine" : ""}${message.note ? " note" : ""}${grouped ? " grouped" : ""}`} aria-label={`${message.note ? "Note by " : ""}${author}, ${clock(message.at)}`}>
      {message.from === "ai" ? <span className="avatar ai"><Bot size={18} aria-hidden="true" /></span> : <Avatar name={author} size={32} />}
      <div className="bubble-body">
        {message.image && <img src={message.image} alt="Picture from the visitor" />}
        {message.text && (
          <div className="bubble" title={clock(message.at)}>
            <p>{message.text}</p>
            {message.translation && <div className="translation"><small><Languages size={13} aria-hidden="true" />Sample translation</small><p>{message.translation}</p></div>}
          </div>
        )}
        <small className="muted">
          {message.note ? "Internal note" : message.from === "ai" ? "AI agent" : null}
          {mine && !message.note && last && <>{message.from === "ai" && " · "}{seen ? <CheckCheck size={14} aria-hidden="true" /> : <Check size={14} aria-hidden="true" />}{seen ? "Seen" : "Sent"}</>}
        </small>
      </div>
    </article>
  );
}

function CallBar({ conversation, visitor }: { conversation: Conversation; visitor: Visitor }) {
  const { call } = useDemo();
  const now = useNow();
  const [muted, setMuted] = useState(false);
  if (call?.conversationId !== conversation.id || (call.status === "ringing" && call.by === "visitor")) return null;
  return (
    <div className="call-bar" role="region" aria-label="Audio call">
      <Phone size={18} aria-hidden="true" />
      <span className="ellipsis"><b>{visitor.name}</b> {call.status === "active" ? timer(now - call.at) : "Calling…"}</span>
      <span className="chip">Sample call</span>
      <span className="spacer" />
      {call.status === "active" && <IconButton label={muted ? "Unmute" : "Mute"} aria-pressed={muted} onClick={() => setMuted(!muted)}>{muted ? <MicOff size={18} /> : <Mic size={18} />}</IconButton>}
      <IconButton className="hang-up" label="End call" side="end" onClick={() => dispatch({ type: "hangUp", eventId: newId(), at: Date.now() })}><PhoneOff size={18} /></IconButton>
    </div>
  );
}

function ScreenShare({ conversation, visitor, onStop }: { conversation: Conversation; visitor: Visitor; onStop: () => void }) {
  if (conversation.share === "none") return null;
  return (
    <section className="share" aria-label="Screen sharing">
      <div className="row-between">
        <span className="ellipsis"><MonitorUp size={16} aria-hidden="true" /> {conversation.share === "requested" ? `Waiting for ${visitor.name}` : `${visitor.name}'s screen`}</span>
        <IconButton label={conversation.share === "requested" ? "Cancel request" : "Stop screen sharing"} side="end" onClick={onStop}><X size={18} /></IconButton>
      </div>
      {conversation.share === "active" && <ShopScreen path={visitor.pages[0]?.path ?? "/"} visitor={visitor} />}
    </section>
  );
}

export function Thread({ conversation, visitor, view }: { conversation: Conversation; visitor: Visitor; view: View }) {
  const { members, departments, call } = useDemo();
  const navigate = useNavigate();
  const toast = useToast();
  const log = useRef<HTMLDivElement>(null);
  const [details, setDetails] = useState(() => window.innerWidth >= 1400);
  const [summary, setSummary] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const conversationId = conversation.id;
  const lastId = conversation.messages.at(-1)?.id;
  const lastReply = conversation.messages.findLast((message) => message.from !== "system" && !message.note && message.from !== "visitor");
  const agent = members.find((member) => member.id === conversation.agentId);
  const department = departments.find((item) => item.id === conversation.departmentId);
  const resolved = conversation.status === "resolved";
  const canAnswer = members.find((member) => member.id === ME)?.access === "Read and reply";
  const back = view === "all" ? "/workspace/inbox" : `/workspace/inbox/view/${view}`;

  useEffect(() => {
    if (document.visibilityState === "visible") dispatch({ type: "read", conversationId, by: "agent", at: Date.now() });
  }, [conversationId, lastId]);
  useLayoutEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight }); }, [conversationId, lastId, conversation.visitorTyping, conversation.share, summary]);

  const event = () => ({ conversationId, eventId: newId(), at: Date.now() });
  const setStatus = () => {
    dispatch({ type: "status", status: resolved ? "open" : "resolved", ...event() });
    toast(resolved ? "Conversation reopened" : "Conversation resolved");
  };

  return (
    <>
      <section className="thread" aria-label={`Conversation with ${visitor.name}`}>
        <header className="thread-head">
          <IconButton className="back" label="Back" side="start" onClick={() => void navigate(back)}><ChevronLeft size={20} /></IconButton>
          <Avatar name={visitor.name} size={40} online={visitor.online} country={visitor.country} />
          <div className="thread-title">
            <h2 className="ellipsis">{visitor.name}</h2>
            <span className="muted ellipsis">{department?.name}{visitor.language !== "en" && ` · ${languageNames[visitor.language]}`}</span>
          </div>
          <Menu label="Assign" className="btn assign" trigger={<><UserRound size={16} aria-hidden="true" /><span className="ellipsis">{agent?.name ?? "Unassigned"}</span><ChevronDown size={14} aria-hidden="true" /></>}>
            {members.filter((member) => member.access === "Read and reply").map((member) => (
              <button type="button" key={member.id} onClick={() => dispatch({ type: "assign", agentId: member.id, ...event() })}>
                <Avatar name={member.name} size={24} online={member.available} />{member.name}{member.id === ME && " (you)"}{member.id === agent?.id && <Check size={16} aria-label="Assigned" />}
              </button>
            ))}
            {agent && <button type="button" onClick={() => dispatch({ type: "assign", agentId: null, ...event() })}><X size={16} aria-hidden="true" />Unassign</button>}
          </Menu>
          <Menu label="Transfer" trigger={<ArrowRightLeft size={18} />}>
            {departments.filter((item) => item.id !== conversation.departmentId).map((item) => (
              <button type="button" key={item.id} onClick={() => { dispatch({ type: "transfer", departmentId: item.id, ...event() }); toast(`Transferred to ${item.name}`); }}>
                <span className="department-dot" style={{ background: item.color }} />{item.name}
              </button>
            ))}
          </Menu>
          {!resolved && <IconButton className="wide-only" label="Audio call" disabled={Boolean(call) || !visitor.online} onClick={() => dispatch({ type: "call", conversationId, by: "agent", at: Date.now() })}><Phone size={18} /></IconButton>}
          <Menu label="More actions" side="end" trigger={<MoreHorizontal size={18} />}>
            <button type="button" onClick={() => setSummary(!summary)}><FileText size={16} aria-hidden="true" />{summary ? "Hide summary" : "Summarise"}</button>
            {!resolved && <button type="button" className="narrow-only" onClick={() => { if (!call && visitor.online) dispatch({ type: "call", conversationId, by: "agent", at: Date.now() }); }}><Phone size={16} aria-hidden="true" />Audio call</button>}
            {!resolved && conversation.share === "none" && visitor.online && <button type="button" onClick={() => dispatch({ type: "share", share: "requested", ...event() })}><MonitorUp size={16} aria-hidden="true" />Request screen sharing</button>}
            <button type="button" onClick={() => dispatch({ type: "priority", conversationId, priority: conversation.priority === "high" ? "normal" : "high" })}>
              <Flag size={16} aria-hidden="true" />{conversation.priority === "high" ? "Remove high priority" : "Set high priority"}
            </button>
            <button type="button" onClick={() => { dispatch({ type: "spam", conversationId, spam: !conversation.spam }); toast(conversation.spam ? "Moved to inbox" : "Moved to spam"); }}>
              <ShieldAlert size={16} aria-hidden="true" />{conversation.spam ? "Not spam" : "Mark as spam"}
            </button>
            <button type="button" className="danger" onClick={() => setDeleting(true)}><Trash2 size={16} aria-hidden="true" />Delete</button>
          </Menu>
          <IconButton label="Visitor details" side="end" aria-pressed={details} onClick={() => setDetails(!details)}><Info size={18} /></IconButton>
          <button type="button" className={`btn${resolved ? "" : " success"} resolve`} onClick={setStatus} aria-label={resolved ? "Reopen" : "Resolve"}>
            {resolved ? <RotateCcw size={16} aria-hidden="true" /> : <CircleCheck size={16} aria-hidden="true" />}<span>{resolved ? "Reopen" : "Resolve"}</span>
          </button>
        </header>
        <CallBar conversation={conversation} visitor={visitor} />
        <ScreenShare conversation={conversation} visitor={visitor} onStop={() => dispatch({ type: "share", share: "none", ...event() })} />
        {summary && (
          <section className="summary" aria-label="Summary">
            <div className="row-between"><b>Summary <span className="chip">Sample AI</span></b><IconButton label="Hide summary" side="end" onClick={() => setSummary(false)}><X size={16} /></IconButton></div>
            {summarise(conversation, visitor.name).map((line, index) => <p key={index}>{line}</p>)}
          </section>
        )}
        <div className="messages" ref={log} role="log" aria-label="Messages" tabIndex={0}>
          <p className="day"><span>{date(conversation.createdAt)}</span></p>
          {conversation.messages.map((message, index, all) => (
            <Bubble
              key={message.id} message={message} grouped={all[index + 1]?.from === message.from && all[index + 1]?.agentId === message.agentId && !all[index + 1]?.note === !message.note}
              visitor={visitor} seen={conversation.visitorReadAt >= message.at} last={message.id === lastReply?.id}
            />
          ))}
          {conversation.visitorTyping && (
            <div className="bubble-row typing"><Avatar name={visitor.name} size={32} /><div className="bubble-body"><p className="bubble">{conversation.visitorTyping}</p><small className="muted">Typing, not sent yet</small></div></div>
          )}
          {conversation.rating && <p className="event"><span>Rated {conversation.rating} of 5</span></p>}
        </div>
        {canAnswer && !resolved && !conversation.spam && <Composer conversation={conversation} visitor={visitor} />}
      </section>
      {details && <VisitorDetails visitor={visitor} conversation={conversation} onClose={() => setDetails(false)} />}
      {deleting && (
        <Confirm
          title="Delete conversation?" text={`This deletes all messages with ${visitor.name} in this conversation.`} action="Delete" onClose={() => setDeleting(false)}
          onConfirm={() => {
            dispatch({ type: "delete", conversationId });
            void navigate(back);
            toast("Conversation deleted", () => dispatch({ type: "restore", conversation }));
          }}
        />
      )}
    </>
  );
}
