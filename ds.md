# Code Audit — anp-31-affirmations

Date: 2026-12-08 · Scope: `affirmations.js`, `lib/**`, `build/`, `test/**`
**Status: COMPLETE — all findings resolved. 59/59 tests pass, ESLint clean, Prettier clean, bundle rebuilt.**

## Verification performed

- All 59 tests in 5 suites pass (`NODE_OPTIONS="--experimental-vm-modules" node node_modules/jest/bin/jest.js "anp-31-affirmations/test"`), up from 41 before the fixes.
- ESLint clean (sources + tests), Prettier clean (sources + tests).
- `build/affirmations.compiled.js` rebuilt via `node esbuild.js 31` after all source changes (~24 KB) and verified to contain the new logic (provenance label, `minItems`/`maxItems`, fallback classification, truncation detection).
- Amplenote API usage (`app.prompt` input types incl. `type: "string"`, `app.alert` `preface`, `app.createNote(name, tags)`, `app.insertNoteContent({uuid}, md, {atEnd})`, `app.navigate`) verified against `amplenote_references/app-interface/*.md`.
- Docs updated to match: `README.md`, `CODE_DOCUMENTATION.md`, `SECURITY.md`, `DESIGN_PHILOSOPHY.md`; test reports (`test/affirmations.test.{md,txt,log}`) regenerated.

---

## Bugs & integrity issues — all FIXED

### B1 (High) — Footer misattributes the model on fallback — FIXED
`generateContentWithRetry()` and `generateStructuredFields()` now return `{ text, modelUsed }` / `{ fields, modelUsed }`. The footer stamps the model that actually produced the content, annotated `gemini-3.1-flash-lite (fallback from gemini-4-hydrogen)` when a backup took over (test: "stamps the model that actually generated the note when falling back").

### B2 (High) — Fixed 2048-token budget truncated large sets — FIXED
`computeAffirmationTokenBudget(count)` scales `maxOutputTokens` with the request (`1024 + 96/item`, capped at 8192) and is passed through to `generateContent`. `parseJsonObject()` now distinguishes a reply cut off before the JSON finished ("Try requesting fewer affirmations.") from genuinely malformed JSON (tests: budget scaling, truncation message).

### B3 (Medium-High) — Footer count was the request, not the delivery — FIXED
`buildAffirmationsSchema(count)` pins `minItems`/`maxItems` to the requested count; the plugin additionally caps the rendered list at `count` and the footer records the delivered count (`fields.affirmations.length`) (test: "caps output at the requested count and stamps the delivered count").

### B4 (Medium-High) — `extractText` dropped all but the first text part — FIXED
It now joins all text parts (structured JSON can arrive split across parts) and skips `thought: true` summary parts from reasoning models (tests: multi-part join, thought skipping).

### B5 (Medium) — Unknown/retired model aborted instead of falling back — FIXED
`warrantsModelFallback(err)` treats `404` and `400` "not found"/"not supported" errors as chain-advance: the next model in the chain is tried immediately (no wasted retries), while `401`/`403` and other hard failures still abort (test: "advances to the next model when one is unknown or unsupported").

### B6 (Medium) — `openNote` ignored `app.navigate`'s return value — FIXED
A declined navigation (`navigate()` resolving `false`) now throws, surfacing through the existing "Affirmations saved, but the note could not be opened." alert (test: "throws when navigation is declined").

### B7 (Low-Medium) — Empty responses were never retried — FIXED
`GeminiError` gained an explicit `retryable` override honored by `isRetryable()`; a generic empty response is now retryable (transient hiccup) while `SAFETY`/`RECITATION`/`MAX_TOKENS` empty responses remain fatal (`classifyEmptyResponse()` replaces `describeEmptyResponse()`) (test: "retries an empty response and succeeds on the next attempt").

### B8 (Low) — Final retry error misstated the cause — FIXED
The closing message now appends only `(Tried: <models>.)` and preserves the real last error (timeout, rate limit, etc.) instead of always claiming "overloaded or rate limited".

### B9 (Low) — `assertSecureResponseUrl` threw a plain `Error` — FIXED
The transport refusal is wrapped in `GeminiError` (status `0`, explicitly non-retryable) so callers see a typed error consistently.

### B10 (Low) — `resolveAffirmationCount` was lenient and silently rewrote low values — FIXED
Parsing is now strict (whole-number strings only; `"12abc"`/`"1.5"` fall back to the default), and numeric out-of-range input clamps into `1..50` (`"0"`/`"-5"` → `1`) instead of silently becoming 10. Nothing is silent anymore: `buildInputNotices()` surfaces every normalization in the start alert before a Gemini call is spent (tests: strict parse, clamping, notices).

### B11 (Low) — Selected model was not allowlisted — FIXED
`resolveModel()` validates the picked id against the `GEMINI_MODELS` catalog (unknown/empty/non-string → `DEFAULT_GEMINI_MODEL`) before it reaches the request URL (tests: allowlist + fallback).

