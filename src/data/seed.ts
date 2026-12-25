import { newConversation } from "../store/reducer";
import type { Conversation, Department, Member, Message, Sender, State, Visitor } from "../types";
import { scripts } from "./scripts";

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export const ME = "sarah";

const members: Member[] = [
  { id: ME, name: "Sarah Stone", email: "sarah@northpine.example", role: "Owner", access: "Read and reply", available: true, departments: ["support", "sales", "billing"] },
  { id: "omar", name: "Omar Haddad", email: "omar@northpine.example", role: "Agent", access: "Read and reply", available: true, departments: ["support"] },
  { id: "lena", name: "Lena Fischer", email: "lena@northpine.example", role: "Team lead", access: "Read and reply", available: true, departments: ["support", "sales"] },
  { id: "tom", name: "Tom Reid", email: "tom@northpine.example", role: "Admin", access: "Read and reply", available: false, departments: ["billing"] },
];

const departments: Department[] = [
  { id: "support", name: "Support", color: "#1d5fa8", open: true, keywords: ["order", "delivery", "return", "broken"] },
  { id: "sales", name: "Sales", color: "#94136d", open: true, keywords: ["candle", "wholesale", "wedding", "gift", "unscented"] },
  { id: "billing", name: "Billing", color: "#a15c00", open: true, keywords: ["invoice", "billing", "refund", "payment", "tax"] },
];

type Person = [id: string, name: string, country: string, countryName: string, city: string, lat: number, lon: number, language: Visitor["language"], source: string, device: string, company?: string];

const people: Person[] = [
  ["alex", "Alex Johnson", "GB", "United Kingdom", "Bristol", 51.45, -2.59, "en", "Direct", "Chrome, Windows"],
  ["nora", "Nora Lindqvist", "SE", "Sweden", "Stockholm", 59.33, 18.07, "en", "google.com", "Safari, macOS", "Lindqvist Gifts"],
  ["jonas", "Jonas Weber", "DE", "Germany", "Berlin", 52.52, 13.4, "de", "instagram.com", "Safari, iPhone"],
  ["priya", "Priya Nair", "GB", "United Kingdom", "Leeds", 53.8, -1.55, "en", "Newsletter", "Edge, Windows", "Nair Interiors"],
  ["claire", "Claire Moreau", "FR", "France", "Lyon", 45.76, 4.84, "fr", "pinterest.com", "Chrome, Android"],
  ["marcus", "Marcus Hill", "US", "United States", "Denver", 39.74, -104.99, "en", "Direct", "Chrome, macOS"],
  ["yuki", "Yuki Tanaka", "JP", "Japan", "Osaka", 34.69, 135.5, "en", "google.com", "Safari, iPhone"],
  ["lucia", "Lucía Romero", "ES", "Spain", "Valencia", 39.47, -0.38, "es", "instagram.com", "Chrome, Android"],
  ["emma", "Emma Clarke", "AU", "Australia", "Melbourne", -37.81, 144.96, "en", "bing.com", "Firefox, Windows"],
  ["david", "David Okafor", "NG", "Nigeria", "Lagos", 6.52, 3.38, "en", "google.com", "Chrome, Android"],
  ["sofia", "Sofia Rossi", "IT", "Italy", "Milan", 45.46, 9.19, "en", "Newsletter", "Safari, macOS"],
  ["ben", "Ben Carter", "CA", "Canada", "Toronto", 43.65, -79.38, "en", "google.com", "Chrome, Windows"],
  ["ana", "Ana Souza", "BR", "Brazil", "São Paulo", -23.55, -46.63, "en", "pinterest.com", "Chrome, Android"],
  ["henrik", "Henrik Dahl", "NO", "Norway", "Oslo", 59.91, 10.75, "en", "google.com", "Chrome, macOS", "Dahl Studio"],
  ["chloe", "Chloé Martin", "FR", "France", "Paris", 48.86, 2.35, "fr", "instagram.com", "Safari, iPhone"],
  ["kofi", "Kofi Mensah", "GH", "Ghana", "Accra", 5.6, -0.19, "en", "Direct", "Chrome, Android"],
  ["isabel", "Isabel Costa", "PT", "Portugal", "Porto", 41.15, -8.61, "en", "pinterest.com", "Firefox, Windows"],
  ["daniel", "Daniel Kim", "KR", "South Korea", "Seoul", 37.57, 126.98, "en", "google.com", "Chrome, Windows"],
  ["mia", "Mia de Vries", "NL", "Netherlands", "Utrecht", 52.09, 5.12, "en", "Direct", "Safari, iPhone"],
];

