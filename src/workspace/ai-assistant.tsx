import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { asksForPerson, findHelpText } from "../store/ai";
import { dispatch, newId, useDemo } from "../store/store";
import type { HelpText } from "../types";
import { Confirm, IconButton, Modal, submitted, useToast } from "../ui";

export function AiAssistant() {
  const { ai, departments } = useDemo();
  const toast = useToast();
  const [editing, setEditing] = useState<HelpText | null>(null);
  const [deleting, setDeleting] = useState<HelpText | null>(null);
  const [question, setQuestion] = useState("");
  const answer = question.trim() && !asksForPerson(question) ? findHelpText(ai.helpTexts, question) : null;
  return (
    <div className="page narrow">
      <header className="page-head"><h1>AI assistant</h1><span className="chip">Sample AI</span></header>
      <section className="panel">
        <h2>Departments answered by the AI agent</h2>
        {departments.map((item) => (
          <label className="row-between" key={item.id}>{item.name}
            <input className="switch" type="checkbox" role="switch" checked={ai.departments.includes(item.id)} onChange={() => dispatch({ type: "aiDepartments", departments: ai.departments.includes(item.id) ? ai.departments.filter((id) => id !== item.id) : [...ai.departments, item.id] })} />
          </label>
        ))}
      </section>
      <section className="panel">
        <h2>Test a question</h2>
        <input className="input" aria-label="Question" placeholder="How do returns work?" maxLength={200} value={question} onChange={(event) => setQuestion(event.target.value)} />
        <div role="status">{question.trim() && (answer ? <div className="answer-box"><b>{answer.title}</b><p>{answer.text}</p></div> : <p className="muted">No matching help text. The chat goes to an agent.</p>)}</div>
      </section>
      <section className="panel">
        <div className="row-between"><h2>Help texts</h2><IconButton label="Add help text" side="end" onClick={() => setEditing({ id: newId(), title: "", text: "" })}><Plus size={20} /></IconButton></div>
        <ul className="items">
          {ai.helpTexts.map((help) => (
            <li key={help.id}><div><b>{help.title}</b><p className="muted">{help.text}</p></div><span className="spacer" />
              <IconButton label={`Edit ${help.title}`} onClick={() => setEditing(help)}><Pencil size={16} /></IconButton>
              <IconButton label={`Delete ${help.title}`} side="end" onClick={() => setDeleting(help)}><Trash2 size={16} /></IconButton></li>
          ))}
          {!ai.helpTexts.length && <li className="muted">No help texts</li>}
        </ul>
      </section>
      {editing && (
        <Modal title={editing.title ? "Edit help text" : "Add help text"} onClose={() => setEditing(null)}>
          <form className="form" onSubmit={submitted(({ title = "", text = "" }) => { if (!title || !text) return; dispatch({ type: "saveHelp", help: { id: editing.id, title, text } }); toast("Help text saved"); setEditing(null); })}>
            <label className="field">Title<input className="input" name="title" required maxLength={80} defaultValue={editing.title} /></label>
            <label className="field">Answer<textarea className="input" name="text" required rows={5} maxLength={1000} defaultValue={editing.text} /></label>
            <div className="form-actions"><button className="btn primary">Save</button></div>
          </form>
        </Modal>
      )}
      {deleting && <Confirm title="Delete help text?" text={`The AI agent stops answering from "${deleting.title}".`} action="Delete" onConfirm={() => { dispatch({ type: "deleteHelp", id: deleting.id }); toast("Help text deleted"); }} onClose={() => setDeleting(null)} />}
    </div>
  );
}
