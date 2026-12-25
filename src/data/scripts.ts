import type { Visitor } from "../types";

interface Line {
  text: string;
  /** English reading of a line in another language. */
  en?: string;
  /** Reply suggested to the agent, and its translation for the visitor. */
  reply: string;
  replyTranslation?: string;
}

export interface Script {
  id: string;
  visitorId: string;
  tags: string[];
  high?: boolean;
  rating: number;
  lines: Line[];
}

/** What the simulated visitors write. Each line after the first waits for an agent's reply. */
export const scripts: Script[] = [
  {
    id: "wholesale", visitorId: "nora", tags: ["wholesale"], rating: 5,
    lines: [
      { text: "Hi, do you offer wholesale prices? I run a small gift store and would like 40 candles.", reply: "Yes. From 24 pieces you get 30% off. Shall I send you a quote for 40?" },
      { text: "That would be great. Could they arrive before 20 January?", reply: "They can. If you confirm this week, they arrive by 16 January." },
      { text: "Perfect, send it to my email please.", reply: "The quote is on its way to your inbox." },
    ],
  },
  {
    id: "broken", visitorId: "jonas", tags: ["damaged"], high: true, rating: 5,
    lines: [
      {
        text: "Hallo, meine Vase ist heute zerbrochen angekommen. Was kann ich tun?",
        en: "Hello, my vase arrived broken today. What can I do?",
        reply: "I'm sorry about that. I'll send you a new one today, free of charge. You don't need to return the broken one.",
        replyTranslation: "Das tut mir leid. Ich schicke Ihnen heute kostenlos eine neue. Die zerbrochene müssen Sie nicht zurücksenden.",
      },
      {
        text: "Super, vielen Dank! Bekomme ich eine Sendungsnummer?",
        en: "Great, thank you! Will I get a tracking number?",
        reply: "Yes, by email this evening.",
        replyTranslation: "Ja, heute Abend per E-Mail.",
      },
    ],
  },
  {
    id: "invoice", visitorId: "priya", tags: ["invoice"], rating: 4,
    lines: [
      { text: "Can you put my company's tax number on the invoice for my last order?", reply: "Of course. Send me the number and I'll issue a new invoice." },
      { text: "It's GB 123 4567 89.", reply: "Done. The new invoice is in your account under Orders." },
      { text: "Got it, thanks!", reply: "You're welcome. Have a good day!" },
    ],
  },
  {
    id: "wedding", visitorId: "claire", tags: ["event"], rating: 5,
    lines: [
      {
        text: "Bonjour, je cherche 60 bougies pour un mariage en mai. C'est possible ?",
        en: "Hello, I'm looking for 60 candles for a wedding in May. Is that possible?",
        reply: "Yes, with pleasure. We need three weeks for 60 candles, so May is no problem.",
        replyTranslation: "Oui, avec plaisir. Il nous faut trois semaines pour 60 bougies, donc mai ne pose aucun problème.",
      },
      {
        text: "Peut-on graver les prénoms dessus ?",
        en: "Can the names be engraved on them?",
        reply: "Yes, engraving costs $4 per candle.",
        replyTranslation: "Oui, la gravure coûte 4 $ par bougie.",
      },
    ],
  },
  {
    id: "address", visitorId: "marcus", tags: ["address change"], high: true, rating: 4,
    lines: [
      { text: "I typed the wrong house number in my order five minutes ago. Can you still change it?", reply: "Yes, it hasn't left yet. What is the right number?" },
      { text: "It should be 48, not 84.", reply: "Changed to 48. You'll get a new confirmation by email." },
    ],
  },
  {
    id: "scent", visitorId: "yuki", tags: ["product"], rating: 5,
    lines: [
      { text: "Is there an unscented version? My partner is sensitive to perfume.", reply: "All of our candles are unscented, so any of them will do." },
      { text: "Oh nice, then I'll take the shelf set.", reply: "Good choice. It ships today if you order before 3 pm." },
    ],
  },
];

/** The questions offered in the shop's chat. */
export const samples = [
  {
    label: "Track an order",
    text: "Hi, where's my order #4821?",
    reply: "Your order is packed and due to arrive tomorrow. We'll send you tracking details once it ships.",
  },
  {
    label: "Ask in Spanish",
    text: "Hola, ¿la vela de cerámica viene en otros colores?",
    en: "Hi, does the ceramic candle come in other colours?",
    reply: "It comes in ivory, warm clay and deep plum. Ivory is in stock and ready to ship.",
    replyTranslation: "Viene en marfil, arcilla cálida y ciruela oscura. El marfil está en stock y listo para enviar.",
  },
  {
    label: "Update billing details",
    text: "How do I update my billing address?",
    reply: "Change your address in Account > Billing details. It will appear on your next invoice.",
  },
  { label: "Talk to a person", text: "Can I talk to a person?", reply: "Hi Alex, I'm here. How can I help?" },
] satisfies (Line & { label: string })[];

const lines: Line[] = [...scripts.flatMap((script) => script.lines), ...samples];

/** The prepared English reading of a visitor's message, if there is one. */
export const translateToEnglish = (text: string) => lines.find((line) => line.text === text)?.en;

/** The prepared translation of a reply for this visitor's message. */
export const translateReply = (question: string | undefined, reply: string) =>
  lines.find((line) => line.text === question && line.reply === reply)?.replyTranslation;

export const preparedReply = (question: string) => lines.find((line) => line.text === question)?.reply;

export const languageNames: Record<Visitor["language"], string> = { en: "English", es: "Spanish", de: "German", fr: "French" };
