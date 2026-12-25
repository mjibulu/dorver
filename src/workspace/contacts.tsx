import { useState } from "react";
import { ChevronLeft, Pencil, Search } from "lucide-react";
import { Link, Navigate, useNavigate, useParams } from "react-router";
import { languageNames } from "../data/scripts";
import { lastPublicMessage } from "../store/ai";
import { useDemo } from "../store/store";
import { Avatar, IconButton } from "../ui";
import { date } from "../ui/format";
import { conversationPath } from "./inbox/lib";
import { ContactForm } from "./visitor-details";

function Contact({ slug }: { slug: string }) {
  const { visitors, conversations, departments } = useDemo();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const visitor = visitors.find((item) => item.id === slug);
  if (!visitor) return <Navigate to="/workspace/contacts" replace />;
  const chats = conversations.filter((item) => item.visitorId === slug).reverse();
  const fields = [["Email", visitor.email], ["Phone", visitor.phone], ["Company", visitor.company], ["Location", `${visitor.city}, ${visitor.countryName}`], ["Language", languageNames[visitor.language]], ["Notes", visitor.notes]];
  return (
    <div className="page narrow">
      <header className="page-head">
        <IconButton label="Back to contacts" side="start" onClick={() => void navigate("/workspace/contacts")}><ChevronLeft size={20} /></IconButton>
        <Avatar name={visitor.name} size={48} online={visitor.online} country={visitor.country} /><h1>{visitor.name}</h1><span className="spacer" />
        <IconButton label="Edit contact" side="end" onClick={() => setEditing(true)}><Pencil size={18} /></IconButton>
      </header>
      <section className="panel"><dl className="facts">{fields.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || "–"}</dd></div>)}</dl></section>
      <section className="panel">
        <h2>Conversations</h2>
        {chats.length ? (
          <ul className="rows">
            {chats.map((chat) => (
              <li key={chat.id}><Link to={conversationPath(chat.id)}>
                <span className="ellipsis">{lastPublicMessage(chat)?.text || "Picture"}</span><span className="spacer" />
                <span className="muted">{departments.find((item) => item.id === chat.departmentId)?.name}</span>
                <span className={`chip${chat.status === "resolved" ? " success" : ""}`}>{chat.status === "resolved" ? "Resolved" : "Open"}</span><span className="muted">{date(chat.createdAt)}</span>
              </Link></li>
            ))}
          </ul>
        ) : <p className="muted">No conversations</p>}
      </section>
      {editing && <ContactForm visitor={visitor} onClose={() => setEditing(false)} />}
    </div>
  );
}

export function Contacts() {
  const { visitors, conversations } = useDemo();
  const { slug } = useParams();
  const [query, setQuery] = useState("");
  if (slug) return <Contact key={slug} slug={slug} />;
  const search = query.trim().toLowerCase();
  const shown = visitors.filter((item) => `${item.name} ${item.email} ${item.company} ${item.city} ${item.countryName}`.toLowerCase().includes(search)).sort((one, two) => one.name.localeCompare(two.name));
  return (
    <div className="page">
      <header className="page-head"><h1>Contacts</h1><span className="spacer" />
        <div className="search"><Search size={18} aria-hidden="true" /><input className="input" type="search" placeholder="Search" aria-label="Search contacts" maxLength={100} value={query} onChange={(event) => setQuery(event.target.value)} /></div>
      </header>
      <div className="panel table-panel" tabIndex={0} role="region" aria-label="Contacts">
        <table>
          <thead><tr><th>Name</th><th>Email</th><th>Company</th><th>Location</th><th className="number">Chats</th></tr></thead>
          <tbody>
            {shown.map((visitor) => (
              <tr key={visitor.id}>
                <td><Link className="person" to={`/workspace/contacts/${visitor.id}`}><Avatar name={visitor.name} size={36} online={visitor.online} country={visitor.country} />{visitor.name}</Link></td>
                <td>{visitor.email}</td><td>{visitor.company || "–"}</td><td>{visitor.city}, {visitor.countryName}</td>
                <td className="number">{conversations.filter((item) => item.visitorId === visitor.id).length}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!shown.length && <p className="empty">No contacts</p>}
      </div>
    </div>
  );
}
