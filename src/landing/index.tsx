import { useState, type ReactNode } from "react";
import {
  AppWindow, ArrowRight, Bot, Boxes, Building2, Check, Database, FileText, Github, Globe, Headphones, Languages, MessageCircle, MicOff, MonitorUp,
  Moon, MousePointer2, Palette, Phone, PhoneOff, Radio, Send, Server, ShoppingBag, Smartphone, Sun, Workflow, type LucideIcon,
} from "lucide-react";
import { Link } from "react-router";
import { asset } from "../data/shop";
import { createState } from "../data/seed";
import { ShopScreen } from "../shop/screen";
import { Avatar, Dots, IconButton, Modal } from "../ui";
import { Flag } from "../ui/flag";
import "./landing.css";

const REPOSITORY = "https://github.com/mjibulu/dorver";
const people = createState(Date.now()).visitors;
const person = (id: string) => people.find((visitor) => visitor.id === id)!;

function ChooseView({ onClose }: { onClose: () => void }) {
  const views = [
    { to: "/shop", title: "Write as a customer", icon: ShoppingBag, image: "start-shop.webp" },
    { to: "/workspace", title: "Answer as an agent", icon: Headphones, image: "start-workspace.webp" },
    { to: "/side-by-side", title: "See both sides", icon: AppWindow, image: "start-both.webp" },
  ];
  return (
    <Modal title="Choose a view" className="choose" onClose={onClose}>
      <ul className="choices">
        {views.map(({ to, title, icon: Icon, image }) => (
          <li key={to}>
            <Link to={to}>
              <span className="choice-image"><img src={asset(image)} alt="" width="960" height="600" /></span>
              <span className="choice-title"><i><Icon size={18} aria-hidden="true" /></i>{title}<ArrowRight size={18} aria-hidden="true" /></span>
            </Link>
          </li>
        ))}
      </ul>
    </Modal>
  );
}

const ChatButton = ({ children, className = "", onClick }: { children: ReactNode; className?: string; onClick: () => void }) => (
  <button type="button" className={`cta ${className}`} onClick={onClick}>{children}<i><ArrowRight size={18} aria-hidden="true" /></i></button>
);

const Wave = () => <span className="wave" aria-hidden="true">{[8, 16, 26, 14, 34, 22, 40, 28, 16, 36, 24, 12, 30, 18, 10].map((height, index) => <i key={index} style={{ height, animationDelay: `${index * -130}ms` }} />)}</span>;

const Says = ({ mine, children }: { mine?: boolean; children: ReactNode }) => <p className={`says${mine ? " mine" : ""}`}>{children}</p>;

const ways: { key: string; title: string; text: string; icon: LucideIcon; stage: ReactNode }[] = [
  {
    key: "chat", title: "Live chat", text: "Read a message while the customer is still typing it.", icon: MessageCircle,
    stage: (
      <div className="talk">
        <Says>I just placed an order.</Says><Says mine>Thanks! How can I help?</Says>
        <div className="says preview"><small>Typing, not sent yet</small>I entered the wrong delivery addr<span className="caret" /></div>
      </div>
    ),
  },
  {
    key: "call", title: "Audio calls", text: "Move from a chat to a call without leaving the page.", icon: Phone,
    stage: (
      <div className="call-card">
        <Avatar name="Lucía Romero" size={84} country="ES" /><b>Lucía Romero</b><span>04:12</span><Wave />
        <div aria-hidden="true"><i><MicOff size={20} /></i><i className="end"><PhoneOff size={20} /></i></div>
      </div>
    ),
  },
  {
    key: "screen", title: "Screen sharing", text: "The customer chooses to share, and stops at any time.", icon: MonitorUp,
    stage: <div className="shared"><ShopScreen path="/products/bottle-vase" visitor={person("emma")} /><span className="pointer" aria-hidden="true"><MousePointer2 size={22} />Emma</span></div>,
  },
  {
    key: "translation", title: "Translation", text: "Both sides write and read in their own language.", icon: Languages,
    stage: (
      <div className="two">
        <div><header><Flag country="ES" />Customer</header><Says mine>¿Dónde está mi pedido?</Says><Says>Llega mañana por la mañana.</Says></div>
        <div><header><Flag country="GB" />Agent</header><Says>Where is my order?</Says><Says mine>It arrives tomorrow morning.</Says></div>
      </div>
    ),
  },
  {
    key: "ai", title: "AI agent", text: "Answers from your help texts and hands over to a person.", icon: Bot,
    stage: (
      <div className="talk">
        <Says>How do returns work?</Says>
        <div className="says mine"><small><Bot size={14} aria-hidden="true" />AI agent</small>Send anything back within 30 days, unused and in its box.</div>
        <div className="source"><FileText size={18} aria-hidden="true" /><span><b>Your help text: Returns</b>30 days, unused, in its box. Refund within five days.</span></div>
      </div>
    ),
  },
  {
    key: "visitors", title: "Live visitors", text: "See who is on your site and write first.", icon: Radio,
    stage: (
      <ul className="visitors">
        {[["daniel", "Shelf set", "4:07"], ["isabel", "Olive stem", "2:10"], ["ben", "Basket", "5:31"], ["sofia", "Home", "0:12"]].map(([id, page, time]) => (
          <li key={id}><Avatar name={person(id!).name} size={42} online country={person(id!).country} /><span><b>{person(id!).name}</b>{page}</span><time>{time}</time></li>
        ))}
      </ul>
    ),
  },
];

