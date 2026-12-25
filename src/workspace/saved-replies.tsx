import { useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { dispatch, newId, useDemo } from "../store/store";
import type { SavedReply } from "../types";
import { Confirm, IconButton, Modal, submitted, useToast } from "../ui";

export function SavedReplies() {
  const { savedReplies } = useDemo();
  const toast = useToast();
  const [editing, setEditing] = useState<SavedReply | null>(null);
  const [deleting, setDeleting] = useState<SavedReply | null>(null);
  const [error, setError] = useState("");
  const edit = (reply: SavedReply) => { setError(""); setEditing(reply); };
  return (
    <div className="page narrow">
      <header className="page-head"><h1>Saved replies</h1><span className="spacer" /><IconButton label="Add saved reply" side="end" onClick={() => edit({ id: newId(), shortcut: "", text: "" })}><Plus size={20} /></IconButton></header>
      <ul className="panel items">
        {savedReplies.map((reply) => (
          <li key={reply.id}>
            <div><b>/{reply.shortcut}</b><p className="muted">{reply.text}</p></div><span className="spacer" />
            <IconButton label={`Edit /${reply.shortcut}`} onClick={() => edit(reply)}><Pencil size={16} /></IconButton>
            <IconButton label={`Delete /${reply.shortcut}`} side="end" onClick={() => setDeleting(reply)}><Trash2 size={16} /></IconButton>
          </li>
        ))}
        {!savedReplies.length && <li className="muted">No saved replies</li>}
      </ul>
      {editing && (
        <Modal title={editing.shortcut ? "Edit saved reply" : "Add saved reply"} onClose={() => setEditing(null)}>
          <form
            className="form"
            onSubmit={submitted(({ shortcut = "", text = "" }) => {
              if (savedReplies.some((reply) => reply.id !== editing.id && reply.shortcut.toLowerCase() === shortcut.toLowerCase())) return setError("This shortcut is already used.");
              dispatch({ type: "saveReply", reply: { id: editing.id, shortcut, text } });
              toast("Saved reply saved");
              setEditing(null);
            })}
          >
            <label className="field">Shortcut<input className="input" name="shortcut" required maxLength={20} pattern="[A-Za-z0-9\-]+" title="Letters, numbers and hyphens" defaultValue={editing.shortcut} aria-describedby="shortcut-error" /><span className="error" id="shortcut-error" role="alert">{error}</span></label>
            <label className="field">Reply<textarea className="input" name="text" required rows={4} maxLength={1000} defaultValue={editing.text} /></label>
            <div className="form-actions"><button className="btn primary">Save</button></div>
          </form>
        </Modal>
      )}
      {deleting && <Confirm title="Delete saved reply?" text={`/${deleting.shortcut} is removed for all agents.`} action="Delete" onConfirm={() => { dispatch({ type: "deleteReply", id: deleting.id }); toast("Saved reply deleted"); }} onClose={() => setDeleting(null)} />}
    </div>
  );
}
