import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { ChevronLeft, ChevronRight, CircleCheck, Mic, MicOff, MessageCircle, MonitorUp, Paperclip, Phone, PhoneOff, SendHorizontal, Star, X } from "lucide-react";
import { samples } from "../data/scripts";
import { lastPublicMessage } from "../store/ai";
import { YOU } from "../store/simulate";
import { dispatch, newId, useDemo } from "../store/store";
import type { Conversation, WidgetSettings } from "../types";
import { Avatar, Dots, IconButton, readPicture, textOn, useToast } from "../ui";
import { ago, timer, useNow } from "../ui/format";
import "./widget.css";

const MAX_LENGTH = 500;
const EVENTS_SHOWN = /^(Conversation|Audio call|Missed|Screen sharing|Handed)/;

function Intro({ settings, online, agents, back, onClose }: { settings: WidgetSettings; online: boolean; agents: string[]; back?: () => void; onClose?: () => void }) {
  return (
    <div className="w-head">
      <div className="w-head-row">
        {back ? <IconButton label="Back" side="start" onClick={back}><ChevronLeft size={20} /></IconButton> : <span className="w-gap" />}
        {settings.logo ? <img className="w-logo" src={settings.logo} alt="" /> : (
          <span className="w-stack">{agents.slice(0, 3).map((name) => <Avatar key={name} name={name} size={32} />)}</span>
        )}
        {onClose ? <IconButton label="Close chat" side="end" onClick={onClose}><X size={20} /></IconButton> : <span className="w-gap" />}
      </div>
      <p className="w-name">{settings.name}</p>
      <p className="w-online"><i className={online ? "on" : ""} />{online ? "Online" : "Away"}</p>
    </div>
  );
}

/** The first screen, also used as the preview in Widget setup. */
export function WidgetHome({ settings, online, agents, conversation, onStart, onOpen, onClose }: {
  settings: WidgetSettings; online: boolean; agents: string[]; conversation?: Conversation; onStart?: (text?: string) => void; onOpen?: () => void; onClose?: () => void;
}) {
  const now = useNow(30_000);
  return (
    <>
      <Intro settings={settings} online={online} agents={agents} onClose={onClose} />
      <div className="w-home">
        <p className="w-bubble">{settings.welcome}</p>
        <button type="button" className="w-primary" onClick={() => onStart?.()}><MessageCircle size={18} aria-hidden="true" />Start a conversation</button>
        {conversation && (
          <button type="button" className="w-recent" onClick={onOpen}>
            <span><b className="ellipsis">{lastPublicMessage(conversation)?.text || "Picture"}</b>
              <small>{conversation.status === "resolved" ? "Resolved" : "Open"} · {ago(lastPublicMessage(conversation)?.at ?? conversation.createdAt, now)}</small></span>
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        )}
        <div className="w-samples">
          {samples.map((sample) => <button type="button" key={sample.label} onClick={() => onStart?.(sample.text)}>{sample.label}</button>)}
        </div>
      </div>
    </>
  );
}

function Rating({ conversation }: { conversation: Conversation }) {
  if (conversation.rating) {
    return <p className="w-event" role="status">{Array.from({ length: conversation.rating }, (_, index) => <Star key={index} size={14} fill="currentColor" aria-hidden="true" />)}Thanks for your rating</p>;
  }
  return (
    <div className="w-card" role="group" aria-label="Rate the conversation">
      <b>How was the conversation?</b>
      <div className="w-stars">
        {[1, 2, 3, 4, 5].map((rating) => (
          <button key={rating} type="button" aria-label={`${rating} of 5`} onClick={() => dispatch({ type: "rate", conversationId: conversation.id, rating })}><Star size={24} /></button>
        ))}
      </div>
    </div>
  );
}

