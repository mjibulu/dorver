export type Sender = "visitor" | "agent" | "ai" | "system";

/**
 * `text` is what the sender wrote. `translation` is the other side's reading of it:
 * English for a visitor's message, the visitor's language for a reply.
 */
export interface Message {
  id: string;
  from: Sender;
  agentId?: string;
  text: string;
  translation?: string;
  image?: string;
  note?: boolean;
  at: number;
}

export type ShareState = "none" | "requested" | "active";

export interface Conversation {
  id: string;
  visitorId: string;
  departmentId: string;
  agentId: string | null;
  status: "open" | "resolved";
  spam: boolean;
  missed: boolean;
  priority: "normal" | "high";
  tags: string[];
  /** The AI agent answers until a person takes over. */
  ai: boolean;
  messages: Message[];
  createdAt: number;
  resolvedAt: number | null;
  agentReadAt: number;
  visitorReadAt: number;
  visitorTyping: string;
  agentTypingAt: number;
  share: ShareState;
  shareAt: number;
  rating: number | null;
  /** Set for a simulated visitor: which script, and how many of its lines were sent. */
  script: string | null;
  step: number;
}

export interface PageView {
  path: string;
  at: number;
}

export interface Visitor {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string;
  notes: string;
  country: string;
  countryName: string;
  city: string;
  lat: number;
  lon: number;
  language: "en" | "es" | "de" | "fr";
  source: string;
  device: string;
  online: boolean;
  since: number;
  pages: PageView[];
}

export interface Order {
  number: string;
  items: { product: string; quantity: number }[];
  total: number;
  status: "Processing" | "Shipped" | "Delivered";
  at: number;
}

export type Role = "Owner" | "Admin" | "Team lead" | "Agent";
export type ChatAccess = "Read and reply" | "Read only" | "No access";

export interface Member {
  id: string;
  name: string;
  email: string;
  role: Role;
  access: ChatAccess;
  available: boolean;
  departments: string[];
}

export interface Department {
  id: string;
  name: string;
  color: string;
  open: boolean;
  /** Words in a visitor's first message that send the chat here. */
  keywords: string[];
}

export interface SavedReply {
  id: string;
  shortcut: string;
  text: string;
}

export interface HelpText {
  id: string;
  title: string;
  text: string;
}

export interface WidgetSettings {
  name: string;
  welcome: string;
  color: string;
  position: "left" | "right";
  logo: string | null;
  calls: boolean;
}

export interface Call {
  conversationId: string;
  by: "visitor" | "agent";
  status: "ringing" | "active";
  at: number;
}

export interface State {
  startedAt: number;
  revision: number;
  visitors: Visitor[];
  conversations: Conversation[];
  members: Member[];
  departments: Department[];
  savedReplies: SavedReply[];
  widget: WidgetSettings;
  ai: { departments: string[]; helpTexts: HelpText[] };
  basket: { product: string; quantity: number }[];
  orders: Order[];
  call: Call | null;
  lastArrivalAt: number;
  lastScriptAt: number;
}
