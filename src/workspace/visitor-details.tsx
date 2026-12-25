import { useState } from "react";
import { Building2, Languages, Link2, Mail, MapPin, MonitorSmartphone, Pencil, Phone, Plus, StickyNote, X } from "lucide-react";
import { Link } from "react-router";
import { languageNames } from "../data/scripts";
import { pageTitle, productBySlug } from "../data/shop";
import { YOU } from "../store/simulate";
import { dispatch, useDemo } from "../store/store";
import type { Conversation, Visitor } from "../types";
import { Avatar, IconButton, Modal, submitted, useToast } from "../ui";
import { ago, clock, date, money, timer, useNow } from "../ui/format";

const HAS_LINK = /https?:\/\/|www\.|\b[\w-]+\.[a-z]{2,}\/|\b[a-z0-9-]{2,}\.(com|net|org|io|co|dev|app|shop|info|biz|xyz|online|site)\b/i;
export const nameError = (name: string) => (!name ? "Enter a name." : HAS_LINK.test(name) ? "A name cannot contain a link." : "");

export function ContactForm({ visitor, onClose }: { visitor: Visitor; onClose: () => void }) {
  const toast = useToast();
  const [error, setError] = useState("");
  return (
    <Modal title="Edit contact" onClose={onClose}>
      <form
        className="form"
        onSubmit={submitted(({ name = "", email = "", phone = "", company = "", notes = "" }) => {
          const problem = nameError(name);
          setError(problem);
          if (problem) return;
          dispatch({ type: "contact", visitorId: visitor.id, patch: { name, email, phone, company, notes } });
          toast("Contact saved");
          onClose();
        })}
      >
        <label className="field">Name<input className="input" name="name" required maxLength={35} defaultValue={visitor.name} aria-invalid={Boolean(error)} aria-describedby="name-error" /><span className="error" id="name-error" role="alert">{error}</span></label>
        <label className="field">Email<input className="input" name="email" type="email" maxLength={254} defaultValue={visitor.email} /></label>
        <label className="field">Phone<input className="input" name="phone" type="tel" maxLength={25} defaultValue={visitor.phone} /></label>
        <label className="field">Company<input className="input" name="company" maxLength={80} defaultValue={visitor.company} /></label>
        <label className="field">Notes<textarea className="input" name="notes" rows={3} maxLength={500} defaultValue={visitor.notes} /></label>
        <div className="form-actions"><button className="btn primary">Save</button></div>
      </form>
    </Modal>
  );
}

function Tags({ conversation }: { conversation: Conversation }) {
  const [adding, setAdding] = useState(false);
  const save = (tags: string[]) => dispatch({ type: "tags", conversationId: conversation.id, tags });
  return (
    <section>
      <div className="row-between"><h3>Tags</h3><IconButton label="Add tag" side="end" onClick={() => setAdding(!adding)}><Plus size={16} /></IconButton></div>
      <div className="tags">
        {conversation.tags.map((tag) => <span className="chip" key={tag}>{tag}<button type="button" aria-label={`Remove tag ${tag}`} onClick={() => save(conversation.tags.filter((item) => item !== tag))}><X size={12} /></button></span>)}
      </div>
      {adding && (
        <form onSubmit={submitted(({ tag = "" }) => { if (tag && !conversation.tags.includes(tag)) save([...conversation.tags, tag]); setAdding(false); })}>
          <input className="input" name="tag" aria-label="New tag" placeholder="New tag" maxLength={24} autoFocus />
        </form>
      )}
    </section>
  );
}

/** Who the visitor is and what they are doing, beside a chat and in Live view. */
export function VisitorDetails({ visitor, conversation, onClose }: { visitor: Visitor; conversation?: Conversation; onClose: () => void }) {
  const { orders } = useDemo();
  const now = useNow();
  const [editing, setEditing] = useState(false);
  const page = visitor.pages[0];
  const facts = [
    [Mail, "Email", visitor.email], [Phone, "Phone", visitor.phone], [Building2, "Company", visitor.company], [MapPin, "Location", `${visitor.city}, ${visitor.countryName}`],
    [Languages, "Language", languageNames[visitor.language]], [Link2, "Source", visitor.source], [MonitorSmartphone, "Device", visitor.device], [StickyNote, "Notes", visitor.notes],
  ] as const;
  return (
    <aside className="details" aria-label="Visitor details">
      <header>
        <IconButton label="Edit contact" side="start" onClick={() => setEditing(true)}><Pencil size={16} /></IconButton>
        <Avatar name={visitor.name} size={68} online={visitor.online} country={visitor.country} />
        <IconButton label="Close details" side="end" onClick={onClose}><X size={18} /></IconButton>
        <div><h2 className="ellipsis">{visitor.name}</h2><span className="muted">{visitor.online ? `Online, ${timer(now - visitor.since)}` : page ? `Last seen ${ago(page.at, now)}` : "Offline"}</span></div>
      </header>
      {conversation && <Tags conversation={conversation} />}
      {page && (
        <section>
          <h3>Pages visited</h3>
          <ol className="trail">
            {visitor.pages.slice(0, 6).map((item, index) => <li key={item.at}><span>{pageTitle(item.path)}</span><span className="muted">{index || !visitor.online ? clock(item.at) : timer(now - page.at)}</span></li>)}
          </ol>
        </section>
      )}
      {visitor.id === YOU && (
        <section>
          <h3>WooCommerce orders</h3>
          {orders.slice(0, 3).map((order) => (
            <div className="order-card" key={order.number}>
              <div className="row-between"><b>#{order.number}</b><span className="chip warning">{order.status}</span></div>
              <p className="muted">{order.items.map((item) => `${item.quantity} × ${productBySlug(item.product)?.name}`).join(", ")}</p>
              <div className="row-between"><span className="muted">{date(order.at)}</span><b>{money(order.total)}</b></div>
            </div>
          ))}
        </section>
      )}
      <section>
        <h3>Contact</h3>
        <ul className="detail-list">
          {facts.map(([Icon, label, value]) => value && <li key={label}><Icon size={16} aria-hidden="true" /><span><span className="sr">{label}: </span>{value}</span></li>)}
        </ul>
        <Link to={`/workspace/contacts/${visitor.id}`}>All conversations</Link>
      </section>
      {editing && <ContactForm visitor={visitor} onClose={() => setEditing(false)} />}
    </aside>
  );
}
