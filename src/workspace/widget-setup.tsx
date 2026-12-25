import { useRef } from "react";
import { ExternalLink, Trash2, Upload } from "lucide-react";
import { Link } from "react-router";
import { dispatch, useDemo } from "../store/store";
import type { WidgetSettings } from "../types";
import { IconButton, readPicture, useToast } from "../ui";
import { WidgetHome, widgetStyle } from "../widget";

const colors = [["Plum", "#94136d"], ["Forest", "#2f5d43"], ["Navy", "#1d3f72"], ["Clay", "#a2452d"], ["Amber", "#f2b84b"], ["Graphite", "#2b2a2e"]] as const;

export function WidgetSetup() {
  const { widget, members } = useDemo();
  const toast = useToast();
  const file = useRef<HTMLInputElement>(null);
  const save = (patch: Partial<WidgetSettings>) => dispatch({ type: "widget", patch });
  const available = members.filter((member) => member.available);
  return (
    <div className="page">
      <header className="page-head"><h1>Widget setup</h1><span className="spacer" /><Link className="btn" to="/shop" target={window.self === window.top ? undefined : "_top"} reloadDocument={window.self !== window.top}><ExternalLink size={16} aria-hidden="true" />Open shop</Link></header>
      <div className="setup">
        <div className="panel form">
          <label className="field">Name<input className="input" maxLength={35} value={widget.name} onChange={(event) => save({ name: event.target.value })} /></label>
          <label className="field">Welcome message<textarea className="input" rows={2} maxLength={200} value={widget.welcome} onChange={(event) => save({ welcome: event.target.value })} /></label>
          <fieldset className="swatches"><legend>Colour</legend>
            {colors.map(([name, color]) => <button type="button" key={color} aria-label={name} aria-pressed={widget.color === color} title={name} style={{ background: color }} onClick={() => save({ color })} />)}
            <input type="color" aria-label="Other colour" title="Other colour" value={widget.color} onChange={(event) => save({ color: event.target.value })} />
          </fieldset>
          <fieldset className="checks row"><legend>Position</legend>
            {(["left", "right"] as const).map((position) => <label key={position}><input type="radio" name="position" checked={widget.position === position} onChange={() => save({ position })} />{position === "left" ? "Left" : "Right"}</label>)}
          </fieldset>
          <div className="row-between"><span className="strong">Logo</span>
            <span className="logo-actions">
              {widget.logo && <><img src={widget.logo} alt="Current logo" width="36" height="36" /><IconButton label="Remove logo" side="end" onClick={() => save({ logo: null })}><Trash2 size={18} /></IconButton></>}
              <IconButton label="Upload logo" side="end" onClick={() => file.current?.click()}><Upload size={18} /></IconButton>
            </span>
            <input ref={file} type="file" accept="image/*" hidden aria-label="Logo" onChange={(event) => { const chosen = event.target.files?.[0]; event.target.value = ""; if (chosen) readPicture(chosen, 128).then((logo) => save({ logo }), () => toast("Could not open this picture")); }} />
          </div>
          <label className="row-between"><span className="strong">Visitors can call</span><input className="switch" type="checkbox" role="switch" checked={widget.calls} onChange={() => save({ calls: !widget.calls })} /></label>
        </div>
        <section className={`setup-preview ${widget.position}`} aria-label="Preview" style={widgetStyle(widget)}>
          <div className="w-window preview" inert><WidgetHome settings={widget} online={available.length > 0} agents={available.map((member) => member.name)} /></div>
        </section>
      </div>
    </div>
  );
}