const ONLINE: Record<string, [path: string, minutesAgo: number][]> = {
  emma: [["/products/shelf-set", 0.1], ["/", 1.5]],
  david: [["/products/bottle-vase", 0.2], ["/products/ceramic-candle", 1], ["/", 3]],
  sofia: [["/", 0.1]],
  lucia: [["/orders", 0.3], ["/account", 2]],
  isabel: [["/products/olive-stem", 0.4], ["/", 2]],
  daniel: [["/products/shelf-set", 0.6], ["/products/bottle-vase", 1.5], ["/", 4]],
  ben: [["/basket", 0.2], ["/products/olive-stem", 2], ["/products/shelf-set", 4], ["/", 5]],
};

type Line = [from: Sender, text: string, minutesAgo: number, extra?: Partial<Message>];

function chat(now: number, id: string, visitorId: string, departmentId: string, lines: Line[], more: Partial<Conversation> = {}): Conversation {
  const messages = lines.map(([from, text, minutesAgo, extra], index): Message => ({
    id: `${id}${index}`, from, text, at: now - minutesAgo * MINUTE,
    ...(from === "agent" ? { agentId: more.agentId ?? ME } : {}), ...extra,
  }));
  const last = messages.at(-1)?.at ?? now;
  return newConversation({ id, visitorId, departmentId, createdAt: messages[0]?.at ?? now, messages, agentReadAt: last, visitorReadAt: last, ...more });
}

function conversations(now: number): Conversation[] {
  const first = scripts[0]!;
  return [
    chat(now, "q7m2xk4bw", "nora", "sales", [["visitor", first.lines[0]!.text, 1]], { agentReadAt: 0, script: first.id, step: 1, tags: first.tags }),
    chat(now, "h3v9tn5cz", "lucia", "support", [
      ["visitor", "Hola, mi pedido pone \"entregado\", pero no lo tengo.", 26, { translation: "Hello, my order says \"delivered\", but I don't have it." }],
      ["system", "Assigned to Sarah Stone", 25],
      ["agent", "Sorry about that. I'm asking the carrier where it was left.", 24, { translation: "Lo siento. Voy a preguntar al transportista dónde lo dejaron." }],
      ["agent", "Carrier says it is with the neighbour at number 12.", 9, { note: true }],
      ["agent", "It's with your neighbour at number 12. Could you check there?", 8, { translation: "Lo tiene su vecino del número 12. ¿Puede preguntar allí?" }],
      ["visitor", "Voy a preguntar, un momento.", 6, { translation: "I'll ask, one moment." }],
    ], { agentId: ME, priority: "high", tags: ["delivery"] }),
    chat(now, "d8p4rf6ys", "ben", "sales", [
      ["visitor", "Do the shelf set and the single candle ship together?", 41],
      ["ai", "Yes. Everything you order together ships in one parcel.", 40],
      ["visitor", "And can you add a gift note?", 39],
      ["system", "Handed over by the AI agent", 39],
      ["agent", "Yes, write it in the order notes and we'll add a card by hand.", 35],
    ], { agentId: "lena", tags: ["gift"] }),
    chat(now, "t9c4hw7mz", "daniel", "support", [
      ["visitor", "Hi! Is the bottle vase safe to post to Seoul?", 58],
      ["ai", "Delivery takes two to four days in Europe and up to eight days elsewhere. It is free from $50.", 57],
      ["visitor", "Good, but can you pack it with extra padding?", 55],
      ["system", "Handed over by the AI agent", 55],
      ["agent", "Yes, we double-box all glass going overseas.", 51],
      ["visitor", "Perfect, ordering now.", 49],
    ], { agentId: ME, tags: ["delivery"] }),
    chat(now, "b3x6nq8ld", "isabel", "sales", [
      ["visitor", "How long does an olive stem last?", 96],
      ["agent", "Years, if you keep it out of direct sunlight.", 92],
      ["visitor", "Lovely. Could I get five in one box?", 90],
      ["agent", "Yes, five fit in the same box and ship for one price.", 88],
    ], { agentId: "lena" }),
    chat(now, "w5j9pv2ta", "henrik", "billing", [
      ["visitor", "Can you put our company name on the invoice?", 150],
      ["agent", "Done. The new invoice is in your account.", 141],
      ["visitor", "Got it, thanks.", 139],
    ], { agentId: ME, tags: ["invoice"] }),
    chat(now, "f8d2ky6ru", "chloe", "support", [
      ["visitor", "Bonjour, je voudrais changer mon adresse de livraison.", 210, { translation: "Hello, I'd like to change my delivery address." }],
      ["agent", "Of course. What is the new address?", 204, { translation: "Bien sûr. Quelle est la nouvelle adresse ?" }],
      ["visitor", "12 rue des Lilas, 75011 Paris.", 201, { translation: "12 rue des Lilas, 75011 Paris." }],
      ["agent", "Changed. Your parcel leaves tomorrow.", 198, { translation: "C'est fait. Votre colis part demain." }],
    ], { agentId: "omar", tags: ["address change"] }),
    chat(now, "m7g3cs5ye", "kofi", "sales", [
      ["visitor", "Do you have gift cards?", 265],
      ["agent", "Not yet, but we can wrap any order as a gift.", 260],
      ["visitor", "That works too.", 258],
    ], { agentId: "lena", tags: ["gift"] }),
    chat(now, "k5w8jc2ne", "david", "support", [
      ["visitor", "How do returns work?", 190],
      ["ai", "Send anything back within 30 days, unused and in its box. The refund arrives within five days.", 189],
      ["visitor", "Clear, thank you.", 188],
      ["system", "Conversation resolved", 180],
    ], { status: "resolved", resolvedAt: now - 180 * MINUTE, rating: 5 }),
    chat(now, "z4b7gt9xa", "sofia", "billing", [
      ["visitor", "I was charged twice for order #4790.", 320],
      ["agent", "I see both payments. I've refunded the second one, it takes up to five days.", 312],
      ["visitor", "Thanks for the quick help!", 310],
      ["system", "Conversation resolved", 309],
    ], { agentId: "tom", status: "resolved", resolvedAt: now - 309 * MINUTE, rating: 5, tags: ["refund"] }),
    chat(now, "r6y3mv8qh", "mia", "support", [["visitor", "Is anyone there? I have a question about delivery to Belgium.", 700]], { missed: true, tags: ["delivery"] }),
    chat(now, "n2f8wd7kp", "ana", "support", [["visitor", "Rank #1 on search engines in 7 days, guaranteed!!!", 900]], { spam: true }),
  ];
}

