# Design Philosophy: Affirmations

## 1. Core Principles

### 1.1 Guided Choices Over Blank Text Boxes
The original `anp-31-affirmations` plugin offered a single free-text topic box with 21 examples crammed into placeholder text. Users had to read and retype topics like `"Confidence"` or `"Gratitude"` by hand.

Following `anp-30-quotes`, topic selection is now a two-part control:
- A **dropdown** of 21 curated affirmation topics plus `Random Topic` and `Custom…` covers the common cases in two clicks.
- An optional **Custom Requirement** field overrides the dropdown whenever the user wants a specific focus (e.g., *"morning affirmations for calm focus before a presentation"*).

### 1.2 Concrete Subjects Instead of Literal Placeholders
Sending `"Random Topic"` verbatim to a language model or using it as a note title produces generic output and indistinguishable note names. When the user selects `Random Topic` (or leaves `Custom…` blank), `resolveTopic()` selects a concrete topic from the 21-topic pool before calling Gemini, and `buildNoteTitle()` stamps it with `YYMMDD_HHMMSS` so repeated runs stay organized and recognizable.

### 1.3 Plugin-Owned Layout via Structured Output
Asking a model to emit freeform markdown creates fragile formatting that drifts across models—especially when falling back from a reasoning/preview model to a Flash Lite backup. By pairing Gemini's JSON `responseSchema` with `renderAffirmationsNote()`, the model supplies structured fields (`heading`, `context`, `affirmations[]`, `guidance`) while the plugin controls every heading, numbered list item, and provenance footer line.

### 1.4 Direct REST Client Over Dynamic CDN Imports
The initial version loaded `@google/generative-ai` at runtime via dynamic `import("https://esm.run/@google/generative-ai")` inside an un-awaited `.then().catch()` chain, where errors only reached `console.error`. Switching to a zero-dependency `fetch` client (`lib/api/gemini.js`) removes external runtime script dependencies, ensures `async/await` error propagation to `app.alert`, enforces `45 s` request+body timeouts, and enables status-aware retries across `GEMINI_FLASH_LITE_CHAIN`.

### 1.5 Fail Loudly at Every Boundary
Amplenote plugins execute inside the host editor where silent rejections look like broken buttons:
- Missing `Gemini API Key` is caught before prompting via `requireApiKey()`.
- Non-array `app.prompt` results, empty `createNote` UUIDs, failed `insertNoteContent` calls, and failed `navigate` calls each produce a distinct, sanitized alert so a saved note is never misreported as lost.
- Note creation is strictly additive (`createNote` under `-reports/-affirmations`), never modifying or deleting existing notes.

### 1.6 Untrusted Output Boundaries
Both user-supplied custom requirements and Gemini-returned fields pass through `sanitizeInline()` to strip invisible/control/bidi characters, collapse newlines (preventing unexpected markdown structure injection), and enforce length caps before reaching prompts, titles, alerts, or notes.
