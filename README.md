<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="public/dorver-logo-dark-background.svg">
    <img src="public/dorver-logo.svg" alt="Dorver" height="44">
  </picture>
</p>

<h3 align="center">Smart communication for web and mobile apps.</h3>

<p align="center">
  <a href="https://mjibulu.github.io/dorver/"><b>Open the demo</b></a>
</p>

<p align="center">
  <a href="https://mjibulu.github.io/dorver/"><img src="media/demo.gif" alt="The start page and the choice of views, then a customer who asks a question in Spanish, an answer from the AI agent and a reply from a person in the workspace."></a>
</p>

Live chat widget and a workspace to answer customers, with audio calls, screen sharing, translation and an AI agent.

The demo runs in your browser on sample data.

## Try this

1. Choose **Try the chat**, then **See both sides**, and ask something in the shop. The conversation appears in the workspace.
2. Type in the shop without sending. The agent already sees the text.
3. Open **Live view**, pick a visitor and start a conversation.
4. Change the colour in **Widget setup** and look at the shop again.
5. Add a help text in **AI assistant**, then ask about it in the shop.

The shop and the workspace also stay in step in two separate windows.

## What Dorver Chat does

- Real-time visitor tracking and proactive chat
- Live typing preview
- Audio calls in the browser
- Screen sharing that the visitor controls
- An AI agent that answers from your own help content and hands over to a person
- Suggested replies and summaries for agents
- Two-way message translation
- White-label widget
- WooCommerce customer and order details beside the chat

In the demo, AI answers and translations are prepared samples, calls are simulated and the microphone is never used.

## How the product works

```mermaid
flowchart LR
  widget[Website widget<br>Preact, Shadow DOM] --> api
  web[Workspace<br>Next.js, React] --> api
  mobile[Mobile app<br>React Native, Expo] --> api
  wp[WordPress plugin<br>PHP] --> api
  api[API and sockets<br>Express, Socket.IO] --> pg[(PostgreSQL)]
  api <--> redis[(Redis)]
  redis --> worker[Background jobs<br>BullMQ]
  worker --> pg
```

- **PostgreSQL holds the truth.** Redis passes events between server processes, and a client that reconnects fetches the current state, so a lost event does not lose a message.
- **The widget stays out of the page's way.** A small loader starts it, and Shadow DOM keeps its styles and the website's apart.
- **Calls and screen sharing use WebRTC**, with a TURN relay for networks that block direct connections.

The product's source is private. This repository holds the demo, which was written separately.

## How the demo works

React 19, TypeScript and Vite, with no backend and no requests to other sites.

| Folder | Contents |
| --- | --- |
| [`src/store`](src/store) | One typed state. Every change is an action, applied by a pure function and sent to other windows with `BroadcastChannel` |
| [`src/landing`](src/landing) | The start page |
| [`src/widget`](src/widget) | The customer's chat |
| [`src/workspace`](src/workspace) | The agent's screens |
| [`src/shop`](src/shop) | The sample shop |
| [`e2e`](e2e) | Browser tests: chats across two windows, every screen on desktop, tablet and phone in light and dark, and accessibility checks with axe |

```bash
npm install
npm run dev
```

Tests:

```bash
npm test
npx playwright install chromium
npm run build && npm run test:e2e
```
