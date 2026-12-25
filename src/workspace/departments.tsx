import { useState } from "react";
import { Pencil } from "lucide-react";
import { dispatch, useDemo } from "../store/store";
import type { Department } from "../types";
import { Avatar, IconButton, Modal, submitted, useToast } from "../ui";
import { inView } from "./inbox/lib";
import { nameError } from "./visitor-details";

function Edit({ department, onClose }: { department: Department; onClose: () => void }) {
  const { members } = useDemo();
  const toast = useToast();
  const [error, setError] = useState("");
  return (
    <Modal title="Edit department" onClose={onClose}>
      <form
        className="form"
        onSubmit={submitted(({ name = "", keywords = "", ...rest }) => {
          const problem = nameError(name);
          setError(problem);
          if (problem) return;
          dispatch({ type: "department", id: department.id, patch: { name, keywords: [...new Set(keywords.split(",").map((word) => word.trim()).filter(Boolean))] } });
          for (const member of members) {
            const others = member.departments.filter((id) => id !== department.id);
            dispatch({ type: "member", id: member.id, patch: { departments: rest[member.id] ? [...others, department.id] : others } });
          }
          toast("Department saved");
          onClose();
        })}
      >
        <label className="field">Name<input className="input" name="name" required maxLength={35} defaultValue={department.name} aria-describedby="department-error" /><span className="error" id="department-error" role="alert">{error}</span></label>
        <label className="field">Routing keywords, separated by commas<input className="input" name="keywords" maxLength={200} defaultValue={department.keywords.join(", ")} /></label>
        <fieldset className="checks"><legend>Members</legend>{members.map((member) => <label key={member.id}><input type="checkbox" name={member.id} defaultChecked={member.departments.includes(department.id)} />{member.name}</label>)}</fieldset>
        <div className="form-actions"><button className="btn primary">Save</button></div>
      </form>
    </Modal>
  );
}

export function Departments() {
  const { departments, members, conversations } = useDemo();
  const [editing, setEditing] = useState<string | null>(null);
  const department = departments.find((item) => item.id === editing);
  return (
    <div className="page">
      <header className="page-head"><h1>Departments</h1></header>
      <ul className="department-cards">
        {departments.map((item) => {
          const team = members.filter((member) => member.departments.includes(item.id));
          const open = conversations.filter((chat) => chat.departmentId === item.id && inView(chat, "all")).length;
          return (
            <li className="panel" key={item.id}>
              <div className="row-between"><h2><span className="department-dot" style={{ background: item.color }} /> {item.name}</h2><IconButton label={`Edit ${item.name}`} side="end" onClick={() => setEditing(item.id)}><Pencil size={16} /></IconButton></div>
              <label className="row-between"><span>{item.open ? "Open for new chats" : "Closed for new chats"}</span><input type="checkbox" role="switch" className="switch" aria-label={`${item.name} open for new chats`} checked={item.open} onChange={() => dispatch({ type: "department", id: item.id, patch: { open: !item.open } })} /></label>
              <p className="row-between"><span>Open conversations</span><b>{open}</b></p>
              <div className="team-stack">{team.length ? team.map((member) => <span key={member.id} title={member.name}><Avatar name={member.name} size={32} online={member.available} /><span className="sr">{member.name}</span></span>) : <span className="muted">No members</span>}</div>
              <div className="tags">{item.keywords.map((word) => <span className="chip" key={word}>{word}</span>)}</div>
            </li>
          );
        })}
      </ul>
      {department && <Edit department={department} onClose={() => setEditing(null)} />}
    </div>
  );
}
