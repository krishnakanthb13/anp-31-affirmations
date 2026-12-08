# Technical Architecture & Code Documentation: Affirmations

**Plugin Identifier**: `anp-31-affirmations` **API Reference**: [Gemini API (`generateContent`)](https://ai.google.dev/api/generate-content) **Bundle Target**: `build/affirmations.compiled.js` (IIFE format, ~24 KB)

---

## 1. System Overview

`anp-31-affirmations` separates Amplenote host integration, Gemini REST communication, and pure formatting/sanitization logic into focused ESM modules:

```text
                    Amplenote Editor
                           │
                           ▼
                appOption["AI Affirmations Note"]
                  (affirmations.js -> runAiAffirmations)
                           │
                           ├──▶ requireApiKey(app)
                           ├──▶ app.prompt (model, topic, custom, count)
                           │
                           ▼
                   lib/api/gemini.js
              (45 s timeout, retry + Flash Lite fallback,
               structured JSON + sanitizeInline per field)
                           │
                           ▼
        lib/utils/markdown.js + datetime.js + security.js
                    (pure, no app.* calls)
                           │
                           ▼
         createNote (-reports/-affirmations) -> insertNoteContent -> openNote
```

**Architecture invariant**: `lib/api/amplenote.js` is the only module (besides the entry wiring) that interacts with `app.*`. All modules in `lib/utils/` and `lib/constants.js` are pure and unit-tested without host mocks.

---

## 2. Module Specifications

### 2.1 `affirmations.js` (Entry Point)
Declaratively registers the plugin action without business logic:
- `appOption["AI Affirmations Note"]` → `runAiAffirmations` (`lib/features/aiAffirmations.js`).

### 2.2 `lib/constants.js`
Defines configuration, catalogs, input builders, and prompt/schema contracts:

| Export | Purpose |
| :--- | :--- |
| `PLUGIN_NAME`, `SETTING_API_KEY`, `TAG_AFFIRMATIONS_REPORTS` | `"Affirmations"`, `"Gemini API Key"`, `"-reports/-affirmations"`. |
| `GEMINI_MODELS`, `DEFAULT_GEMINI_MODEL`, `buildModelOptions()`, `resolveModel()` | Active Gemini model catalog (`legacy: true` entries filtered out at picker build time); `resolveModel()` validates the picked id against the catalog, falling back to the default. |
| `GEMINI_FLASH_LITE_CHAIN`, `GEMINI_SAFETY_SETTINGS` | Fallback model chain (`gemini-3.1-flash-lite`, `gemini-3.5-flash-lite`) and 4-category `BLOCK_MEDIUM_AND_ABOVE` safety settings (blocks medium-and-higher probability content without rejecting benign wellness topics). |
| `AFFIRMATION_TOPICS`, `TOPIC_POOL`, `CUSTOM_TOPIC` | 21 concrete topics plus `"Random Topic"` and `"custom"` override key. |
| `buildTopicInputs()`, `pickRandomTopic()`, `resolveTopic()` | Builds dropdown + custom text input; resolves custom override or concrete random fallback. |
| `resolveAffirmationCount()`, `buildInputNotices()` | Strict whole-number count parsing, clamped to `1..50` with non-numeric input defaulting to `10`; `buildInputNotices()` reports normalized/truncated inputs to the user before a Gemini call is spent. |
| `buildAffirmationsPrompt()`, `buildAffirmationsSchema()`, `AFFIRMATIONS_FIELDS` | Prompt template (topic stripped of angle brackets and delimited in `<topic>` tags as subject matter) and structured JSON schema with `minItems`/`maxItems` pinned to the requested count (`heading`, `context`, `affirmations[]`, `guidance`). |
| `computeAffirmationTokenBudget()` | Scales the `maxOutputTokens` budget with the requested count (capped at 8192) so large sets are not truncated mid-JSON. |
| `STATUS_MESSAGES` | User-facing alert copy for `cancelled`, `started`, and `completed`. |

### 2.3 `lib/api/amplenote.js`
Thin wrappers over Amplenote's `app` API:
- `getApiKey(app)` / `requireApiKey(app)`: Type-guarded settings lookup; alerts once with `MISSING_API_KEY_MESSAGE` when absent.
- `alert(app, message, options)` / `prompt(app, message, options)` / `createNote(app, name, tags)`: Host pass-throughs.
- `insertNoteContent(app, uuid, content)` / `openNote(app, uuid)`: Validated via `assertNoteUuid()` before calling `app.insertNoteContent({ uuid }, content, { atEnd: true })` or `app.navigate(...)`; `openNote()` treats a declined navigation (`navigate()` resolving `false`) as a failure.

### 2.4 `lib/api/gemini.js`
Direct REST client for `https://generativelanguage.googleapis.com/v1beta`:
- `generateContent(...)`: Validates `apiKey`, `model`, and `prompt`; sends `x-goog-api-key` header (never query param); enforces `45,000 ms` `AbortController` timeout across both headers and `response.json()`; verifies final redirect URL via `assertSecureResponseUrl()` (failures are typed `GeminiError`s and never retried).
- `generateContentWithRetry(...)`: Retries transient statuses (`0, 429, 500, 502, 503, 504`) and empty responses up to `GEMINI_RETRY_ATTEMPTS` (`2`) per model across the ordered `models` list; unknown or retired model ids (`404`, `400` "not found"/"not supported") advance to the next model immediately; hard failures (`400`, `401`, `403`, safety block) abort immediately. Returns `{ text, modelUsed }` so callers can record the model that actually produced the output; exhausted chains throw the last error annotated with the models tried.
- `extractText(...)`: Joins all text parts of the candidate (structured JSON may arrive split across parts) and skips `thought: true` summary parts.
- `generateStructuredFields(...)`: Strips optional markdown code fences, parses JSON (reporting replies cut off by the token limit distinctly from malformed JSON), normalizes `string` / `string[]` fields through `sanitizeInline()`, rejects empty `affirmations` arrays, and returns `{ fields, modelUsed }`.

### 2.5 `lib/utils/` (`index.js`, `security.js`, `datetime.js`, `markdown.js`)
- `security.js`: `sanitizeInline()` (strips invisible/control/bidi characters, collapses whitespace/newlines, truncates safely on code-point boundaries), `trimText()`, `assertSecureResponseUrl()`.
- `datetime.js`: `formatStamp()` (`YYMMDD_HHMMSS` with invalid-`Date` fallback) and `buildNoteTitle()` (`<Topic> — <stamp>`).
- `markdown.js`: `renderAffirmationsNote()` and `buildAffirmationsNoteMarkdown()`, with parameter defaults (`= {}`) and metadata fallbacks; every model- or user-derived field is passed through `escapeMarkdown()` so stray metacharacters and block markers render as literal text.

### 2.6 `lib/features/aiAffirmations.js`
Orchestrates the end-to-end flow:
1. Checks `requireApiKey(app)`.
2. Collects `[model, selectedTopic, customTopic, rawCount]` via `collectOptions(app)` with `Array.isArray(result)` validation; the model is allowlisted (`resolveModel()`), and `buildInputNotices()` reports any normalized/truncated input alongside the `started` alert.
3. Calls `generateStructuredFields()` with the user's chosen model followed by `GEMINI_FLASH_LITE_CHAIN`, a count-pinned `buildAffirmationsSchema()`, and a count-scaled `computeAffirmationTokenBudget()`.
4. Caps the affirmations at the requested count, then builds title and markdown — the footer records the delivered count and the model that actually generated the content (annotated `(fallback from <requested>)` when a backup was used).
5. Creates note, validates non-empty `uuid`, inserts content, opens note (declined navigation counts as failure), and alerts completion — reporting distinct, sanitized errors at each step via `alertFailure()`; an insert failure tells the user the freshly created note may be empty and includes its UUID.

---

## 3. Build & Testing
- **Bundler**: `node esbuild.js 31` produces an IIFE bundle at `build/affirmations.compiled.js` (~24 KB) with zero external runtime dependencies.
- **Unit & Integration Tests**: 5 Jest ESM suites (59 tests) under `test/` verify entry wiring, constants/topic/count resolution, Amplenote wrappers, Gemini client/retry/fallback/schema handling, and utility/security edge cases.
