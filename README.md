# anp-31-affirmations

Amplenote plugin that generates structured, first-person AI affirmations notes powered by Gemini.

> **Structured output:** Affirmations are requested from Gemini as JSON fields and rendered deterministically by the plugin, keeping every generated note consistent across models and runs.
>
> 🚀 **1-Click Install**: [Amplenote Plugin Directory](https://www.amplenote.com/plugins/5kcViqF1PqzsbrESVneD1puF) · 🎥 **Video Walkthrough**: [Watch on YouTube](https://youtu.be/N6p-kasn0OI)
>
> 📄 **Technical details**: [CODE_DOCUMENTATION.md](CODE_DOCUMENTATION.md) · **Design rationale**: [DESIGN_PHILOSOPHY.md](DESIGN_PHILOSOPHY.md) · **Security audit**: [SECURITY.md](SECURITY.md) · **Code audit**: [ds.md](ds.md) · **Release notes**: [RELEASE_NOTES.md](RELEASE_NOTES.md) · **License**: [GPL v3](LICENSE)

| Command | Type | What it does |
| :--- | :--- | :--- |
| **AI Affirmations Note** | `appOption` | Prompts for a Gemini model, affirmation topic (dropdown or custom requirement), and count, then creates and opens a formatted note tagged `-reports/-affirmations`. |

## Quick Start & Install

### Option 1 — 1-Click Install (Recommended)

Install directly from the [Amplenote Plugin Directory](https://www.amplenote.com/plugins/5kcViqF1PqzsbrESVneD1puF), or watch the [YouTube walkthrough](https://youtu.be/N6p-kasn0OI) for a guided tour.

### Option 2 — Manual Install

1. Create a plugin note in Amplenote (e.g. **Affirmations Plugin**).
2. Add a metadata table at the top of the note:

   | Field | Value |
   | :--- | :--- |
   | `name` | Affirmations |
   | `description` | Generate structured AI affirmations notes powered by Gemini |
   | `icon` | self_improvement |
   | `setting` | Gemini API Key |

3. Add a JavaScript code block and paste [`build/affirmations.compiled.js`](build/affirmations.compiled.js) into it.
4. Enable the plugin under **Account Settings → Plugins** and add your Google AI Studio key ([get one](https://aistudio.google.com/app/apikey)) to the `Gemini API Key` plugin setting.
5. Open Quick Search / App Options and run **AI Affirmations Note**.

## Configuration

| Setting / Option | Default | Description |
| :--- | :--- | :--- |
| `Gemini API Key` | *(required)* | Amplenote plugin setting holding your Google Generative Language API key. |
| **Gemini Model variants** | `gemini-3.1-flash-lite` | Selectable active Gemini models (`gemini-3.1-flash-lite`, `gemini-3.5-flash-lite`, `gemini-4-hydrogen`, `gemini-3.8-flash`, `gemini-3-flash-preview`). |
| **Affirmations Topic** | `Random Topic` | Choose from 21 built-in topics (e.g. `Self-Love`, `Confidence`, `Gratitude`, `Inner Peace`, `Resilience`), `Random Topic` (picks a concrete topic automatically), or `Custom…`. |
| **Custom Requirement** | *(empty)* | Optional free-text prompt override (sanitized and capped at 120 characters; truncation is noted in the start alert). |
| **Number of Affirmations** | `10` | Requested affirmation count. Numeric input is clamped to `1–50`; non-numeric input falls back to `10`. Normalization is noted in the start alert. |

## How It Works

### Topic Selection & Concrete Randomness
- Choosing a built-in topic uses it directly.
- Typing into **Custom Requirement** overrides the topic dropdown.
- Choosing **Random Topic** (or selecting **Custom…** with a blank custom field) picks a concrete topic from the built-in 21-topic pool rather than sending the placeholder text `"Random Topic"` to the model.
- The resolved topic is sent inside `<topic>` tags that the model is instructed to treat strictly as subject matter, so a pasted requirement cannot steer the generation.
- Each generated note is titled `<Topic> — YYMMDD_HHMMSS` so repeated runs on the same topic never collide.

### Structured Output & Deterministic Layout
Gemini is called with `responseMimeType: "application/json"` and a count-pinned schema (`heading`, `context`, `affirmations[]` with `minItems`/`maxItems` set to the request, `guidance`). The plugin sanitizes every field, escapes markdown metacharacters, caps the list at the requested count, and renders the markdown:

```markdown
### Daily Confidence

**Context:** Confidence grows through consistent small wins.

1. I trust my abilities.
2. I speak with clarity and calm.

**Guidance:** Repeat each affirmation aloud every morning.

> Topic: Confidence.
> When: Affirmations_Pro_261208_090503.
> Number of Affirmations: 2.
> Model: gemini-3.1-flash-lite.
```

The footer is provenance, not aspiration: `Number of Affirmations` is the count actually delivered (the list is capped at the request) and `Model` names the model that actually generated the content, annotated as `gemini-3.1-flash-lite (fallback from gemini-4-hydrogen)` when a backup model had to take over.

### Reliability & Retry Fallback
Transient `429`, `5xx`, transport errors, and empty responses retry (`GEMINI_RETRY_ATTEMPTS = 2`, `800 ms` linear backoff) and fall back across `GEMINI_FLASH_LITE_CHAIN` (`gemini-3.1-flash-lite` → `gemini-3.5-flash-lite`); unknown or retired model ids advance to the next model immediately. Hard failures (`400`, `401`, `403`, safety blocks) abort immediately with an actionable alert. The JSON output token budget scales with the requested count, and a reply cut off by the token limit is reported as such instead of a generic parse error.

## Development & Verification

### Technical Details
- **Entry point**: `affirmations.js` (registers `appOption["AI Affirmations Note"]`).
- **Modular structure (`lib/`)**:
  - `lib/constants.js` — Gemini model catalog, 21 built-in topics, prompt/schema builders, input notices, and token budget scaling.
  - `lib/features/aiAffirmations.js` — End-to-end `runAiAffirmations` orchestration.
  - `lib/api/` (`amplenote.js`, `gemini.js`, `index.js`) — Isolated `app.*` wrappers and Gemini REST client with retries/fallback.
  - `lib/utils/` (`security.js`, `datetime.js`, `markdown.js`, `index.js`) — Pure sanitization, timestamping, and deterministic markdown rendering.
- **Bundler**: `node esbuild.js 31` compiles the ESM graph into an IIFE bundle at `build/affirmations.compiled.js` (~24 KB).

- **Bundle**: `node esbuild.js 31` → outputs `build/affirmations.compiled.js`
- **Test**: `$env:NODE_OPTIONS="--experimental-vm-modules"; node node_modules/jest/bin/jest.js "anp-31-affirmations/test" --verbose` (5 suites, 59 tests)
- **Lint & Format**: `npx prettier --check "anp-31-affirmations/affirmations.js" "anp-31-affirmations/lib/**/*.js"` and `npx eslint "anp-31-affirmations/affirmations.js" "anp-31-affirmations/lib"`
