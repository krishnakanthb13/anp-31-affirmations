# YouTube Video Preparation (PREP.md)

This document contains packaging metadata, a Gemini 3.8 Flash TTS Director Prompt, a user-focused walkthrough script, and a separate maintainer walkthrough for the **Affirmations Plugin** (`v0.0.10`) in Amplenote.

---

## 1. Packaging Metadata

### Title Options
* **Option A (Clear & Direct):** How to Use the Affirmations Plugin in Amplenote
* **Option B (Benefit-driven):** Create Personalized AI Affirmations Notes in Amplenote with the Affirmations Plugin
* **Install URL:** https://www.amplenote.com/plugins/5kcViqF1PqzsbrESVneD1puF
* **Video URL:** https://youtu.be/N6p-kasn0OI

### Thumbnail Plan
- **Background:** Use Amplenote's dark mode color (`#1E1E1E`) as the solid background color.
- **Text Formatting:**
  - **"AMPLENOTE PLUGIN:"** must be uppercase, using vibrant Amplenote blue (`#007AFF`), aligned to the center.
  - **AFFIRMATIONS** should be placed immediately below it in stark white, extra-large, bold typography.
- **Visual/Icon:** Place the official Amplenote logo/icon in the bottom right corner of the thumbnail.

### Description

✨ COMPLETE GUIDE TO THE AFFIRMATIONS PLUGIN FOR AMPLENOTE

A straightforward, fact-based walkthrough of the Affirmations plugin for Amplenote. In this video, we walk through how to configure your Gemini API key and use the **AI Affirmations Note** command to generate structured, first-person affirmation notes directly inside your Amplenote workspace.

Pick from 21 curated affirmation topics—or let the plugin choose a random topic for you—or type your own custom requirement, set how many affirmations you want, and get a clean, organized note with context, numbered affirmations, daily practice guidance, and a clear summary footer.

🔗 ESSENTIAL LINKS & RESOURCES
* Official 1-Click Install: https://www.amplenote.com/plugins/5kcViqF1PqzsbrESVneD1puF
* Watch Video: https://youtu.be/N6p-kasn0OI
* GitHub Repo: https://github.com/krishnakanthb13/anp-31-affirmations
* Try Amplenote (Sign Up): https://www.amplenote.com/signup?ref=7JGSMI4H0
* Explore My Amplenote Plugins: https://krishnakanthb13.github.io/A/
* Alternative Plugins Page: https://public.amplenote.com/Y3dy91/krishna-plugins
* Browse Official Amplenote Plugins: https://www.amplenote.com/plugins
* Support My Work & Development: https://krishnakanthb13.github.io/S/

🕒 VIDEO TIMESTAMPS
0:00 - Introduction & Overview
0:17 - Settings & Configuration (Gemini API Key)
0:40 - Running AI Affirmations Note (Model, Topic & Count)
1:32 - Custom Requirements & Random Topic Selection
2:15 - Reviewing the Generated Affirmations Note & Conclusion

📋 FEATURE BREAKDOWN

AI AFFIRMATIONS NOTE (APP OPTION)
* Model Picker: Choose between Gemini 3.1 Flash Lite (Recommended), Gemini 3.5 Flash Lite, Gemini 4 Hydrogen, Gemini 3.8 Flash, and Gemini 3 Flash.
* Topic Dropdown & Random Topic: Select from 21 built-in topics (Self-Love, Confidence, Motivation, Abundance, Gratitude, Healing, Success, Prosperity, Health, Happiness, Personal Growth, Calmness, Protection, Clarity, Spirituality, Creativity, Relationships, Career, Parenting, Inner Peace, Resilience), or pick Random Topic to have the plugin choose one automatically.
* Custom Requirement Override: Optionally type a custom focus (up to 120 characters) to override the dropdown.
* Flexible Count: Request anywhere from 1 to 50 affirmations (defaults to 10), with clear feedback if an input is adjusted.
* Structured Note Output: Creates and opens a timestamped note tagged `-reports/-affirmations` containing a heading, context, numbered first-person affirmations, daily guidance, and a footer showing the topic, timestamp, delivered count, and model used.

