# first.call

A small call sheet app for film shoots. Enter the shoot day, add scenes and cast, and share a clear schedule anyone can open on their phone without signing in.

## Features

- Shoot date, location, general call time and crew notes.
- Editable scenes and cast, combined into one chronological schedule.
- Browser draft saving, read-only snapshot links and print styling.
- Mobile editor with separate Shoot, Scenes, Cast and Notes sections.
- Optional Groq scene extraction with editable review and a local parser fallback.

Built with React, TypeScript, Vite, Lucide icons and a small Node.js API.

## Folder layout

```text
frontend/
  src/                  React components, sheet data and CSS
  tests/                Sheet ordering, validation and sharing tests
  index.html
  vite.config.ts
  tsconfig.json
backend/
  src/scene-api.mjs     Groq request handler
  src/server.mjs        Local API server
  tests/                API boundary tests
  .env.example
  .env.local            Private local key; ignored by Git
shared/
  scene-import.mjs      Parser and import validation
  scene-import.d.mts    TypeScript contract
  tests/                Parser and validation tests
api/import-scenes.mjs   Thin Vercel function entry point
docs/                   Implementation notes
screenshots/            Existing screenshot gallery
```

One root package manifest and lockfile keep installation simple. The root Vite config forwards to the frontend config for compatibility with an existing dev process.

## Local development

Requires Node.js 22.18+ and npm. Run commands from the project root:

```sh
git clone https://github.com/SHXZ7/first.call.git
cd first.call
npm ci
```

For AI extraction, copy `backend/.env.example` to `backend/.env.local` and set your own `GROQ_API_KEY`. The default model is `openai/gpt-oss-20b`. Never prefix the key with `VITE_`. Private environment files are ignored by Git. The editor, local parser, saving and sharing work without the backend.

In two terminals:

```sh
npm run dev:backend
```

```sh
npm run dev:frontend
```

Open [localhost:5173](http://localhost:5173). The frontend proxies `/api` to the backend at port 5175. `npm run dev` is also the frontend command. Restart the backend after changing its environment file.

To test on a phone connected to the same Wi-Fi, open `http://<your-laptop-ip>:5173` and keep the development servers running.

```sh
npm test
npm run build
npm run preview
```

The build runs TypeScript checking and outputs the frontend to `frontend/dist`.

## Scene helper

Select **Paste scene list**, paste notes and choose **Extract with AI**. Only the pasted notes go to Groq; the API key stays on the server. Review/edit/remove extracted scenes before adding them. Existing scenes are preserved. Missing times remain TBC. Limits: 12,000 characters, 50 scenes per import and 200 scenes per sheet.

**Parse simple list** works locally without AI:

```text
01 | Opening at the diner | 08:00
04 | Maya waits | 2:30 PM
07 | Closing conversation
```

The public demo API has an in-memory per-instance budget of ten calls per minute and two simultaneous requests. A larger public service would need shared rate limiting.

## Sharing and printing

On phones up to 600px wide, the editor shows one section at a time: Shoot, Scenes, Cast or Notes. The bottom navigation opens the call sheet separately and keeps Share within reach. Sections preserve their current input while switching. Desktop uses the existing side-by-side editor and preview.

Share links contain a validated JSON snapshot in the URL fragment. Recipients see a read-only copy without signing in. Edits to the original require a fresh link. Opening a shared sheet does not overwrite the recipient's browser draft. Long sheets create long links. Print provides another sharing option using the browser's Save as PDF.

Drafts use `calltime.draft.v1`. Times refer to one shoot day in local time. Accounts, live collaboration, multiple saved sheets and overnight scheduling are out of scope.

## Verification

The 18 automated tests cover chronological ordering, missing times, malformed sheets, Unicode snapshot links, local-network-compatible IDs, scene parsing and API validation/error handling. TypeScript checking and a production build have also been verified.

The React app on port 5173 was checked for scene parsing, editable import review, append behavior, chronological ordering, TBC times, copy-link feedback and the recipient snapshot. Temporary imported scenes were removed. No runtime console errors were observed in that flow. Print CSS exists; PDF output has not been visually verified.

The mobile update was checked at 320px and 390px widths for section switching, creating/removing a scene, retaining edits across sections, preview access, the scene helper, sharing and horizontal overflow. With the example sheet at 390 × 844, the initial stacked page was 3,946px tall; the Shoot and three-person Cast sections now fit within the viewport, while four scenes need only a short scroll. The call sheet remains scrollable and uses larger schedule text. Date and time stack below 361px to keep native controls readable.

Real AI extraction was verified through the frontend-to-backend proxy: 8 AM became 08:00 and an undecided time stayed empty. Configuration uses `openai/gpt-oss-20b`. Scene and cast creation were also checked at mobile size through a plain HTTP local-network URL.

## Deployment

Deploy the repository root to Vercel using `vercel.json`. Build: `npm run build`; output: `frontend/dist`. Set `GROQ_API_KEY` and optionally `GROQ_MODEL=openai/gpt-oss-20b` in Vercel's server environment. The root `api/` adapter imports backend logic; it is not browser code. Static hosting alone supports the editor, local parser and snapshot links, but needs a separate API for Groq.

Repository: [SHXZ7/first.call](https://github.com/SHXZ7/first.call). A live deployment URL will be added after publishing. Existing screenshot captures in `screenshots/redesign-gallery.html` predate the scene helper and mobile updates; refresh them for submission.

## Compatibility preview

`node serve.mjs` or `start-preview.cmd` serves `frontend/preview.html` on port 5174. This older, self-contained Preact compatibility preview is retained for reference. Use the React source on port 5173 for current development.

## AI disclosure

OpenAI Codex helped implement the React/TypeScript app, refine the supplied design, add the server-side Groq helper, organize the code, write tests and check browser flows. Groq is the runtime provider for optional scene extraction. The candidate must personally review the code, make one small change and record actual time spent; neither a candidate manual fix nor hours have been invented.
