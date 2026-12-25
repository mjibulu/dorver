import { useMemo, useState } from "react";
import { geoMercator, geoPath } from "d3-geo";
import { MessageCircle, Search } from "lucide-react";
import { useNavigate } from "react-router";
import { feature } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import world from "world-atlas/countries-110m.json";
import { ME } from "../data/seed";
import { pageTitle } from "../data/shop";
import { dispatch, newId, useDemo } from "../store/store";
import type { Visitor } from "../types";
import { Avatar, Modal, submitted } from "../ui";
import { timer, useNow } from "../ui/format";
import { conversationPath } from "./inbox/lib";
import { VisitorDetails } from "./visitor-details";
import "./live-view.css";

const WIDTH = 960;
const HEIGHT = 700;
const topology = world as unknown as Topology<{ countries: GeometryCollection }>;
const countries = { ...feature(topology, topology.objects.countries), features: feature(topology, topology.objects.countries).features.filter((country) => country.id !== "010") };
// Cropped to the inhabited part of the world, from Alaska to New Zealand's longitude.
const projection = geoMercator().rotate([-17, 0]).center([0, 22]).scale(188).translate([WIDTH / 2, HEIGHT / 2]);
const shapes = countries.features.map((country) => geoPath(projection)(country) ?? "");

function WorldMap({ visitors, selected, onSelect }: { visitors: Visitor[]; selected: string | null; onSelect: (id: string) => void }) {
  const land = useMemo(() => shapes.map((shape, index) => <path key={index} d={shape} />), []);
  return (
    <div className="map">
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true">{land}</svg>
      {visitors.map((visitor) => {
        const [x, y] = projection([visitor.lon, visitor.lat]) ?? [0, 0];
        return (
          <button
            type="button" key={visitor.id} className="pin" aria-label={`${visitor.name}, ${visitor.city}`} data-tip={`${visitor.name}, ${visitor.city}`} data-side="top"
            aria-pressed={visitor.id === selected} style={{ left: `${(x / WIDTH) * 100}%`, top: `${(y / HEIGHT) * 100}%` }} onClick={() => onSelect(visitor.id)}
          ><Avatar name={visitor.name} size={32} /></button>
        );
      })}
    </div>
  );
}

function StartChat({ visitor, onClose }: { visitor: Visitor; onClose: () => void }) {
  const navigate = useNavigate();
  return (
    <Modal title={`Message ${visitor.name}`} onClose={onClose}>
      <form
        className="form"
        onSubmit={submitted(({ text = "" }) => {
          if (!text) return;
          const id = newId();
          dispatch({ type: "invite", id, messageId: newId(), visitorId: visitor.id, agentId: ME, text, at: Date.now() });
          void navigate(conversationPath(id));
        })}
      >
        <textarea className="input" name="text" aria-label="Message" rows={3} maxLength={500} required defaultValue="Hi, can I help you find something?" />
        <div className="form-actions"><button className="btn primary">Send</button></div>
      </form>
    </Modal>
  );
}

export function LiveView() {
  const { visitors, conversations } = useDemo();
  const navigate = useNavigate();
  const now = useNow();
  const [selected, setSelected] = useState<string | null>(null);
  const [writing, setWriting] = useState(false);
  const [query, setQuery] = useState("");
  const online = visitors.filter((visitor) => visitor.online).sort((one, two) => two.since - one.since);
  const shown = online.filter((visitor) => `${visitor.name} ${visitor.city} ${visitor.countryName} ${pageTitle(visitor.pages[0]?.path ?? "")}`.toLowerCase().includes(query.trim().toLowerCase()));
  const visitor = visitors.find((item) => item.id === selected);
  const open = conversations.findLast((item) => item.visitorId === selected && item.status === "open" && !item.spam);
  return (
    <div className="live">
      <section className="live-list" aria-label="Visitors online">
        <div className="live-head">
          <h1>Live view</h1><span className="chip success"><span className="dot on" />{online.length} online</span>
          <div className="search"><Search size={18} aria-hidden="true" /><input className="input" type="search" placeholder="Filter visitors" aria-label="Filter visitors" maxLength={100} value={query} onChange={(event) => setQuery(event.target.value)} /></div>
        </div>
        <ul>
          {shown.map((item) => (
            <li key={item.id}>
              <button type="button" className="live-row" aria-pressed={item.id === selected} onClick={() => setSelected(item.id)}>
                <Avatar name={item.name} size={40} online country={item.country} />
                <span className="ellipsis"><b>{item.name}</b><br /><span className="muted">{pageTitle(item.pages[0]?.path ?? "/")}</span></span>
                <span className="spacer" /><span className="muted live-time">{timer(now - item.since)}</span>
              </button>
            </li>
          ))}
        </ul>
        {!shown.length && <p className="empty">No visitors</p>}
      </section>
      <div className="live-map">
        <WorldMap visitors={shown} selected={selected} onSelect={setSelected} />
      </div>
      {visitor && (
        <div className="live-details">
          <VisitorDetails visitor={visitor} onClose={() => setSelected(null)} />
          <button type="button" className="btn primary" disabled={!visitor.online && !open} onClick={() => { if (open) void navigate(conversationPath(open.id)); else setWriting(true); }}>
            <MessageCircle size={16} aria-hidden="true" />{open ? "Open conversation" : "Start conversation"}
          </button>
        </div>
      )}
      {writing && visitor && <StartChat visitor={visitor} onClose={() => setWriting(false)} />}
    </div>
  );
}
