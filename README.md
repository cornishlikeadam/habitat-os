# Habitat OS

Habitat OS is a shared application workspace built with multiple AI agents.

**Before making changes, read [`PROJECT_BRIEF.md`](PROJECT_BRIEF.md).** It is the source of truth for Chatham geometry, layout behavior, accessibility assumptions, and the two furniture configurations.

## Stack

- Next.js App Router with TypeScript
- Tailwind CSS
- Three.js with React Three Fiber and Drei
- Zustand state management

## Getting Started

Install dependencies and run the development server:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

Start in `src/app/page.tsx`.

## Project checks

```bash
npm run lint
npm run build
```

## Source material

Reference documents are stored in `docs/reference/` and should remain unchanged unless the user explicitly requests an update.

## Multi-agent workflow

`main` is the stable source of truth. Each workstream should use its own `agent/<task>` branch, make focused commits, push completed work, and merge substantial changes through a pull request. See `AGENTS.md` for the full collaboration rules.