function Ways({ onTry }: { onTry: () => void }) {
  const [active, setActive] = useState(0);
  const way = ways[active]!;
  return (
    <section className="band" id="ways" aria-labelledby="ways-title">
      <div className="wrap">
        <h2 id="ways-title">Chat, call or <em>share a screen</em></h2>
        <div className="ways">
          <div className="way-tabs" role="tablist" aria-label="Ways to talk" aria-orientation="vertical">
            {ways.map(({ key, title, text, icon: Icon }, index) => (
              <button
                key={key} id={`way-${key}`} type="button" role="tab" aria-selected={index === active} aria-controls="way-stage" tabIndex={index === active ? 0 : -1} onClick={() => setActive(index)}
                onKeyDown={(event) => {
                  const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
                  if (!step) return;
                  event.preventDefault();
                  const next = (index + step + ways.length) % ways.length;
                  setActive(next);
                  document.getElementById(`way-${ways[next]!.key}`)?.focus();
                }}
              >
                <i><Icon size={20} aria-hidden="true" /></i><span><b>{title}</b><small>{text}</small></span>
              </button>
            ))}
          </div>
          <div className={`stage stage-${way.key}`} id="way-stage" role="tabpanel" aria-labelledby={`way-${way.key}`} key={way.key}>{way.stage}</div>
        </div>
        <ChatButton onClick={onTry}>Try the chat</ChatButton>
      </div>
    </section>
  );
}

const Node = ({ icon: Icon, title, text }: { icon: LucideIcon; title: string; text: string }) => <li><Icon size={20} aria-hidden="true" /><b>{title}</b><span>{text}</span></li>;

