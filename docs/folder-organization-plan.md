# Folder organization

Keep one npm install and one root package manifest for this small app.

1. Move React source, HTML, Vite/TypeScript configuration and sheet tests into `frontend/`.
2. Move the Groq handler, API server, private environment file and API tests into `backend/`.
3. Put the scene import contract/parser in `shared/`, used by both sides, with its existing tests.
4. Keep `api/import-scenes.mjs` as a minimal Vercel deployment entry point; application logic belongs in `backend/`.
5. Update root commands, development proxy, deployment settings and documentation. Keep the frontend on 5173 and use a separate API port.
6. Verify tests, TypeScript, production bundle, browser importing, snapshot sharing, and secret exclusion.

The existing root Vite configuration temporarily forwards to the frontend configuration so an already-running root development server can reload after this move.

Completed: source and tests moved, key moved to backend/.env.local, root commands and deployment settings updated. Port 5173 proxies to the API on 5175. Fourteen tests and TypeScript pass; Vite production bundling passes with output directed to the permitted verification workspace. Browser review/append and recipient sharing were verified. No key was found outside the ignored environment file or in production assets. Real Groq connectivity and visual PDF verification remain pending as documented in README.md.
