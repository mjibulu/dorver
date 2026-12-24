const $ = (id) => document.getElementById(id);
const day = (offset) => new Date(Date.now() + offset * 864e5).toLocaleDateString("en", { dateStyle: "medium" });
const clock = (date) => date.toLocaleTimeString("en", { hour: "numeric", minute: "2-digit" });

const PAGES = { product: "/products/ceramic-candle", order: "/orders/4821", account: "/account" };
const SHOP = {
  product: `<img src="assets/candle.webp" alt="" width="160" height="160"><p class="name">Ceramic candle</p><p class="sub">$34.00</p>
    <ul aria-label="Colours"><li style="--dot:#f1ead9">Ivory</li><li style="--dot:#b9745a">Warm clay</li><li style="--dot:#46213f">Deep plum</li></ul>`,
  order: `<img src="assets/candle.webp" alt="" width="160" height="160"><p class="name">Order #4821</p><p class="sub">Placed ${day(-2)} · $129.00</p>
    <ol><li style="--dot:var(--input)">Order placed</li><li aria-current="step">Processing</li><li>Shipped</li><li>Delivered</li></ol>`,
  account: `<p class="name">Account</p><p class="sub">Billing address</p><p>Alex Johnson<br>24 Harbour Lane, Bristol BS1 5TT</p>`,
};
const SCENARIOS = {
  order: {
    page: "order", department: "Support",
    question: "Hi, where's my order #4821?",
    reply: "Your order is packed and due to arrive tomorrow. We'll send you tracking details once it ships.",
  },
  product: {
    page: "product", department: "Sales",
    question: "Hola, ¿la vela de cerámica viene en otros colores?",
    questionEnglish: "Hi, does the ceramic candle come in other colours?",
    reply: "It comes in ivory, warm clay and deep plum. Ivory is in stock and ready to ship.",
    replySpanish: "Viene en marfil, arcilla cálida y ciruela oscura. El marfil está en stock y listo para enviar.",
  },
  billing: {
    page: "account", department: "Billing",
    question: "How do I update my billing address?",
    reply: "Change your address in Account > Billing details. It will appear on your next invoice.",
  },
};

let state;
let typingTimer;
let tabTimer;

function node(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

function icon(name) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  const use = document.createElementNS("http://www.w3.org/2000/svg", "use");
  use.setAttribute("href", `#i-${name}`);
  svg.setAttribute("aria-hidden", "true");
  svg.append(use);
  return svg;
}

function bubble(text, mine, lang) {
  const wrap = node("div", `msg${mine ? " mine" : ""}`);
  const body = node("div", "bubble", text);
  if (lang) body.lang = lang;
  wrap.append(body);
  return wrap;
}

function translation(text, lang) {
  const line = node("div", "under");
  line.append(icon("languages"), "Sample translation");
  const body = node("span", "translated under", text);
  body.lang = lang;
  return [line, body];
}

function note(name, text) {
  const line = node("p", "note");
  if (name) line.append(icon(name));
  line.append(text);
  return line;
}

const scrollDown = (log) => { log.scrollTop = log.scrollHeight; };
const grow = (field) => { field.style.height = "auto"; if (field.scrollHeight) field.style.height = `${Math.min(field.scrollHeight, 100)}px`; };

function renderVisitorLog() {
  const items = [bubble("Hi there! How can we help?")];
  const last = state.messages.at(-1);
  for (const message of state.messages) {
    const mine = message.from === "visitor";
    const item = bubble(message.foreign ?? message.text, mine, message.foreign && "es");
    if (mine && message === last) {
      const seen = node("div", "under");
      seen.append(icon("check-check"), "Seen");
      item.append(seen);
    }
    items.push(item);
  }
  if (state.agentTyping) {
    const dots = node("div", "msg");
    const body = node("div", "bubble dots");
    body.append(node("i"), node("i"), node("i"));
    body.setAttribute("aria-label", "Agent is typing");
    body.setAttribute("role", "img");
    dots.append(body);
    items.push(dots);
  }
  if (state.resolved) items.push(note("circle-check", "Conversation resolved"));
  $("visitor-log").replaceChildren(...items);
  scrollDown($("visitor-log"));
}

