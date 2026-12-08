# Technical Architecture & Code Documentation: Affirmations

**Plugin Identifier**: `anp-31-affirmations` **API Reference**: [Gemini API (`generateContent`)](https://ai.google.dev/api/generate-content) **Bundle Target**: `build/affirmations.compiled.js` (IIFE format, ~20 KB)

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
| `GEMINI_MODELS`, `DEFAULT_GEMINI_MODEL`, `buildModelOptions()` | Active Gemini model catalog (`legacy: true` entries filtered out at picker build time). |
| `GEMINI_FLASH_LITE_CHAIN`, `GEMINI_SAFETY_SETTINGS` | Fallback model chain (`gemini-3.1-flash-lite`, `gemini-3.5-flash-lite`) and 4-category `BLOCK_LOW_AND_ABOVE` safety settings. |
| `AFFIRMATION_TOPICS`, `TOPIC_POOL`, `CUSTOM_TOPIC` | 21 concrete topics plus `"Random Topic"` and `"custom"` override key. |
| `buildTopicInputs()`, `pickRandomTopic()`, `resolveTopic()` | Builds dropdown + custom text input; resolves custom override or concrete random fallback. |
| `resolveAffirmationCount()` | Parses requested count, clamping to `1..50` and defaulting non-positive/invalid values to `10`. |
| `buildAffirmationsPrompt()`, `AFFIRMATIONS_SCHEMA`, `AFFIRMATIONS_FIELDS` | Prompt template and structured JSON schema (`heading`, `context`, `affirmations[]`, `guidance`). |
| `STATUS_MESSAGES` | User-facing alert copy for `cancelled`, `started`, and `completed`. |

### 2.3 `lib/api/amplenote.js`
Thin wrappers over Amplenote's `app` API:
- `getApiKey(app)` / `requireApiKey(app)`: Type-guarded settings lookup; alerts once with `MISSING_API_KEY_MESSAGE` when absent.
- `alert(app, message, options)` / `prompt(app, message, options)` / `createNote(app, name, tags)`: Host pass-throughs.
- `insertNoteContent(app, uuid, content)` / `openNote(app, uuid)`: Validated via `assertNoteUuid()` before calling `app.insertNoteContent({ uuid }, content, { atEnd: true })` or `app.navigate(...)`.

### 2.4 `lib/api/gemini.js`
Direct REST client for `https://generativelanguage.googleapis.com/v1beta`:
- `generateContent(...)`: Validates `apiKey`, `model`, and `prompt`; sends `x-goog-api-key` header (never query param); enforces `45,000 ms` `AbortController` timeout across both headers and `response.json()`; verifies final redirect URL via `assertSecureResponseUrl()`.
- `generateContentWithRetry(...)`: Retries transient statuses (`0, 429, 500, 502, 503, 504`) up to `GEMINI_RETRY_ATTEMPTS` (`2`) per model across the ordered `models` list; aborts immediately on non-retryable failures (`400`, `401`, `403`, safety block).
- `generateStructuredFields(...)`: Strips optional markdown code fences, parses JSON, normalizes `string` / `string[]` fields through `sanitizeInline()`, and rejects empty `affirmations` arrays.

### 2.5 `lib/utils/` (`index.js`, `security.js`, `datetime.js`, `markdown.js`)
- `security.js`: `sanitizeInline()` (strips invisible/control/bidi characters, collapses whitespace/newlines, truncates safely on code-point boundaries), `trimText()`, `assertSecureResponseUrl()`.
- `datetime.js`: `formatStamp()` (`YYMMDD_HHMMSS` with invalid-`Date` fallback) and `buildNoteTitle()` (`<Topic> — <stamp>`).
- `markdown.js`: `renderAffirmationsNote()` and `buildAffirmationsNoteMarkdown()`, with parameter defaults (`= {}`) and metadata fallbacks.

### 2.6 `lib/features/aiAffirmations.js`
Orchestrates the end-to-end flow:
1. Checks `requireApiKey(app)`.
2. Collects `[model, selectedTopic, customTopic, rawCount]` via `collectOptions(app)` with `Array.isArray(result)` validation.
3. Calls `generateStructuredFields()` with user's chosen model followed by `GEMINI_FLASH_LITE_CHAIN`.
4. Builds title and markdown, creates note, validates non-empty `uuid`, inserts content, opens note, and alerts completion — reporting distinct, sanitized errors at each step via `alertFailure()`.

---

## 3. Build & Testing
- **Bundler**: `node esbuild.js 31` produces an IIFE bundle at `build/affirmations.compiled.js` (~20 KB) with zero external runtime dependencies.
- **Unit & Integration Tests**: 5 Jest ESM suites (41 tests) under `test/` verify entry wiring, constants/topic/count resolution, Amplenote wrappers, Gemini client/retry/schema handling, and utility/security edge cases.
