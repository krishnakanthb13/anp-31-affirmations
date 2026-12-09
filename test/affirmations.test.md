# Test Report — Affirmations (`anp-31-affirmations`)

| Metric              | Result |
| :------------------ | :----- |
| Total test suites   | 5 ✅   |
| Total tests         | 59     |
| Passed              | 59 ✅  |
| Failed              | 0 ✅   |
| Skipped             | 0 ✅   |
| Execution time      | 8.535 s |
| Confidence Score    | 9/10   |
| Regression Coverage | Yes    |

## Suite Breakdown

| Suite | Status | Focus |
| :--- | :---: | :--- |
| `test/constants.test.js` | PASS | Model catalog, `resolveTopic`, `resolveAffirmationCount`, `buildInputNotices`, token budget, `<topic>` prompt |
| `test/utils.test.js` | PASS | `sanitizeInline`, `trimText`, `assertSecureResponseUrl`, `formatStamp`, `escapeMarkdown` |
| `test/amplenote.test.js` | PASS | `getApiKey`, `requireApiKey`, guarded `app.*` wrappers, `insertNoteContent`, `openNote` |
| `test/gemini.test.js` | PASS | REST client, retry/fallback, `totalTimeoutMs`, `parseRetryAfter`, `withTimeout`, structured JSON |
| `test/affirmations.test.js` | PASS | End-to-end `AI Affirmations Note` flow, `coerce.js`, fallback footer, `deleteNote` rollback |

## Notes
- Raw Jest verbose log: [`affirmations.test.log`](affirmations.test.log)
- Plaintext summary: [`affirmations.test.txt`](affirmations.test.txt)
