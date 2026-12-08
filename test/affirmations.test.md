# Test Report — Affirmations (`anp-31-affirmations`)

| Metric | Result |
| :--- | :--- |
| Total test suites | 5 ✅ |
| Total tests | 59 |
| Passed | 59 ✅ |
| Failed | 0 ❌ |
| Skipped | 0 ⚠️ |
| Confidence Score | 10/10 |
| Regression Coverage | Yes |
| Execution Time | 8.531 s |

## Suite Breakdown

1. **[affirmations.test.js](file:///c:/Users/ADMIN/OneDrive/Documents/GitHub/amplenote_stg_plugins/anp-31-affirmations/test/affirmations.test.js)** — 10/10 passed
   - Happy path: `appOption["AI Affirmations Note"]` registration, prompt inputs verification, note creation under `-reports/-affirmations`, markdown insertion, navigation, completion alert, and custom topic overriding dropdown.
   - Provenance integrity: delivered-count footer with output capped at the requested count, and `(fallback from ...)` model annotation when the Flash Lite chain takes over.
   - Edge cases: `null` and non-array `prompt` results cancel cleanly; input normalization notices appear alongside the started alert.
   - Error handling & regression: missing API key early exit, empty `createNote` UUID guard, and failure alerts for Gemini, `insertNoteContent`, and `openNote`.
2. **[constants.test.js](file:///c:/Users/ADMIN/OneDrive/Documents/GitHub/amplenote_stg_plugins/anp-31-affirmations/test/constants.test.js)** — 20/20 passed
   - Model filtering (`legacy: true` excluded) and `resolveModel()` allowlist/fallback, topic dropdown + `Custom…` + optional custom field structure, random topic clamping, custom topic newline/length sanitization.
   - Strict affirmation count parsing (`1..50` clamp, non-numeric → default `10`) and `buildInputNotices()` feedback for normalized/truncated inputs.
   - `computeAffirmationTokenBudget()` scaling/capping, count-pinned `buildAffirmationsSchema()`, prompt interpolation, and `<topic>` tag break-out prevention.
3. **[amplenote.test.js](file:///c:/Users/ADMIN/OneDrive/Documents/GitHub/amplenote_stg_plugins/anp-31-affirmations/test/amplenote.test.js)** — 7/7 passed
   - API key trimming and missing-key alert, wrapper forwarding, declined-navigation failure, and `assertNoteUuid` regression checks on `insertNoteContent` / `openNote`.
4. **[gemini.test.js](file:///c:/Users/ADMIN/OneDrive/Documents/GitHub/amplenote_stg_plugins/anp-31-affirmations/test/gemini.test.js)** — 14/14 passed
   - Retryability classification (status-based and explicit override), `warrantsModelFallback()`, multi-part/thought-aware text extraction, sanitized `describeError`.
   - `x-goog-api-key` header transmission, input validation, `http:` redirect rejection, `AbortError` timeout, `MAX_TOKENS` empty response.
   - Model fallback chain with `modelUsed` provenance, 404/unsupported-model chain advance, empty-response retry recovery, non-retryable early stop, structured JSON normalization, truncated-vs-malformed JSON error split.
5. **[utils.test.js](file:///c:/Users/ADMIN/OneDrive/Documents/GitHub/amplenote_stg_plugins/anp-31-affirmations/test/utils.test.js)** — 8/8 passed
   - `sanitizeInline` (control/bidi stripping, ZWJ preservation, astral truncation), `assertSecureResponseUrl`, invalid-`Date` regression in `formatStamp`.
   - Markdown metacharacter/block-marker escaping in rendered fields, and missing-parameter/default fallback regression in `renderAffirmationsNote` and `buildAffirmationsNoteMarkdown`.

## Artifacts
- Raw Jest output: [affirmations.test.log](file:///c:/Users/ADMIN/OneDrive/Documents/GitHub/amplenote_stg_plugins/anp-31-affirmations/test/affirmations.test.log)
- Plaintext summary: [affirmations.test.txt](file:///c:/Users/ADMIN/OneDrive/Documents/GitHub/amplenote_stg_plugins/anp-31-affirmations/test/affirmations.test.txt)
- Markdown report: [affirmations.test.md](file:///c:/Users/ADMIN/OneDrive/Documents/GitHub/amplenote_stg_plugins/anp-31-affirmations/test/affirmations.test.md)
