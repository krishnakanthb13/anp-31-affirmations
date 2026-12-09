# Security Audit — Affirmations (`anp-31-affirmations`)

**Date**: 2026-12-08
**Auditor**: Agent
**Scope**: `affirmations.js`, `lib/**/*.js`, `build/affirmations.compiled.js`

## Summary

| Severity    | Count |
| ----------- | ----- |
| 🔴 Critical | 0     |
| 🟡 Warning  | 0     |
| 🟢 Passed   | 16    |

## Findings

### 🔴 Critical
None.

### 🟡 Warning
None.

### 🟢 Passed
- **No hardcoded secrets.** Scanned all source files and `build/affirmations.compiled.js` for API keys, tokens, and long literal strings — none found. Every `key` reference is either `SETTING_API_KEY` (`"Gemini API Key"`), a header name, or user-facing error copy.
- **Settings-driven API key handling.** `getApiKey()` in `lib/api/amplenote.js` reads `app?.settings?.[SETTING_API_KEY]` and validates it is a non-empty string before use.
- **API key transmitted in header, not URL.** `generateContent()` in `lib/api/gemini.js` passes the key in the `x-goog-api-key` request header rather than a `?key=` query parameter.
- **No secret logging or leakage.** Zero `console.*` calls and zero `process.env` / `.env` reads exist in `anp-31-affirmations`.
- **No `eval()` or dynamic code loading.** No `eval()`, `new Function()`, `require()`, or dynamic `import()` calls appear anywhere in the plugin or bundle.
- **No HTML / DOM XSS sinks.** No `innerHTML`, `outerHTML`, `document.write`, `insertAdjacentHTML`, or HTML string templates exist; output is strictly markdown and plain text.
- **Model output sanitized and capped.** `generateStructuredFields()` in `lib/api/gemini.js` normalizes all returned fields through `sanitizeInline()`, stripping invisible/control/bidi characters, collapsing newlines, and enforcing length caps (`TOPIC_MAX_LENGTH`, `AFFIRMATION_ITEM_MAX_LENGTH`, `AFFIRMATION_PROSE_MAX_LENGTH`).
- **User topic input sanitized and count bounded.** `resolveTopic()` sanitizes both dropdown and custom text inputs (`TOPIC_MAX_LENGTH = 120`), and `resolveAffirmationCount()` strictly parses and clamps the count to `1..50`.
- **Prompt injection containment.** `buildAffirmationsPrompt()` strips angle brackets from the topic and wraps it in `<topic>` tags with explicit instructions to treat the tagged text strictly as subject matter, so a pasted custom requirement cannot rewrite the generation instructions.
- **Markdown injection containment.** `escapeMarkdown()` in `lib/utils/markdown.js` escapes metacharacters and block markers (headings, lists, quotes, links, emphasis) in every model- or user-derived field before it is rendered into the note.
- **Model id allowlist.** `resolveModel()` validates the picked model against the `GEMINI_MODELS` catalog before it is interpolated into the request URL (which is additionally guarded by `encodeURIComponent(model)`).
- **Upstream errors sanitized.** `describeError()`, `classifyEmptyResponse()`, and `alertFailure()` sanitize and cap upstream error/block strings at `ERROR_MESSAGE_MAX_LENGTH` (`300`).
- **HTTPS-only transport & redirect guard.** `GEMINI_BASE_URL` uses `https://`, `assertHttpsUrl()` validates the request URL before send, `model` is URL-encoded with `encodeURIComponent(model)`, and `assertSecureResponseUrl()` blocks any redirect chain ending off `https:`.
- **Bounded network calls & rate limits.** `generateContent()` wraps `fetch()` in an `AbortController` timeout (`45,000 ms`) and `response.json()` in `withTimeout()`, `parseRetryAfter()` bounds `429` waits to `15,000 ms`, and `generateContentWithRetry()` enforces a `90,000 ms` total deadline (`GEMINI_TOTAL_TIMEOUT_MS`).
- **Dependency audit clean for runtime.** `anp-31-affirmations` bundles zero third-party runtime packages (`npm audit --omit=dev`: `0` vulnerabilities). Root `npm audit` reports `19` moderate advisories in dev-only `glob <=14.0.5` under `jest` / `ts-jest` (`0` high, `0` critical).
- **Validated & transactional Amplenote API usage.** `requireAppMethod()` and `assertNoteUuid()` guard `app.*` calls; `deleteNote()` is only used to roll back a newly created empty note if `insertNoteContent()` fails — existing notes are never deleted or overwritten.
