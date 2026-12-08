# Release Notes: Affirmations Plugin

## v0.0.10 (2026-12-08)

**Initial Open-Source Release, Structured Output & Security Hardening**

This release brings the modular **Affirmations** plugin (`anp-31-affirmations`) to Amplenote, generating structured, first-person AI affirmation notes powered by Google Gemini under `-reports/-affirmations`.

- **1-Click Install**: [Amplenote Plugin Directory](https://www.amplenote.com/plugins/5kcViqF1PqzsbrESVneD1puF)
- **Video Walkthrough**: [Watch on YouTube](https://youtu.be/N6p-kasn0OI)

### 🚀 New Features

- **AI Affirmations Note (`appOption`)**: Prompts for a Gemini model variant, affirmation topic (dropdown or custom requirement), and count (`1–50`), then creates and opens a timestamped note tagged `-reports/-affirmations`.
- **Guided Topic Selection & Custom Override**: Includes `Random Topic` (resolves to a concrete topic from the built-in 21-topic pool), 21 curated topics (`Self-Love`, `Confidence`, `Motivation`, `Abundance`, `Gratitude`, `Healing`, `Success`, `Prosperity`, `Health`, `Happiness`, `Personal Growth`, `Calmness`, `Protection`, `Clarity`, `Spirituality`, `Creativity`, `Relationships`, `Career`, `Parenting`, `Inner Peace`, `Resilience`), and `Custom…` paired with a 120-character `Custom Requirement` override.
- **Active Gemini Model Picker**: Offers `gemini-3.1-flash-lite` (Recommended, default), `gemini-3.5-flash-lite`, `gemini-4-hydrogen`, `gemini-3.8-flash`, and `gemini-3-flash-preview`, while filtering out legacy/retired entries.

### ⚡ Improvements

- **Deterministic Plugin-Owned Layout**: Requests structured JSON fields (`heading`, `context`, `affirmations[]`, `guidance`) via `buildAffirmationsSchema()` (`minItems`/`maxItems` pinned to the requested count) and renders every note deterministically in `renderAffirmationsNote()`.
- **Model & Count Provenance**: Caps rendered affirmations to the requested count and records the actually delivered count and the model that generated the output (annotated `(fallback from ...)` when a backup model took over).
- **Dynamic Token Budget & Truncation Diagnosis**: `computeAffirmationTokenBudget()` scales `maxOutputTokens` (`1024 + 96 * count`, up to `8192`) so larger sets are not cut off mid-JSON, and `parseJsonObject()` distinguishes truncated replies from malformed JSON.
- **Direct REST Client & Fallback Chain**: Replaced dynamic CDN SDK imports with a zero-dependency `fetch` client (`lib/api/gemini.js`) featuring `45,000 ms` `AbortController` timeouts across body reads, status-aware retries, Flash Lite fallback (`gemini-3.1-flash-lite` → `gemini-3.5-flash-lite`), and immediate chain advance on `404` / unsupported-model errors.
- **Upfront Input Normalization Notices**: `buildInputNotices()` surfaces any custom-topic truncation or count clamping/fallback in the start alert before spending a Gemini API call.

### 🐛 Bug Fixes

- **Prompt & Markdown Injection Containment**: Wrapped topics in `<topic>` tags (with angle brackets stripped) in `buildAffirmationsPrompt()`, routed all user/model/error strings through `sanitizeInline()`, and escaped markdown metacharacters and block markers via `escapeMarkdown()`.
- **Strict Input & Model Allowlisting**: Validated selected model ids against `GEMINI_MODELS` (`resolveModel()`), enforced strict whole-number parsing and `1..50` clamping in `resolveAffirmationCount()`, and guarded `app.prompt()` against non-array returns.
- **Multi-Part & Empty-Response Handling**: Updated `extractText()` to join non-thought text parts, added retryability for generic empty responses (`classifyEmptyResponse()`), and wrapped `assertSecureResponseUrl()` failures in non-retryable `GeminiError`.
- **Host Boundary Guards**: Validated `createNote` UUIDs, guarded `insertNoteContent()` / `openNote()` with `assertNoteUuid()`, treated `app.navigate(...) === false` as a failure, and included the new note's UUID in insert-failure alerts.
- **Wellness-Friendly Safety Thresholds**: Adjusted `GEMINI_SAFETY_SETTINGS` to `BLOCK_MEDIUM_AND_ABOVE` so benign wellness topics (`Healing`, `Protection`, `Resilience`) are not over-filtered.

### 📚 Documentation

- **Full Documentation Suite**: Added [README.md](README.md), [CODE_DOCUMENTATION.md](CODE_DOCUMENTATION.md), [DESIGN_PHILOSOPHY.md](DESIGN_PHILOSOPHY.md), [SECURITY.md](SECURITY.md) (0 critical, 0 warning, 16 passed checks), and [ds.md](ds.md) audit log.
- **Release & Video Assets**: Added GPL v3 [LICENSE](LICENSE), [RELEASE_NOTES.md](RELEASE_NOTES.md), [SOCIAL_MEDIA.md](SOCIAL_MEDIA.md), and [youtube/PREP.md](youtube/PREP.md).

### 🏗️ Infrastructure & Maintenance

- **Test Suite & Reports**: Added 5 Jest ESM suites (**59/59 tests passing**) under `test/` with generated reports (`test/affirmations.test.{md,txt,log}`).
- **Build & Tooling**: Compiled `build/affirmations.compiled.js` (`23,927` bytes, IIFE format) via `node esbuild.js 31`, with ESLint and Prettier passing cleanly across sources and tests.
