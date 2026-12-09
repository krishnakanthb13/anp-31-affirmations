/**
 * @file markdown.js
 * @description Pure markdown builders for generated affirmation notes. No app.* calls.
 */

import {
  DEFAULT_AFFIRMATION_COUNT,
  DEFAULT_GEMINI_MODEL,
  DEFAULT_TOPIC,
  NO_AFFIRMATIONS_FALLBACK,
  NO_PROSE_FALLBACK
} from "../constants.js";
import { formatStamp } from "./datetime.js";
import { trimText } from "./security.js";

/**
 * Escapes markdown metacharacters so model- or user-provided text renders as
 * literal content instead of headings, lists, emphasis, or links.
 *
 * @param {string} text - Already-sanitized single-line text.
 * @returns {string} - Text safe to embed in a markdown template.
 */
function escapeMarkdown(text) {
  return text
    .replace(/[\\`*_[\]#>]/g, "\\$&")
    .replace(/^(\d+)\./, "$1\\.")
    .replace(/^([-+])/, "\\$1");
}

/**
 * Renders the affirmation note body from structured fields returned by Gemini.
 *
 * @param {object} [fields={}] - Structured fields returned by the model.
 * @param {string} [fields.heading] - Section heading.
 * @param {string} [fields.context] - Brief framing context for the topic.
 * @param {string[]} [fields.affirmations] - Generated affirmations list.
 * @param {string} [fields.guidance] - Practical guidance to apply the affirmations.
 * @param {string} [fields.topic] - Fallback topic used if heading is blank.
 * @returns {string} - Rendered markdown body.
 */
export function renderAffirmationsNote({ heading, context, affirmations, guidance, topic } = {}) {
  const title = trimText(heading) || trimText(topic) || DEFAULT_TOPIC;
  const intro = trimText(context) || NO_PROSE_FALLBACK;
  const advice = trimText(guidance) || NO_PROSE_FALLBACK;
  const items = (Array.isArray(affirmations) ? affirmations : [affirmations])
    .map((item) => trimText(item))
    .filter(Boolean);

  const numberedList = items.length
    ? items.map((item, idx) => `${idx + 1}. ${escapeMarkdown(item)}`).join("\n")
    : `1. ${NO_AFFIRMATIONS_FALLBACK}`;

  return [
    `### ${escapeMarkdown(title)}`,
    "",
    `**Context:** ${escapeMarkdown(intro)}`,
    "",
    numberedList,
    "",
    `**Guidance:** ${escapeMarkdown(advice)}`
  ].join("\n");
}

/**
 * Appends the provenance footer to a rendered affirmation note body.
 *
 * @param {string} body - Rendered markdown body.
 * @param {object} [params={}] - Footer metadata.
 * @param {string} [params.topic] - Topic requested by the user.
 * @param {number} [params.count=DEFAULT_AFFIRMATION_COUNT] - Number of affirmations requested.
 * @param {string} [params.model=DEFAULT_GEMINI_MODEL] - Gemini model id used.
 * @param {string} [params.stamp] - Timestamp stamp (`YYMMDD_HHMMSS`).
 * @returns {string} - Full note markdown.
 */
export function buildAffirmationsNoteMarkdown(body, { topic, count, model, stamp } = {}) {
  const subject = trimText(topic) || DEFAULT_TOPIC;
  const safeCount = Number.isFinite(count) ? count : DEFAULT_AFFIRMATION_COUNT;
  const safeModel = trimText(model) || DEFAULT_GEMINI_MODEL;
  const safeStamp = trimText(stamp) || formatStamp();
  const footer = [
    "",
    `> Topic: ${escapeMarkdown(subject)}.`,
    `> When: Affirmations_Pro_${safeStamp}.`,
    `> Number of Affirmations: ${safeCount}.`,
    `> Model: ${escapeMarkdown(safeModel)}.`
  ].join("\n");

  return `${trimText(body)}\n${footer}`;
}
