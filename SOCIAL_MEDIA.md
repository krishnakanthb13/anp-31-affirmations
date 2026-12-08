# Social Media Release Drafts

## Title
Released: Affirmations v0.0.10

## LinkedIn
Just shipped Affirmations v0.0.10 for Amplenote, an open-source plugin for generating structured, first-person AI affirmation notes with Google Gemini.

Instead of asking you to retype topics into a blank text box or letting an AI invent inconsistent formatting, Affirmations v0.0.10 keeps the workflow fast and predictable:

1. Guided Topic Selection & Custom Override:
- Pick from 21 curated topics (Self-Love, Confidence, Gratitude, Healing, Inner Peace, Resilience, and more).
- Choose Random Topic to have the plugin pick a concrete topic from the pool rather than sending a generic placeholder.
- Or type a Custom Requirement (up to 120 characters) to override the dropdown for a specific moment or goal.

2. Structured Output & Deterministic Notes:
- Choose from active Gemini models (defaulting to Gemini 3.1 Flash Lite) and request 1 to 50 affirmations.
- Gemini returns structured JSON fields (heading, context, affirmations list, and daily guidance), and the plugin renders the entire note deterministically under -reports/-affirmations with a timestamped title and a provenance footer showing the delivered count and the model that actually generated the note.

Under the hood, v0.0.10 includes a zero-dependency Gemini REST client with count-scaled token budgets, status-aware retries and Flash Lite fallback, strict input/output sanitization, markdown escaping, and 59 passing Jest tests.

Explore the source code, architecture docs, and compiled bundle on GitHub:
https://github.com/krishnakanthb13/anp-31-affirmations

1-Click Install:
https://www.amplenote.com/plugins/5kcViqF1PqzsbrESVneD1puF

Watch the walkthrough video:
https://youtu.be/N6p-kasn0OI

#OpenSource #Dev #Update #Amplenote #Productivity #PKM #JavaScript #GeminiAI

---

## Twitter/X
Affirmations v0.0.10 for Amplenote ✨

Structured Gemini AI affirmations with 21 topics & custom input.

Install: https://www.amplenote.com/plugins/5kcViqF1PqzsbrESVneD1puF
Video: https://youtu.be/N6p-kasn0OI
Code: https://github.com/krishnakanthb13/anp-31-affirmations

---

## Bluesky
Affirmations v0.0.10 for Amplenote is live! Generate structured Gemini AI affirmations with 21 topics & custom input.

Install: https://www.amplenote.com/plugins/5kcViqF1PqzsbrESVneD1puF
Video: https://youtu.be/N6p-kasn0OI
Code: https://github.com/krishnakanthb13/anp-31-affirmations #OpenSource

---

## Mastodon
Just released Affirmations v0.0.10 for Amplenote! ✨

- 21 curated affirmation topics, concrete Random Topic selection, plus custom prompt override
- Active Gemini model picker with status-aware retries & Flash Lite fallback
- Count-pinned structured JSON output rendered deterministically under -reports/-affirmations
- 59/59 passing Jest tests & full security hardening

Install: https://www.amplenote.com/plugins/5kcViqF1PqzsbrESVneD1puF
Video: https://youtu.be/N6p-kasn0OI
Code: https://github.com/krishnakanthb13/anp-31-affirmations #OpenSource #Amplenote

---

## Reddit
**Suggested Subreddits:** `r/Amplenote`, `r/NoteTaking`, `r/PKM`, `r/Productivity`, `r/javascript`, `r/Mindfulness`

**Suggested Title:** Affirmations v0.0.10 for Amplenote — structured Gemini AI affirmation notes with topic presets, custom overrides & Flash Lite fallback

I just released **Affirmations v0.0.10** (`anp-31-affirmations`), an open-source Amplenote plugin that turns a quick `appOption` prompt into a structured, timestamped affirmations note tagged `-reports/-affirmations`.

### What it does
- **Model Picker**: Supports `gemini-3.1-flash-lite` (default), `gemini-3.5-flash-lite`, `gemini-4-hydrogen`, `gemini-3.8-flash`, and `gemini-3-flash-preview`.
- **21 Topics + Custom Override**: Pick from built-in topics like `Confidence`, `Gratitude`, `Inner Peace`, or `Resilience`, select `Random Topic` (which resolves to a concrete topic from the pool instead of passing a literal placeholder), or enter a custom requirement.
- **1–50 Affirmations**: Scales the Gemini `maxOutputTokens` budget with your requested count and renders a consistent note with **Heading**, **Context**, numbered **Affirmations**, **Guidance**, and a provenance footer showing the delivered count and actual model used.

### Technical highlights
- Replaced dynamic CDN SDK loading with a zero-dependency `fetch` REST client (`lib/api/gemini.js`) featuring `45 s` `AbortController` timeouts across body reads, HTTPS redirect verification, and automatic fallback across Flash Lite models on `429`/`5xx`/`404`.
- Treated both user inputs and model outputs as untrusted boundaries: `<topic>` delimiters, `sanitizeInline()` single-line collapsing/capping, and `escapeMarkdown()` before writing to the note.
- Verified with **59/59 passing Jest ESM tests** across 5 suites, plus ESLint, Prettier, and `esbuild` bundling (`build/affirmations.compiled.js`).

- **1-Click Install**: https://www.amplenote.com/plugins/5kcViqF1PqzsbrESVneD1puF
- **Video Walkthrough**: https://youtu.be/N6p-kasn0OI
- **Source, docs, and compiled bundle**: https://github.com/krishnakanthb13/anp-31-affirmations