function renderAgentLog() {
  const items = state.messages.map((message) => {
    const mine = message.from === "agent";
    // Each side reads its own language first; the other one follows as the translation.
    const item = mine ? bubble(message.text, true) : bubble(message.foreign ?? message.text, false, message.foreign && "es");
    if (message.foreign) item.append(...(mine ? translation(message.foreign, "es") : translation(message.text, "en")));
    if (mine) {
      const sent = node("div", "under");
      sent.append(icon("check"), "Sent");
      item.append(sent);
    }
    return item;
  });
  if (state.resolved) items.push(note("circle-check", "Conversation resolved"));
  if (state.visitorTyping) {
    const preview = bubble(state.visitorTyping);
    preview.classList.add("typing");
    preview.append(node("div", "under", "Typing, not sent yet"));
    items.push(preview);
  }
  if (!items.length) items.push(note("", "No messages yet."));
  $("agent-log").replaceChildren(...items);
  scrollDown($("agent-log"));
}

function render() {
  const last = state.messages.at(-1);
  const answered = state.messages.some((message) => message.from === "agent");
  renderVisitorLog();
  renderAgentLog();

  $("row").hidden = !last;
  if (last) {
    $("row-preview").textContent = `${last.from === "agent" ? "You: " : ""}${last.text}`;
    $("row-time").textContent = clock(last.at);
  }
  $("department").textContent = SCENARIOS[state.scenario].department;
  const status = state.resolved ? "Resolved" : answered ? "Open" : "New";
  $("status").hidden = !last;
  $("status").textContent = status;
  $("status").dataset.status = status;
  $("resolve").hidden = !answered;
  $("resolve").textContent = state.resolved ? "Reopen" : "Resolve";

  const unread = state.messages.filter((message) => message.from === "agent").length - state.read;
  $("badge").hidden = state.open || unread < 1;
  $("badge").textContent = unread;
  $("agent-input").disabled = !last;
  updateSend();
}

function updateSend() {
  $("visitor-form").querySelector("button").disabled = !$("visitor-input").value.trim();
  $("agent-form").querySelector("button").disabled = !state.messages.length || !$("agent-input").value.trim();
}

function openPage(page) {
  if (state.page !== page) state.visited.unshift(page);
  state.page = page;
  $("shop").innerHTML = SHOP[page];
  for (const button of document.querySelectorAll("[data-page]")) {
    if (button.dataset.page === page) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  }
  $("v-page").textContent = PAGES[page];
  $("v-history").replaceChildren(...state.visited.slice(0, 5).map((item) => node("li", "", PAGES[item])));
}

function setOpen(open) {
  state.open = open;
  if (open) state.read = state.messages.filter((message) => message.from === "agent").length;
  $("widget").hidden = !open;
  $("launcher").setAttribute("aria-expanded", open);
  $("launcher").setAttribute("aria-label", open ? "Close chat" : "Open chat");
  render();
}

function showTab(tab) {
  clearTimeout(tabTimer);
  document.querySelector(".views").dataset.tab = tab;
  for (const name of ["customer", "agent"]) {
    $(`tab-${name}`).setAttribute("aria-selected", name === tab);
    $(`tab-${name}`).tabIndex = name === tab ? 0 : -1;
  }
  scrollDown($("visitor-log"));
  scrollDown($("agent-log"));
  grow($("visitor-input"));
  grow($("agent-input"));
}

/** On narrow screens the views take turns, so a sent message moves to the side that receives it. */
function follow(tab) {
  clearTimeout(tabTimer);
  if (matchMedia("(max-width: 1100px)").matches) tabTimer = setTimeout(() => showTab(tab), 800);
}

function start(scenario) {
  clearTimeout(typingTimer);
  state = { scenario, messages: [], page: null, visited: [], since: Date.now(), open: true, read: 0, resolved: false, visitorTyping: "", agentTyping: false };
  for (const button of document.querySelectorAll("[data-scenario]")) button.setAttribute("aria-pressed", button.dataset.scenario === scenario);
  $("visitor-input").value = SCENARIOS[scenario].question;
  $("agent-input").value = "";
  openPage(SCENARIOS[scenario].page);
  showTab("customer");
  setOpen(true);
  grow($("visitor-input"));
  grow($("agent-input"));
}

