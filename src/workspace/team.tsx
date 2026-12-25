import { useState } from "react";
import { Trash2, UserPlus } from "lucide-react";
import { ME } from "../data/seed";
import { dispatch, newId, useDemo } from "../store/store";
import type { ChatAccess, Member, Role } from "../types";
import { Avatar, Confirm, IconButton, Modal, submitted, useToast } from "../ui";
import { nameError } from "./visitor-details";

const roles: Role[] = ["Admin", "Team lead", "Agent"];
const accessLevels: ChatAccess[] = ["Read and reply", "Read only", "No access"];

export function Team() {
  const { members, conversations } = useDemo();
  const toast = useToast();
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<Member | null>(null);
  const [error, setError] = useState({ name: "", email: "" });
  return (
    <div className="page">
      <header className="page-head"><h1>Team</h1><span className="spacer" /><IconButton label="Add member" side="end" onClick={() => { setError({ name: "", email: "" }); setAdding(true); }}><UserPlus size={20} /></IconButton></header>
      <div className="panel table-panel" tabIndex={0} role="region" aria-label="Members">
        <table>
          <thead><tr><th>Name</th><th>Role</th><th>Chat access</th><th>Available</th><th className="number">Open chats</th><th><span className="sr">Actions</span></th></tr></thead>
          <tbody>
            {members.map((member) => {
              const owner = member.role === "Owner";
              const change = (patch: Partial<Member>, text: string) => { dispatch({ type: "member", id: member.id, patch }); toast(text); };
              return (
                <tr key={member.id}>
                  <td><span className="person"><Avatar name={member.name} size={36} online={member.available} /><span><b>{member.name}</b>{member.id === ME && " (you)"}<br /><span className="muted">{member.email}</span></span></span></td>
                  <td>{owner ? "Owner" : <select className="input auto" aria-label={`Role for ${member.name}`} value={member.role} onChange={(event) => change({ role: event.target.value as Role }, "Role updated")}>{roles.map((role) => <option key={role}>{role}</option>)}</select>}</td>
                  <td>{owner ? member.access : <select className="input auto" aria-label={`Chat access for ${member.name}`} value={member.access} onChange={(event) => change({ access: event.target.value as ChatAccess }, "Chat access updated")}>{accessLevels.map((level) => <option key={level}>{level}</option>)}</select>}</td>
                  <td><input type="checkbox" role="switch" className="switch" aria-label={`${member.name} available`} checked={member.available} onChange={() => dispatch({ type: "member", id: member.id, patch: { available: !member.available } })} /></td>
                  <td className="number">{conversations.filter((chat) => chat.agentId === member.id && chat.status === "open").length}</td>
                  <td className="number">{!owner && <IconButton label={`Remove ${member.name}`} side="end" onClick={() => setRemoving(member)}><Trash2 size={16} /></IconButton>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {adding && (
        <Modal title="Add member" onClose={() => setAdding(false)}>
          <form
            className="form"
            onSubmit={submitted(({ name = "", email = "", role }) => {
              const problems = { name: nameError(name), email: members.some((member) => member.email.toLowerCase() === email.toLowerCase()) ? "Already a member." : "" };
              setError(problems);
              if (problems.name || problems.email) return;
              dispatch({ type: "addMember", member: { id: newId(), name, email, role: role as Role, access: "Read and reply", available: true, departments: ["support"] } });
              toast("Member added");
              setAdding(false);
            })}
          >
            <label className="field">Name<input className="input" name="name" required maxLength={35} aria-describedby="member-name-error" /><span className="error" id="member-name-error" role="alert">{error.name}</span></label>
            <label className="field">Email<input className="input" name="email" type="email" required maxLength={254} aria-describedby="member-email-error" /><span className="error" id="member-email-error" role="alert">{error.email}</span></label>
            <label className="field">Role<select className="input" name="role" defaultValue="Agent">{roles.map((role) => <option key={role}>{role}</option>)}</select></label>
            <div className="form-actions"><button className="btn primary">Add</button></div>
          </form>
        </Modal>
      )}
      {removing && <Confirm title="Remove member?" text={`${removing.name} loses access at once and their open conversations go back to the queue.`} action="Remove" onConfirm={() => { dispatch({ type: "removeMember", id: removing.id }); toast("Member removed"); }} onClose={() => setRemoving(null)} />}
    </div>
  );
}
