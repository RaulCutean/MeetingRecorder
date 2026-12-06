# Frontend

React 19 + Vite + TypeScript client for Meeting Recorder. It talks only to the gateway through relative `/api/...` URLs.

```bash
npm install
npm start          # dev server on http://localhost:4200, /api is proxied to the gateway on :8080
npm run build      # type-check and production build into dist/
npm run preview    # serve the production build locally
```

Conventions are in `../.github/instructions/frontend.instructions.md`.