function sendVisitor() {
  const text = $("visitor-input").value.trim();
  if (!text) return;
  const sample = SCENARIOS[state.scenario];
  const translated = text === sample.question && sample.questionEnglish;
  state.messages.push({ from: "visitor", text: translated || text, foreign: translated ? text : undefined, at: new Date() });
  state.visitorTyping = "";
  state.resolved = false;
  $("visitor-input").value = "";
  if (text === sample.question && !$("agent-input").value) $("agent-input").value = sample.reply;
  render();
  grow($("visitor-input"));
  grow($("agent-input"));
  follow("agent");
}

function sendAgent() {
  const text = $("agent-input").value.trim();
  if (!text || !state.messages.length) return;
  const sample = SCENARIOS[state.scenario];
  state.messages.push({ from: "agent", text, foreign: text === sample.reply ? sample.replySpanish : undefined, at: new Date() });
  clearTimeout(typingTimer);
  state.agentTyping = false;
  if (state.open) state.read += 1;
  $("agent-input").value = "";
  render();
  grow($("agent-input"));
  follow("customer");
}

for (const [form, field, send] of [["visitor-form", "visitor-input", sendVisitor], ["agent-form", "agent-input", sendAgent]]) {
  $(form).addEventListener("submit", (event) => { event.preventDefault(); $(field).focus(); send(); });
  $(field).addEventListener("keydown", (event) => {
    if (event.key === "Enter" && !event.shiftKey && !event.isComposing) { event.preventDefault(); send(); }
  });
}
$("visitor-input").addEventListener("input", (event) => {
  state.visitorTyping = event.target.value.trim();
  grow(event.target);
  renderAgentLog();
  updateSend();
});
$("agent-input").addEventListener("input", (event) => {
  clearTimeout(typingTimer);
  state.agentTyping = Boolean(event.target.value.trim());
  typingTimer = setTimeout(() => { state.agentTyping = false; renderVisitorLog(); }, 3000);
  grow(event.target);
  renderVisitorLog();
  updateSend();
});
$("resolve").addEventListener("click", () => { state.resolved = !state.resolved; render(); });
$("launcher").addEventListener("click", () => setOpen(!state.open));
$("widget-close").addEventListener("click", () => { setOpen(false); $("launcher").focus(); });
$("restart").addEventListener("click", () => start(state.scenario));
document.querySelectorAll("[data-scenario]").forEach((button) => button.addEventListener("click", () => start(button.dataset.scenario)));
document.querySelectorAll("[data-page]").forEach((button) => button.addEventListener("click", () => openPage(button.dataset.page)));
for (const tab of ["customer", "agent"]) {
  $(`tab-${tab}`).addEventListener("click", () => showTab(tab));
  $(`tab-${tab}`).addEventListener("keydown", (event) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    const other = tab === "agent" ? "customer" : "agent";
    showTab(other);
    $(`tab-${other}`).focus();
  });
}

function themeLabel() {
  const label = document.documentElement.dataset.theme === "dark" ? "Light theme" : "Dark theme";
  $("theme").setAttribute("aria-label", label);
  $("theme").dataset.tip = label;
}
$("theme").addEventListener("click", () => {
  const theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = theme;
  try { localStorage.setItem("theme", theme); } catch { /* The choice lasts for this visit. */ }
  themeLabel();
});

const viewer = $("viewer");
document.querySelectorAll(".screens button").forEach((button) => button.addEventListener("click", () => {
  const image = button.querySelector("img");
  viewer.querySelector("img").src = image.src;
  viewer.querySelector("img").alt = image.alt;
  viewer.showModal();
}));
$("viewer-close").addEventListener("click", () => viewer.close());
viewer.addEventListener("click", (event) => { if (event.target === viewer) viewer.close(); });

$("v-delivery").textContent = day(1);
setInterval(() => {
  const seconds = Math.floor((Date.now() - state.since) / 1000);
  $("v-time").textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}, 1000);
themeLabel();
start("order");