#Amplenote #Affirmations #Productivity #PKM #GeminiAI #Mindfulness #OpenSource

---

## 2. Gemini 3.8 Flash TTS Director Prompt

```text
Audio Profile:
Professional, friendly software developer and educator; clear, neutral American accent; calm, articulate, and encouraging cadence.

Scene:
Quiet recording studio, close-mic screencast narration with clean room tone and zero echo.

Director's Notes:
Keep delivery conversational, warm, and factual; pause deliberately after section transitions; enunciate setting names and menu options clearly without rushing.

Transcript:
[warmly] Welcome to this walkthrough of the Affirmations plugin for Amplenote. If you like starting your day with focused, positive reflection, this plugin lets you generate structured, first-person affirmations right inside your notes using Google Gemini.

<long pause>

[clear enunciate] Let's start with configuration. Once you have the plugin enabled from the Amplenote Plugin Marketplace, open its plugin settings and look for the setting labeled Gemini A-P-I Key. Paste your Google A-I Studio key there. If you ever run the plugin without a key configured, it will alert you right away before prompting you for options.

<long pause>

[conversational] Moving on to generating an affirmations note. Open Quick Search or the App Options menu and select A-I Affirmations Note. A dialog opens with four inputs.

First is Gemini Model variants. By default, it selects Gemini 3.1 Flash Lite, which is recommended for its generous free-tier limits. You can also switch to Gemini 3.5 Flash Lite, Gemini 4 Hydrogen, Gemini 3.8 Flash, or Gemini 3 Flash.

Second is the Affirmations Topic dropdown. It starts on Random Topic, followed by twenty-one curated topics including Self-Love, Confidence, Gratitude, Healing, Calmness, Inner Peace, and Resilience. When you leave it on Random Topic, the plugin picks a concrete topic from that list automatically instead of using a generic label.

Third is Custom Requirement. This optional text field overrides the dropdown whenever you type into it—for example, morning affirmations for calm focus before a big presentation.

Fourth is Number of Affirmations. It defaults to ten, and you can request anywhere from one to fifty affirmations. If you enter something outside that range or leave it non-numeric, the plugin lets you know in the start alert before generating.

<long pause>

[confident] Once you submit, you'll see a brief confirmation alert while Gemini builds your set. A moment later, the plugin creates a new note tagged reports slash affirmations, titles it with your topic and a timestamp so repeated runs never collide, opens the note for you, and alerts you that it's ready.

Inside the note, you get a clean heading, a short Context paragraph, your numbered list of first-person affirmations, a Guidance section on how to practice them daily, and a footer showing the topic, timestamp, delivered count, and the model that actually generated the note.

<long pause>

[warmly] To recap: configure your Gemini A-P-I Key once, run A-I Affirmations Note from App Options, pick a model, choose a topic or type a custom requirement, set your count, and review your new note. Links to the GitHub repository, Amplenote, and my other plugins are in the description below. Thanks for watching!
```

---

## 3. Walkthrough Script (User-Focused)

### Introduction & Overview
Welcome to this walkthrough of the **Affirmations** plugin for Amplenote. If you enjoy starting your day with focused, positive reflection, this plugin lets you generate structured, first-person affirmations directly inside your notes using Google Gemini.

> **TL;DR:** One command (`AI Affirmations Note`) generates a complete, timestamped affirmations note tailored to your chosen topic and count.

### Settings & Configuration
Once you have the plugin enabled from the Amplenote Plugin Marketplace, open the plugin's settings and locate **Gemini API Key**. Paste your Google AI Studio key there. If the key is missing when you run the command, the plugin alerts you immediately before opening the options dialog.