function CallPanel({ conversation }: { conversation: Conversation }) {
  const { call, members } = useDemo();
  const now = useNow();
  const [muted, setMuted] = useState(false);
  if (call?.conversationId !== conversation.id) return null;
  const agent = members.find((member) => member.id === conversation.agentId)?.name ?? "Support";
  const hangUp = () => dispatch({ type: "hangUp", eventId: newId(), at: Date.now() });
  const incoming = call.status === "ringing" && call.by === "agent";
  return (
    <div className="w-call" role="region" aria-label="Audio call">
      <div><b>{agent}</b><span>{call.status === "active" ? timer(now - call.at) : incoming ? "Incoming call" : "Calling…"} · Sample call</span></div>
      {incoming && <IconButton className="answer" label="Answer" onClick={() => dispatch({ type: "answer", at: Date.now() })}><Phone size={18} /></IconButton>}
      {call.status === "active" && <IconButton label={muted ? "Unmute" : "Mute"} aria-pressed={muted} onClick={() => setMuted(!muted)}>{muted ? <MicOff size={18} /> : <Mic size={18} />}</IconButton>}
      <IconButton className="hang-up" label={incoming ? "Decline" : "End call"} side="end" onClick={hangUp}><PhoneOff size={18} /></IconButton>
    </div>
  );
}

function SharePanel({ conversation }: { conversation: Conversation }) {
  if (conversation.share === "none") return null;
  const share = (next: Conversation["share"]) => dispatch({ type: "share", conversationId: conversation.id, share: next, eventId: newId(), at: Date.now() });
  return conversation.share === "requested" ? (
    <div className="w-card">
      <b>Share this shop's screen with the agent?</b>
      <div className="w-choices">
        <button type="button" onClick={() => share("none")}>Decline</button>
        <button type="button" className="w-primary" onClick={() => share("active")}>Share</button>
      </div>
    </div>
  ) : (
    <div className="w-call"><MonitorUp size={18} aria-hidden="true" /><div><b>Sharing your screen</b></div><button type="button" className="w-stop" onClick={() => share("none")}>Stop</button></div>
  );
}

function Chat({ conversation, draft, setDraft }: { conversation?: Conversation; draft: string; setDraft: (text: string) => void }) {
  const { widget } = useDemo();
  const toast = useToast();
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const file = useRef<HTMLInputElement>(null);
  const messages = conversation?.messages.filter((message) => !message.note && (message.from !== "system" || EVENTS_SHOWN.test(message.text))) ?? [];
  const lastId = messages.at(-1)?.id;
  const typing = Boolean(conversation?.agentTypingAt);

  useLayoutEffect(() => { log.current?.scrollTo({ top: log.current.scrollHeight }); }, [lastId, typing, conversation?.share, conversation?.status]);
  useEffect(() => {
    if (conversation && lastId) dispatch({ type: "read", conversationId: conversation.id, by: "visitor", at: Date.now() });
  }, [conversation?.id, lastId]);
  useEffect(() => { input.current?.focus({ preventScroll: true }); }, []);
  useLayoutEffect(() => {
    const field = input.current!;
    field.style.height = "auto";
    field.style.height = `${Math.min(field.scrollHeight, 100)}px`;
  }, [draft]);

  const type = (text: string) => {
    setDraft(text);
    if (conversation) dispatch({ type: "visitorTyping", conversationId: conversation.id, text: text.trim() });
  };
  const send = (text: string, image?: string) => {
    if (!text && !image) return;
    const at = Date.now();
    if (conversation) dispatch({ type: "message", conversationId: conversation.id, message: { id: newId(), from: "visitor", text, image, at } });
    else dispatch({ type: "start", id: newId(), messageId: newId(), visitorId: YOU, text, image, at });
    if (!image) setDraft("");
  };

  return (
    <>
      {conversation && <CallPanel conversation={conversation} />}
      <div className="w-log" ref={log} role="log" aria-label="Messages" tabIndex={0}>
        <p className="w-bubble">{widget.welcome}</p>
        {messages.map((message) => {
          if (message.from === "system") return <p className="w-event" key={message.id}><CircleCheck size={14} aria-hidden="true" />{message.text}</p>;
          const mine = message.from === "visitor";
          return (
            <div className={mine ? "w-message mine" : "w-message"} key={message.id}>
              {message.from === "ai" && <small>AI agent</small>}
              {message.image && <img src={message.image} alt="Sent picture" />}
              {message.text && <p className="w-bubble">{mine ? message.text : message.translation ?? message.text}</p>}
              {!mine && message.translation && <small>Sample translation</small>}
              {mine && message.id === lastId && <small>{(conversation?.agentReadAt ?? 0) >= message.at ? "Seen" : "Sent"}</small>}
            </div>
          );
        })}
        {typing && <p className="w-bubble"><Dots label="Typing" /></p>}
        {conversation && <SharePanel conversation={conversation} />}
        {conversation?.status === "resolved" && <Rating conversation={conversation} />}
      </div>
      <form className="w-composer" onSubmit={(event) => { event.preventDefault(); send(draft.trim()); input.current?.focus(); }}>
        <textarea
          ref={input} rows={1} maxLength={MAX_LENGTH} value={draft} placeholder="Write a message" aria-label="Write a message" onChange={(event) => type(event.target.value)}
          onKeyDown={(event) => { if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); send(draft.trim()); } }}
        />
        <input
          ref={file} type="file" accept="image/*" hidden aria-label="Picture"
          onChange={(event) => {
            const chosen = event.target.files?.[0];
            event.target.value = "";
            if (chosen) readPicture(chosen, 480).then((image) => send("", image), () => toast("Could not open this picture"));
          }}
        />
        <IconButton label="Send a picture" side="top" onClick={() => file.current?.click()}><Paperclip size={18} /></IconButton>
        {conversation && widget.calls && conversation.status === "open" && (
          <IconButton label="Audio call" side="top" onClick={() => dispatch({ type: "call", conversationId: conversation.id, by: "visitor", at: Date.now() })}><Phone size={18} /></IconButton>
        )}
        <IconButton type="submit" className="w-send" label="Send" side="top end" disabled={!draft.trim()}><SendHorizontal size={18} /></IconButton>
      </form>
    </>
  );
}