export default function Landing({ theme, setTheme }: { theme: string; setTheme: (theme: string) => void }) {
  const [choosing, setChoosing] = useState(false);
  const other = theme === "dark" ? "light" : "dark";
  const choose = () => setChoosing(true);
  const go = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  return (
    <div className="landing">
      <header className="site-head">
        <Link className="site-brand" to="/">
          <img className="light-only" src={asset("dorver-logo.svg")} alt="" width="26" height="28" /><img className="dark-only" src={asset("dorver-logo-dark-background.svg")} alt="" width="26" height="28" />Dorver
        </Link>
        <nav aria-label="Main">
          <button type="button" onClick={() => go("chat")}>Chat</button><button type="button" onClick={() => go("ways")}>Features</button><button type="button" onClick={() => go("engineering")}>Engineering</button>
        </nav>
        <div>
          <IconButton label={other === "dark" ? "Dark theme" : "Light theme"} side="end" onClick={() => setTheme(other)}>{other === "dark" ? <Moon size={19} /> : <Sun size={19} />}</IconButton>
          <a className="icon-btn" href={REPOSITORY} aria-label="GitHub" data-tip="GitHub" data-side="end"><Github size={19} /></a>
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="wrap">
            <h1>Smart communication for <em>web and mobile apps.</em></h1>
            <p>Talk to customers by chat, audio call and screen sharing, each in their own language.</p>
            <div className="hero-actions">
              <ChatButton onClick={choose}>Try the chat</ChatButton>
              <button type="button" className="cta quiet" onClick={() => go("ways")}>See the features</button>
            </div>
          </div>
          <div className="hero-stage" aria-hidden="true">
            <div className="hero-window">
              <img className="light-only" src={asset("hero-light.webp")} alt="" width="1440" height="844" /><img className="dark-only" src={asset("hero-dark.webp")} alt="" width="1440" height="844" />
            </div>
            <div className="hero-phone"><img src={asset("hero-phone.webp")} alt="" width="390" height="780" /></div>
            <div className="float float-call"><Avatar name="Nora Lindqvist" size={44} country="SE" /><span><b>Nora Lindqvist</b>Audio call</span><Wave /></div>
            <div className="float float-visitor"><Avatar name="Daniel Kim" size={44} country="KR" online /><span><b>Daniel Kim</b>Looking at Shelf set</span></div>
          </div>
          <ul className="works-with wrap" aria-label="Works with">
            {([["Websites", Globe], ["Web apps", AppWindow], ["iOS and Android", Smartphone], ["WordPress", FileText], ["WooCommerce", ShoppingBag]] as const).map(([name, Icon]) => <li key={name}><Icon size={20} aria-hidden="true" />{name}</li>)}
          </ul>
        </section>

        <section className="wrap" id="chat" aria-labelledby="chat-title">
          <div className="chat-card">
            <div className="chat-copy">
              <span className="chat-icon"><MessageCircle size={26} aria-hidden="true" /></span>
              <h2 id="chat-title">Dorver Chat</h2>
              <p>A chat widget for your website and an inbox for your team, on web and mobile.</p>
              <ul>{["Live chat, calls and screen sharing", "AI agent and translation", "Departments and routing", "Your logo and colours"].map((text) => <li key={text}><Check size={16} strokeWidth={3} aria-hidden="true" />{text}</li>)}</ul>
              <ChatButton className="light" onClick={choose}>Open Chat</ChatButton>
            </div>
            <div className="chat-scene" aria-hidden="true">
              <img src={asset("start-workspace.webp")} alt="" width="800" height="640" />
              <div className="mini-widget">
                <header><span className="w-stack"><Avatar name="Sarah Stone" size={34} /><Avatar name="Omar Haddad" size={34} /><Avatar name="Lena Fischer" size={34} /></span><b>North &amp; Pine</b></header>
                <div className="talk"><Says>Hi there! How can we help?</Says><Says mine>Can you wrap it as a gift?</Says><Says>Yes, with a card.</Says><Says mine><Dots label="" /></Says></div>
                <footer>Write a message<i><Send size={16} /></i></footer>
              </div>
            </div>
          </div>
        </section>

        <Ways onTry={choose} />

        <section className="wrap" aria-labelledby="team-title">
          <h2 id="team-title">Work as <em>a team</em></h2>
          <div className="bento">
            <article className="routing">
              <h3>Routing</h3>
              <div className="route" aria-hidden="true"><span><MessageCircle size={18} />“Where is my invoice?”</span><i /><span className="on"><Workflow size={18} />invoice</span><i /><span><Building2 size={18} />Billing</span></div>
            </article>
            <article className="report">
              <h3>Reports</h3>
              <div className="bars" aria-hidden="true">{[38, 56, 47, 72, 64, 90, 78].map((height, index) => <i key={index} style={{ height: `${height}%` }} />)}</div>
            </article>
            <article className="brand-card">
              <h3>Your brand</h3>
              <div className="brands" aria-hidden="true">{["#94136d", "#2f5d43", "#1d3f72", "#a2452d"].map((color) => <span key={color} style={{ background: color }}><MessageCircle size={22} /></span>)}<Palette size={22} /></div>
            </article>
            <article className="orders-card">
              <h3>Orders beside the chat</h3>
              <div className="order-mini" aria-hidden="true"><img src={asset("bottle.webp")} alt="" /><span><b>#4821</b>2 × Bottle vase</span><span className="chip warning">Processing</span></div>
            </article>
          </div>
        </section>

        <section className="engineering" id="engineering" aria-labelledby="engineering-title">
          <div className="wrap">
            <h2 id="engineering-title">How it is <em>made</em></h2>
            <div className="diagram">
              <ul aria-label="Apps"><Node icon={AppWindow} title="Workspace" text="Next.js, React" /><Node icon={MessageCircle} title="Widget" text="Preact, Shadow DOM" /><Node icon={Smartphone} title="Mobile app" text="React Native, Expo" /><Node icon={FileText} title="WordPress plugin" text="PHP" /></ul>
              <ArrowRight size={26} aria-hidden="true" />
              <ul aria-label="Services"><Node icon={Server} title="API and sockets" text="Express, Socket.IO" /><Node icon={Phone} title="Calls" text="WebRTC, TURN" /><Node icon={Workflow} title="Background jobs" text="BullMQ" /></ul>
              <ArrowRight size={26} aria-hidden="true" />
              <ul aria-label="Data"><Node icon={Database} title="PostgreSQL" text="Drizzle" /><Node icon={Boxes} title="Redis" text="Events and queues" /></ul>
            </div>
          </div>
        </section>

        <section className="wrap last" aria-labelledby="last-title">
          <div>
            <h2 id="last-title">Start a conversation</h2>
            <ChatButton onClick={choose}>Try the chat</ChatButton>
          </div>
          <div className="faces" aria-hidden="true">{["nora", "daniel", "lucia", "kofi", "yuki", "chloe", "ben"].map((id) => <Avatar key={id} name={person(id).name} size={72} country={person(id).country} />)}</div>
        </section>
      </main>
      <footer className="site-foot wrap"><span>© 2026 Dorver</span><a href={REPOSITORY}>GitHub</a></footer>
      {choosing && <ChooseView onClose={() => setChoosing(false)} />}
    </div>
  );
}
