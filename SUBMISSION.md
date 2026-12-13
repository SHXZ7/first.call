# First Call — submission preparation

This draft is ready to personalize after publishing and personal review. Do not submit until the live URL and public repository have been verified.

## App summary

First Call is a small browser-based call sheet app. It supports shoot details, editable scene and cast lists, a chronological phone-friendly call sheet, browser saving, snapshot sharing and printing.

## Links still needed

Repository target: https://github.com/SHXZ7/first.call. Verify that the complete project is published and publicly accessible. The live hosting URL still needs to be added and checked in a signed-out browser.

## Screenshots

Existing captures in `screenshots/` show earlier designs. Capture 1–5 fresh screenshots of the current React app, including the mobile editor and scene helper, before submitting.

## AI tools

I used OpenAI Codex to help scope the app, implement the React and TypeScript components, style the layout from the three supplied design references, organize the frontend and backend, implement a Groq scene helper, write eighteen automated tests and check importing and sharing in a browser. The runtime AI helper sends pasted scene notes to Groq through a server-side proxy.

## Personal change still needed

Make and understand one small change yourself, then describe exactly what you changed. For example, adjust a label or a spacing rule and verify it on a phone. The malformed-data validation fix in the current code was made by Codex, so do not describe it as your own manual fix.

## What was cut

I kept accounts, live collaboration, multiple saved call sheets and overnight scheduling out of scope. The optional Groq scene helper is included, with editable review and a local parser fallback. Real extraction was verified using the backend running from the user's terminal with an available Groq model.

## What I would do next

Add overnight scheduling, a more compact share format and a small set of browser regression tests. If crews need live updates, add stored sheets with revision history and explicit sharing controls.

## Time

Record your actual hands-on time, including personal review and deployment. Do not infer a 2–4 hour total from the target in the brief. This session included environment and authentication problems.

## Technical-call walkthrough

1. Add shoot details, scenes and cast. Point out the live timeline and browser saving.
2. Show `frontend/src/sheet.ts` and explain how scenes and cast become one sorted list.
3. Show snapshot validation and why a recipient link does not overwrite a draft.
4. Explain the same-day time assumption and the limitations of long URL fragments.
5. Explain `frontend/`, `backend/` and `shared/`, including why the API key stays on the server. Run the tests. Make a small label or style change live and verify it.