export const widgetStyle = (settings: WidgetSettings) => ({ "--w-accent": settings.color, "--w-on-accent": textOn(settings.color) }) as CSSProperties;

export function Widget() {
  const { conversations, widget, members, call } = useDemo();
  // Beside the workspace the chat is what people came for, so it starts open.
  const [open, setOpen] = useState(window.self !== window.top);
  const [view, setView] = useState<"home" | "chat">("home");
  const [draft, setDraft] = useState("");
  const launcher = useRef<HTMLButtonElement>(null);
  const conversation = conversations.findLast((item) => item.visitorId === YOU);
  const available = members.filter((member) => member.available);
  const unread = conversation ? conversation.messages.filter((message) => (message.from === "agent" || message.from === "ai") && !message.note && message.at > conversation.visitorReadAt).length : 0;
  const ringing = call?.by === "agent" && call.conversationId === conversation?.id;

  useEffect(() => {
    if (!ringing) return;
    setOpen(true);
    setView("chat");
  }, [ringing]);
  // A chat the agent started or a reply opens on the conversation, not on the first screen.
  const openWidget = () => { setView(unread || conversation?.status === "open" ? "chat" : "home"); setOpen(true); };
  const close = () => { setOpen(false); launcher.current?.focus(); };

  return (
    <div className={`widget ${widget.position}`} style={widgetStyle(widget)}>
      {open && (
        <section
          className="w-window" role="dialog" aria-label={`Chat with ${widget.name}`}
          onKeyDown={(event) => { if (event.key === "Escape") close(); }}
        >
          {view === "home" ? (
            <WidgetHome
              settings={widget} online={available.length > 0} agents={available.map((member) => member.name)} conversation={conversation}
              onStart={(text) => { setDraft(text ?? ""); setView("chat"); if (text && conversation) dispatch({ type: "visitorTyping", conversationId: conversation.id, text }); }}
              onOpen={() => setView("chat")} onClose={close}
            />
          ) : (
            <>
              <Intro settings={widget} online={available.length > 0} agents={available.map((member) => member.name)} back={() => setView("home")} onClose={close} />
              <Chat key={conversation?.id} conversation={conversation} draft={draft} setDraft={setDraft} />
            </>
          )}
        </section>
      )}
      <button ref={launcher} type="button" className="w-launcher" aria-expanded={open} aria-label={open ? "Close chat" : unread ? `Open chat, ${unread} new` : "Open chat"} onClick={() => (open ? close() : openWidget())}>
        {open ? <X size={24} /> : <MessageCircle size={26} fill="currentColor" />}
        {!open && unread > 0 && <span className="w-badge">{unread}</span>}
      </button>
    </div>
  );
}
