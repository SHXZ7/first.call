# Scene helper implementation plan

Goal: Turn pasted scene notes into reviewable scene rows without complicating the editor.

Architecture: An inline, collapsible scene importer calls a same-origin server endpoint. The server alone uses the Groq key. A local parser supports structured lines when AI is unavailable. Importing appends confirmed scenes; it does not replace an existing sheet.

- [x] Test plain-text parsing, AI output validation, import limits and API error behavior.
- [x] Implement shared parsing/validation and a Groq endpoint with bounded requests, timeouts and safe errors.
- [x] Add paste, extract, editable review, cancel and append states to the scene card.
- [x] Connect the local preview server and Vite proxy, and provide Vercel endpoint configuration.
- [x] Verify fourteen tests, TypeScript, production bundling, browser importing, sharing and key exclusion.
- [x] Update setup and submission notes with actual validation results.

Pending checks: a real Groq extraction is blocked by outbound EACCES in the Codex process. Print CSS is present, but PDF output has not been visually verified. Deployment and refreshed submission screenshots remain outstanding.

Limits: 12,000 input characters; 50 scenes per import; 200 total scenes. Missing times stay empty/TBC. No automatic invented times or cast data. Pasted notes are sent to Groq only when the user chooses AI extraction. The key is stored in ignored backend/.env.local locally and deployment environment variables in hosting.