export function createState(now: number): State {
  return {
    startedAt: now,
    revision: 0,
    visitors: people.map(([id, name, country, countryName, city, lat, lon, language, source, device, company]) => {
      const pages = (ONLINE[id] ?? (id === "nora" ? [["/products/ceramic-candle", 0.2], ["/", 3]] as [string, number][] : [])).map(([path, minutes]) => ({ path, at: now - minutes * MINUTE }));
      return {
        id, name, country, countryName, city, lat, lon, language, source, device, company: company ?? "", phone: "", notes: "",
        email: `${name.split(" ")[0]!.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase()}@example.com`,
        online: pages.length > 0, since: pages.at(-1)?.at ?? now, pages,
      };
    }),
    conversations: conversations(now),
    members: structuredClone(members),
    departments: structuredClone(departments),
    savedReplies: [
      { id: "welcome", shortcut: "hello", text: "Hi, thanks for writing. How can I help?" },
      { id: "photo", shortcut: "photo", text: "Could you send me a photo of it?" },
      { id: "wait", shortcut: "wait", text: "Let me check that for you. One moment." },
      { id: "bye", shortcut: "bye", text: "Glad I could help. Have a good day!" },
    ],
    widget: { name: "North & Pine", welcome: "Hi there! How can we help?", color: "#94136d", position: "right", logo: null, calls: true },
    ai: {
      departments: ["support", "sales", "billing"],
      helpTexts: [
        { id: "tracking", title: "Order tracking", text: "Orders leave within one working day. You get a tracking link by email as soon as yours is on its way." },
        { id: "returns", title: "Returns", text: "Send anything back within 30 days, unused and in its box. The refund arrives within five days." },
        { id: "colours", title: "Candle colours", text: "It comes in ivory, warm clay and deep plum. Ivory is in stock and ready to ship." },
        { id: "delivery", title: "Delivery times and costs", text: "Delivery takes two to four days in Europe and up to eight days elsewhere. It is free from $50." },
        { id: "address", title: "Billing address", text: "Change your address in Account > Billing details. It will appear on your next invoice." },
      ],
    },
    basket: [],
    orders: [{ number: "4821", items: [{ product: "shelf-set", quantity: 1 }, { product: "olive-stem", quantity: 5 }], total: 129, status: "Processing", at: now - 2 * DAY }],
    call: null,
    lastArrivalAt: now,
    // The first new chat arrives about ten seconds after the demo starts.
    lastScriptAt: now - 25_000,
  };
}
