# Test Report — Affirmations (`anp-31-affirmations`)

| Metric | Result |
| :--- | :--- |
| Total test suites | 5 ✅ |
| Total tests | 41 |
| Passed | 41 ✅ |
| Failed | 0 ❌ |
| Skipped | 0 ⚠️ |
| Confidence Score | 10/10 |
| Regression Coverage | Yes |

## Suite Breakdown

1. **[affirmations.test.js](file:///c:/Users/ADMIN/OneDrive/Documents/GitHub/amplenote_stg_plugins/anp-31-affirmations/test/affirmations.test.js)** — 7/7 passed
   - Happy path: `appOption["AI Affirmations Note"]` registration, prompt inputs verification, note creation under `-reports/-affirmations`, markdown insertion, navigation, completion alert, and custom topic overriding dropdown.
   - Edge cases: `null` and non-array `prompt` results cancel cleanly without creating a note.
   - Error handling & regression: missing API key early exit, empty `createNote` UUID guard, and failure alerts for Gemini, `insertNoteContent`, and `openNote`.
2. **[constants.test.js](file:///c:/Users/ADMIN/OneDrive/Documents/GitHub/amplenote_stg_plugins/anp-31-affirmations/test/constants.test.js)** — 11/11 passed
   - Model filtering (`legacy: true` excluded), topic dropdown + `Custom…` + optional custom field structure, random topic clamping, custom topic newline/length sanitization, and affirmation count clamping (`1..50`, default `10`).
3. **[amplenote.test.js](file:///c:/Users/ADMIN/OneDrive/Documents/GitHub/amplenote_stg_plugins/anp-31-affirmations/test/amplenote.test.js)** — 6/6 passed
   - API key trimming and missing-key alert, wrapper forwarding, and `assertNoteUuid` regression checks on `insertNoteContent` / `openNote`.
4. **[gemini.test.js](file:///c:/Users/ADMIN/OneDrive/Documents/GitHub/amplenote_stg_plugins/anp-31-affirmations/test/gemini.test.js)** — 10/10 passed
   - Retryability classification, text extraction, sanitized `describeError`, `x-goog-api-key` header transmission, input validation, `http:` redirect rejection, `AbortError` timeout, model fallback chain, and structured JSON normalization/error handling.
5. **[utils.test.js](file:///c:/Users/ADMIN/OneDrive/Documents/GitHub/amplenote_stg_plugins/anp-31-affirmations/test/utils.test.js)** — 7/7 passed
   - `sanitizeInline` (control/bidi stripping, ZWJ preservation, astral truncation), `assertSecureResponseUrl`, invalid-`Date` regression in `formatStamp`, and missing-parameter/default fallback regression in `renderAffirmationsNote` and `buildAffirmationsNoteMarkdown`.

## Artifacts
- Raw Jest output: [affirmations.test.log](file:///c:/Users/ADMIN/OneDrive/Documents/GitHub/amplenote_stg_plugins/anp-31-affirmations/test/affirmations.test.log)
- Plaintext summary: [affirmations.test.txt](file:///c:/Users/ADMIN/OneDrive/Documents/GitHub/amplenote_stg_plugins/anp-31-affirmations/test/affirmations.test.txt)
- Markdown report: [affirmations.test.md](file:///c:/Users/ADMIN/OneDrive/Documents/GitHub/amplenote_stg_plugins/anp-31-affirmations/test/affirmations.test.md)
