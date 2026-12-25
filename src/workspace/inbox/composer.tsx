import { useLayoutEffect, useRef, useState } from "react";
import { BookOpen, Reply, SendHorizontal } from "lucide-react";
import { ME } from "../../data/seed";
import { replyTranslation, suggestReply } from "../../store/ai";
import { dispatch, newId, useDemo } from "../../store/store";
import type { Conversation, Visitor } from "../../types";
import { IconButton, Menu } from "../../ui";

const MAX_LENGTH = 2000;
/** Unsent text per conversation, kept while moving between chats. */
const drafts = new Map<string, string>();

export function Composer({ conversation, visitor }: { conversation: Conversation; visitor: Visitor }) {
  const { savedReplies, ai } = useDemo();
  const [mode, setMode] = useState<"reply" | "note">("reply");
  const [text, setText] = useState(() => drafts.get(conversation.id) ?? "");
  const [choice, setChoice] = useState(0);
  const [dismissed, setDismissed] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);
  const lastTyping = useRef(0);
  const conversationId = conversation.id;
  const note = mode === "note";
  const suggestion = note ? null : suggestReply(ai.helpTexts, conversation);
  const command = !dismissed && /^\/(\S*)$/.exec(text)?.[1]?.toLowerCase();
  const matches = typeof command === "string" ? savedReplies.filter((reply) => reply.shortcut.toLowerCase().startsWith(command)) : [];
  const translated = !note && text ? replyTranslation(conversation, text.trim()) : undefined;

  useLayoutEffect(() => {
    const field = input.current!;
    field.style.height = "auto";
    field.style.height = `${Math.min(field.scrollHeight, 160)}px`;
  }, [text]);

  const change = (next: string) => {
    setText(next);
    setChoice(0);
    setDismissed(false);
    drafts.set(conversationId, next);
    const now = Date.now();
    if (!note && next.trim() && !next.startsWith("/") && now - lastTyping.current > 1500) {
      lastTyping.current = now;
      dispatch({ type: "agentTyping", conversationId, at: now });
    }
  };
  const use = (reply: string) => { change(reply); input.current?.focus(); };
  const send = () => {
    const content = text.trim();
    if (!content) return;
    dispatch({ type: "message", conversationId, message: { id: newId(), from: "agent", agentId: ME, text: content, note: note || undefined, at: Date.now() } });
    setText("");
    drafts.delete(conversationId);
    lastTyping.current = 0;
    if (note) setMode("reply");
  };

  return (
    <div className="composer-area">
      {suggestion && text !== suggestion && (
        <button type="button" className="suggestion" onClick={() => use(suggestion)}><Reply size={16} aria-hidden="true" /><span><b>Suggested reply</b> <span className="chip">Sample AI</span><br />{suggestion}</span></button>
      )}
      <form className={`composer${note ? " is-note" : ""}`} onSubmit={(event) => { event.preventDefault(); send(); }}>
        {matches.length > 0 && (
          <ul className="commands" role="listbox" aria-label="Saved replies" id="commands">
            {matches.map((reply, index) => (
              <li key={reply.id} id={`command-${index}`} role="option" aria-selected={index === choice} onPointerDown={(event) => { event.preventDefault(); use(reply.text); }}><b>/{reply.shortcut}</b><span className="ellipsis muted">{reply.text}</span></li>
            ))}
          </ul>
        )}
        <div className="composer-modes" role="group" aria-label="Message type">
          <button type="button" aria-pressed={!note} onClick={() => setMode("reply")}>Reply</button>
          <button type="button" aria-pressed={note} onClick={() => setMode("note")}>Note</button>
        </div>
        <textarea
          ref={input} rows={1} maxLength={MAX_LENGTH} value={text} placeholder={note ? "Write an internal note" : `Reply to ${visitor.name}, or / for saved replies`} aria-label={note ? "Internal note" : "Reply"}
          role={matches.length ? "combobox" : undefined} aria-expanded={matches.length ? true : undefined} aria-controls={matches.length ? "commands" : undefined} aria-activedescendant={matches.length ? `command-${choice}` : undefined}
          onChange={(event) => change(event.target.value)}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return;
            if (matches.length && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
              event.preventDefault();
              setChoice((choice + (event.key === "ArrowDown" ? 1 : matches.length - 1)) % matches.length);
            } else if (matches.length && event.key === "Escape") {
              setDismissed(true);
            } else if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              if (matches[choice]) use(matches[choice].text);
              else send();
            }
          }}
        />
        <div className="composer-foot">
          <span className="muted ellipsis">{translated ? `Sent as: ${translated}` : ""}</span>
          <span className="spacer" />
          <Menu label="Saved replies" side="top" position="up" trigger={<BookOpen size={18} />}>
            {savedReplies.length ? savedReplies.map((reply) => <button type="button" key={reply.id} onClick={() => use(reply.text)}><span className="ellipsis">{reply.text}</span></button>) : <p className="empty">No saved replies</p>}
          </Menu>
          <IconButton type="submit" className="primary" label={note ? "Save note" : "Send"} side="top end" disabled={!text.trim()}><SendHorizontal size={18} /></IconButton>
        </div>
      </form>
    </div>
  );
}
