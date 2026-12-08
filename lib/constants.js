/**
 * @file constants.js
 * @description Configuration, Gemini model catalog, topic lists, and prompt templates
 * for the Amplenote Affirmations plugin (anp-31-affirmations).
 */

import { sanitizeInline } from "./utils/security.js";

export const PLUGIN_NAME = "Affirmations";

export const SETTING_API_KEY = "Gemini API Key";

export const TAG_AFFIRMATIONS_REPORTS = "-reports/-affirmations";

export const TOPIC_MAX_LENGTH = 120;
export const AFFIRMATION_ITEM_MAX_LENGTH = 500;
export const AFFIRMATION_PROSE_MAX_LENGTH = 800;
export const ERROR_MESSAGE_MAX_LENGTH = 300;

export const GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta";

export const GEMINI_SAFETY_SETTINGS = [
  { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_LOW_AND_ABOVE" },
  { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_LOW_AND_ABOVE" },
  { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_LOW_AND_ABOVE" },
  { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_LOW_AND_ABOVE" }
];

/**
 * Gemini text-out models aligned with anp-30-quotes.
 * `legacy: true` marks models that are retired or scheduled for shutdown.
 */
export const GEMINI_MODELS = [
  {
    label: "Gemini 3.1 Flash Lite (15 RPM / 500 RPD) - Recommended",
    value: "gemini-3.1-flash-lite"
  },
  {
    label: "Gemini 3.5 Flash Lite (15 RPM / 500 RPD)",
    value: "gemini-3.5-flash-lite"
  },
  {
    label: "Gemini 4 Hydrogen (5 RPM / 20 RPD) - Newest",
    value: "gemini-4-hydrogen"
  },
  {
    label: "Gemini 3.8 Flash (5 RPM / 20 RPD)",
    value: "gemini-3.8-flash"
  },
  {
    label: "Gemini 3 Flash (5 RPM / 20 RPD)",
    value: "gemini-3-flash-preview"
  },
  {
    label: "Gemini 3.6 Flash (5 RPM / 20 RPD) - Legacy, shutting down Jan 28 2027",
    value: "gemini-3.6-flash",
    legacy: true
  },
  {
    label: "Gemini 2.5 Flash Lite (10 RPM / 20 RPD) - Legacy, retired",
    value: "gemini-2.5-flash-lite",
    legacy: true
  }
];

export const DEFAULT_GEMINI_MODEL = "gemini-3.1-flash-lite";

/**
 * Model options for the picker, excluding legacy entries.
 *
 * @returns {Array<{ label: string, value: string }>} - Selectable model options.
 */
export function buildModelOptions() {
  return GEMINI_MODELS.filter((model) => !model.legacy).map(({ label, value }) => ({ label, value }));
}

export const GEMINI_FLASH_LITE_CHAIN = ["gemini-3.1-flash-lite", "gemini-3.5-flash-lite"];

export const GEMINI_RETRY_ATTEMPTS = 2;
export const GEMINI_RETRY_DELAY_MS = 800;
export const GEMINI_TEMPERATURE = 0.9;
export const GEMINI_MAX_OUTPUT_TOKENS = 2048;
export const GEMINI_TIMEOUT_MS = 45000;

export const AI_DISCLAIMER =
  "Affirmations Generation to start with. Disclaimer: Please be aware that humans may review or read any shared content to ensure compliance, quality, and accuracy in accordance with Gemini's policies.";

export const STATUS_MESSAGES = {
  cancelled: "Operation has been cancelled. Tata! Bye Bye! Cya!",
  started: "Operation has started. It may take a couple of seconds for it to complete!",
  completed: "Operation has been Completed. You can start with your Affirmations Enlightenment on the mentioned Topic."
};

export const DEFAULT_TOPIC = "Random Topic";
export const DEFAULT_AFFIRMATION_COUNT = 10;
export const MIN_AFFIRMATION_COUNT = 1;
export const MAX_AFFIRMATION_COUNT = 50;

export const NO_AFFIRMATIONS_FALLBACK = "No affirmations returned.";
export const NO_PROSE_FALLBACK = "No details returned.";

// Topic dropdown entries. `CUSTOM_TOPIC` pairs with the optional custom text input.
export const CUSTOM_TOPIC = "custom";

export const AFFIRMATION_TOPICS = [
  "Random Topic",
  "Self-Love",
  "Confidence",
  "Motivation",
  "Abundance",
  "Gratitude",
  "Healing",
  "Success",
  "Prosperity",
  "Health",
  "Happiness",
  "Personal Growth",
  "Calmness",
  "Protection",
  "Clarity",
  "Spirituality",
  "Creativity",
  "Relationships",
  "Career",
  "Parenting",
  "Inner Peace",
  "Resilience"
];

export const TOPIC_POOL = AFFIRMATION_TOPICS.filter((topic) => topic !== DEFAULT_TOPIC);

/**
 * Picks a concrete topic at random from `TOPIC_POOL`.
 *
 * @param {() => number} [random=Math.random] - Random source, injectable for tests.
 * @returns {string} - A concrete topic such as `Confidence`.
 */
export function pickRandomTopic(random = Math.random) {
  const index = Math.floor(random() * TOPIC_POOL.length);
  const clamped = Math.min(Math.max(index, 0), TOPIC_POOL.length - 1);
  return TOPIC_POOL[clamped];
}

/**
 * Builds the topic select dropdown plus the optional custom-requirement text input.
 * The custom field overrides the dropdown when the user types into it.
 *
 * @returns {Array<object>} - `app.prompt` input descriptors.
 */
export function buildTopicInputs() {
  return [
    {
      label: "Affirmations Topic",
      type: "select",
      value: DEFAULT_TOPIC,
      options: [
        ...AFFIRMATION_TOPICS.map((topic) => ({ label: topic, value: topic })),
        { label: "Custom…", value: CUSTOM_TOPIC }
      ]
    },
    {
      label: "Custom Requirement (optional - overrides the dropdown)",
      type: "text",
      placeholder: "Eg: Morning affirmations for calm focus before an important presentation"
    }
  ];
}

/**
 * Resolves the effective topic from the dropdown selection and the custom field.
 *
 * @param {string} topic - Selected topic, or `CUSTOM_TOPIC`.
 * @param {string} custom - Free-text requirement typed by the user.
 * @param {() => number} [random=Math.random] - Random source, injectable for tests.
 * @returns {string} - Concrete topic to send to the model.
 */
export function resolveTopic(topic, custom, random = Math.random) {
  const typed = sanitizeInline(custom, TOPIC_MAX_LENGTH);
  if (typed) return typed;

  const selected = sanitizeInline(topic, TOPIC_MAX_LENGTH);
  if (!selected || selected === CUSTOM_TOPIC || selected === DEFAULT_TOPIC) {
    return pickRandomTopic(random);
  }

  return selected;
}

/**
 * Normalizes the requested number of affirmations to a safe integer range.
 *
 * @param {string|number} rawCount - Raw input value from `app.prompt`.
 * @returns {number} - Clamped affirmation count.
 */
export function resolveAffirmationCount(rawCount) {
  const parsed = Number.parseInt(String(rawCount ?? "").trim(), 10);
  if (!Number.isFinite(parsed) || parsed < MIN_AFFIRMATION_COUNT) {
    return DEFAULT_AFFIRMATION_COUNT;
  }
  return Math.min(parsed, MAX_AFFIRMATION_COUNT);
}

/**
 * Builds the Gemini prompt for an affirmations note paired with `AFFIRMATIONS_SCHEMA`.
 *
 * @param {object} params - Prompt parameters.
 * @param {string} params.topic - Concrete topic to write about.
 * @param {number} params.count - Number of affirmations to generate.
 * @returns {string} - The composed prompt.
 */
export function buildAffirmationsPrompt({ topic, count }) {
  return `Write ${count} empowering, first-person affirmations on the topic: ${topic}.

Return:
- heading: a clear, inspiring title for this affirmation set.
- context: 2-3 sentences explaining the mindset and purpose behind this topic.
- affirmations: an array of exactly ${count} concise, positive first-person affirmations ("I am...", "I choose...", etc.).
- guidance: 2-3 sentences guiding the user on how to practice and revisit these affirmations daily.

Do not use markdown inside any field.`;
}

export const AFFIRMATIONS_SCHEMA = {
  type: "object",
  properties: {
    heading: { type: "string" },
    context: { type: "string" },
    affirmations: { type: "array", items: { type: "string" } },
    guidance: { type: "string" }
  },
  required: ["heading", "context", "affirmations", "guidance"]
};

export const AFFIRMATIONS_FIELDS = {
  heading: "string",
  context: "string",
  affirmations: "string[]",
  guidance: "string"
};