> **TL;DR:** Add your `Gemini API Key` in the plugin settings before your first run.

### Using AI Affirmations Note
Open Quick Search or the App Options menu and select **AI Affirmations Note**. A prompt appears with four fields:

1. **Gemini Model variants**: Defaults to `Gemini 3.1 Flash Lite` (Recommended), with options for `Gemini 3.5 Flash Lite`, `Gemini 4 Hydrogen`, `Gemini 3.8 Flash`, and `Gemini 3 Flash`.
2. **Affirmations Topic**: Defaults to `Random Topic`, plus 21 curated topics (`Self-Love`, `Confidence`, `Motivation`, `Abundance`, `Gratitude`, `Healing`, `Success`, `Prosperity`, `Health`, `Happiness`, `Personal Growth`, `Calmness`, `Protection`, `Clarity`, `Spirituality`, `Creativity`, `Relationships`, `Career`, `Parenting`, `Inner Peace`, `Resilience`), and `Custom…`. Selecting `Random Topic` automatically picks a concrete topic from the built-in pool.
3. **Custom Requirement (optional - overrides the dropdown)**: Enter any specific focus (up to 120 characters) to override the dropdown selection.
4. **Number of Affirmations**: Defaults to `10` and accepts values from `1` to `50`. Any clamping or fallback adjustment is shown in the start alert.

After submitting, the plugin creates a new note tagged `-reports/-affirmations` with a timestamped title (`<Topic> — YYMMDD_HHMMSS`), writes the structured sections (**Heading**, **Context**, numbered **Affirmations**, **Guidance**, and provenance footer), opens the note, and displays a completion alert.

> **TL;DR:** Pick a model, choose a topic or type a custom requirement, set your count (1–50), and your formatted affirmations note opens automatically.

### Conclusion & Wrap-Up
That's the **Affirmations** plugin for Amplenote—a quick way to build organized, repeatable affirmation notes under `-reports/-affirmations`. Check the description for the GitHub repository, Amplenote sign-up link, and additional plugins.

---

## 4. Maintainer Code Walkthrough (Separate Developer Section)

For contributors maintaining `anp-31-affirmations`:
- **Entry Point (`affirmations.js`)**: Declares `appOption["AI Affirmations Note"]` → `runAiAffirmations`.
- **Configuration & Contracts (`lib/constants.js`)**: Holds the `GEMINI_MODELS` catalog with `resolveModel()` allowlisting, `AFFIRMATION_TOPICS`, strict `resolveAffirmationCount()` (`1..50`) with `buildInputNotices()`, `computeAffirmationTokenBudget()` (`1024 + 96 * count`, capped at `8192`), `<topic>`-delimited `buildAffirmationsPrompt()`, and count-pinned `buildAffirmationsSchema()`.
- **API Layer (`lib/api/`)**: `amplenote.js` wraps all `app.*` calls with `assertNoteUuid()` and declined-navigation checks; `gemini.js` implements direct `fetch` calls to `generativelanguage.googleapis.com`, 45 s `AbortController` timeouts across body reads, HTTPS redirect enforcement, status-aware retries + `warrantsModelFallback()`, multi-part/thought-aware `extractText()`, and `{ fields, modelUsed }` provenance.
- **Utilities (`lib/utils/`)**: `security.js` (`sanitizeInline`, `trimText`, `assertSecureResponseUrl`), `datetime.js` (`formatStamp`, `buildNoteTitle`), and `markdown.js` (`escapeMarkdown`, `renderAffirmationsNote`, `buildAffirmationsNoteMarkdown`).
- **Build & Tests**: Bundle with `node esbuild.js 31` (`build/affirmations.compiled.js`, IIFE format, ~24 KB); run the 59-test Jest ESM suite via `$env:NODE_OPTIONS="--experimental-vm-modules"; node node_modules/jest/bin/jest.js "anp-31-affirmations/test"`.
