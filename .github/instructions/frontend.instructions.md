---
applyTo: "frontend/**"
---

# Frontend (React) instructions

Applies only to `frontend/**`. Repository-wide rules, including the **naming glossary and naming rules**, are in
`.github/copilot-instructions.md` and apply here too. Backend conventions (Spring layers, JPA) don't apply.

## Stack and structure
- React 19 + Vite + TypeScript (strict; avoid `any`). Function components and hooks only, no class components.
- Routing with React Router (`react-router`); routes are declared in `src/App.tsx`.
- Structure by feature: `src/features/<feature>/` (`meetings`, `tasks`, `proposals`, `auth`); shared code in
  `src/core` (API client, auth, models) and `src/shared` (reusable UI).
- UI: [shadcn/ui](https://ui.shadcn.com) (Radix base, `radix-nova` style) on Tailwind CSS v4, icons from
  `lucide-react`. Style with Tailwind classes; no per-component `*.css` files.
  - Generated components live in `src/components/ui/`. Add them with `npx shadcn@latest add <name>`; don't
    hand-edit them unless the change is meant for every use.
  - App-level reusable pieces (page header, status badges, avatars) live in `src/shared/`.
  - Theme tokens (dark navy palette, plus `success`/`warning`) are CSS variables in `src/index.css`; the app always
    runs in dark mode (`<html class="dark">`). Use the tokens (`bg-card`, `text-muted-foreground`, `text-primary`…),
    not raw colours.
  - Import alias `@/` maps to `src/` (used by shadcn components).
- No other extra libraries (state managers, data-fetching libs, other UI kits) without agreeing first;
  `useState`/`useEffect` and `fetch` are enough for now.

## Naming
- Components and their files are PascalCase (`MeetingList.tsx`); hooks are `useXxx` (`useMeetings.ts`); other
  modules are camelCase (`apiClient.ts`).
- Feature folders, routes and UI wording use the glossary terms: `tasks` (never `action-items`), `proposals`, `meetings`.
- API model types **mirror the backend DTO names and fields exactly**: `TaskResponse`, `taskId`,
  `dueDate`. Don't rename or reshape fields on the client.
- Status unions mirror backend enums: `type MeetingStatus = 'PROCESSING' | 'READY'`.

## Backend communication
- All HTTP calls go to relative `/api/...` URLs (the gateway). Never call a service port (8081 to 8084) directly.
  In development the Vite dev server (`vite.config.ts`) proxies `/api` to the gateway on `:8080`.
- Auth: a shared API client adds `Authorization: Bearer <token>`; protected routes redirect to login when there is
  no token. Never log tokens.

## Build gate
`cd frontend && npm run build` (type-check with `tsc -b`, then `vite build`).