### B12 (Low) — Failed `insertNoteContent` left a stray empty note — RESOLVED (message-level)
The failure alert now states the freshly created note may be empty and includes its UUID ("open it to check, or delete it"). An automatic retry was deliberately rejected: `insertNoteContent` failures are typically deterministic (readonly/oversize) and a blind retry on an ambiguous failure would risk duplicate content; automatic deletion would risk trashing content. Documented in `DESIGN_PHILOSOPHY.md` §1.5.

---

## Edge cases & hardening — all ADDRESSED

- **Prompt injection via Custom Requirement** — FIXED: `buildAffirmationsPrompt()` strips angle brackets from the topic and wraps it in `<topic>` tags with explicit instructions to treat the tagged text strictly as subject matter (test: tag break-out prevention).
- **Markdown metacharacters in model fields** — FIXED: `escapeMarkdown()` escapes inline metacharacters and block markers (headings, quotes, lists incl. `1.`-style nesting) in every rendered field and footer topic (test: "Security: escapes markdown metacharacters in model/user fields").
- **Silent truncation with "…"** — FIXED (user-input side): custom-requirement truncation and count normalization are reported in the start alert via `buildInputNotices()`. Model-output field caps remain silent guardrails by design (they cap abuse, not normal output).
- **Safety thresholds maximally strict** — CHANGED: `GEMINI_SAFETY_SETTINGS` now uses `BLOCK_MEDIUM_AND_ABOVE` on all four categories. `BLOCK_LOW_AND_ABOVE` blocks even low-probability matches and repeatedly killed benign wellness topics (Healing, Protection, Resilience); medium-and-above keeps meaningful filtering for first-person affirmations. Documented in `CODE_DOCUMENTATION.md` §2.2 — revert there if the stricter posture is preferred.
- **Worst-case latency (fallback invisible to the user)** — RESOLVED (design): the footer and provenance label now name the model that actually ran (B1), so silent fallback is no longer invisible in the artifact. A mid-flight `app.alert` was considered and rejected: its promise resolves only on dismissal and would stall or stack dialogs during generation.
- **`formatStamp` 2-digit year** — NO CHANGE (intentional, documented format).

---

## Quality & maintainability — all DONE

1. **Provenance return from the generation layer** — DONE (see B1/B3); one `{ fields, modelUsed }` shape feeds both footer fixes.
2. **Layering** — DONE: `PLUGIN_NAME` is now imported from `constants.js` (its definition site); the `api/index.js` re-export was removed.
3. **Dead branch** — PINNED: the `1. No affirmations returned.` renderer fallback (unreachable in the plugin flow, valid for standalone use) is pinned by the existing missing-arguments regression test in `utils.test.js`.
4. **Test coverage gaps** — DONE: 18 new tests cover fallback provenance, delivered-count/slicing, multi-part/thought extraction, truncation-at-count failure, 404 chain advance, empty-response retry, declined navigation, markdown escaping, model allowlist, notices, and token-budget scaling (41 → 59 tests).
5. **Repo hygiene** — RESOLVED (convention-preserving): `test/affirmations.test.{log,md,txt}` were checked as stale/mojibake artifacts, but `anp-30-quotes` commits the same report trio (repo convention), so they were regenerated fresh instead of deleted — the `.log` is now UTF-8 and the reports describe the 59-test suite. A pre-existing lint issue (unused `jest` import in `constants.test.js`) was fixed.
6. **Error-copy consistency** — DONE (see B2/B8): truncated-output and exhausted-chain messages now name the real cause and a path forward.
7. **Count feedback before spending a Gemini call** — DONE: normalization notices ride along in the started alert (see B10).

---

## Resolution notes (deliberate divergences from the original suggestions)

- **B12**: message-level resolution instead of insert-retry/auto-delete — retry can duplicate content on ambiguous failures and deletion can destroy it; the alert now makes the note state explicit and actionable.
- **Safety threshold**: relaxed to `BLOCK_MEDIUM_AND_ABOVE` (behavioral change, documented in CODE_DOCUMENTATION.md §2.2 and above).
- **B10 semantics**: numeric input clamps into `1..50` (so `"0"` → `1`) rather than reverting to the default; only non-numeric input falls back to `10`. README updated accordingly.

## Final state

| Check | Result |
| :--- | :--- |
| Tests | 59/59 passing (5 suites) |
| ESLint (sources + tests) | Clean |
| Prettier (sources + tests) | Clean |
| Bundle (`node esbuild.js 31`) | Rebuilt, verified to contain all fixes |
| Docs | README, CODE_DOCUMENTATION, SECURITY, DESIGN_PHILOSOPHY updated |
| Test reports | `affirmations.test.{md,txt,log}` regenerated |
