/**
 * @file aiAffirmations.js
 * @description AI affirmations note writer: prompts for a Gemini model, topic
 * (dropdown or custom requirement), and count, generates affirmations with Gemini,
 * then creates and opens a formatted note under `-reports/-affirmations`.
 */

import {
  alert,
  createNote,
  deleteNote,
  generateStructuredFields,
  insertNoteContent,
  openNote,
  prompt,
  requireApiKey,
  setStatus
} from "../api/index.js";
import {
  AFFIRMATIONS_FIELDS,
  AI_DISCLAIMER,
  DEFAULT_AFFIRMATION_COUNT,
  DEFAULT_GEMINI_MODEL,
  DEFAULT_TOPIC,
  ERROR_MESSAGE_MAX_LENGTH,
  GEMINI_FLASH_LITE_CHAIN,
  PLUGIN_NAME,
  STATUS_MESSAGES,
  TAG_AFFIRMATIONS_REPORTS,
  buildAffirmationsPrompt,
  buildAffirmationsSchema,
  buildInputNotices,
  buildModelOptions,
  buildTopicInputs,
  computeAffirmationTokenBudget,
  resolveAffirmationCount,
  resolveModel,
  resolveTopic
} from "../constants.js";
import { normalizePromptResult } from "../utils/coerce.js";
import {
  buildAffirmationsNoteMarkdown,
  buildNoteTitle,
  formatStamp,
  renderAffirmationsNote,
  sanitizeInline
} from "../utils/index.js";

/**
 * Alerts the user about a failure, sanitizing the upstream message first.
 *
 * @param {object} app - Amplenote API object.
 * @param {string} summary - Fixed, trusted lead-in describing what failed.
 * @param {any} err - Caught error.
 * @returns {Promise<void>}
 */
async function alertFailure(app, summary, err) {
  const detail = sanitizeInline(err?.message, ERROR_MESSAGE_MAX_LENGTH);
  await alert(app, detail ? `${summary}\n\n${detail}` : summary, { preface: PLUGIN_NAME });
}

/**
 * Collects the model, topic (dropdown or custom), and affirmation count from the user.
 *
 * @param {object} app - Amplenote API object.
 * @returns {Promise<{ model: string, topic: string, count: number, notices: string[] } | null>} - Choices, or null when cancelled.
 */
async function collectOptions(app) {
  const inputs = [
    {
      label: "Gemini Model variants",
      type: "select",
      options: buildModelOptions(),
      value: DEFAULT_GEMINI_MODEL
    },
    ...buildTopicInputs(),
    {
      label: "Number of Affirmations",
      type: "string",
      value: String(DEFAULT_AFFIRMATION_COUNT)
    }
  ];
  const result = await prompt(app, AI_DISCLAIMER, { inputs });
  if (result === null || result === undefined || typeof result !== "object") return null;
  const values = normalizePromptResult(result, inputs);
  if (!values) return null;

  // Values are positional; `normalizePromptResult` also supports label-keyed object results.
  const [model, selectedTopic, customTopic, rawCount] = values;
  return {
    model: resolveModel(model),
    topic: resolveTopic(selectedTopic, customTopic),
    count: resolveAffirmationCount(rawCount),
    notices: buildInputNotices(customTopic, rawCount)
  };
}

/**
 * Generates affirmations with Gemini and writes them into a new note under `-reports/-affirmations`.
 *
 * @param {object} app - Amplenote API object.
 * @returns {Promise<void>}
 */
export async function runAiAffirmations(app) {
  const apiKey = await requireApiKey(app);
  if (!apiKey) return;

  let options;
  try {
    options = await collectOptions(app);
  } catch (err) {
    await alertFailure(app, "Could not read your affirmation options.", err);
    return;
  }

  if (!options) {
    await alert(app, STATUS_MESSAGES.cancelled, { preface: PLUGIN_NAME });
    return;
  }

  if (options.notices.length) {
    await alert(app, options.notices.join("\n"), { preface: PLUGIN_NAME });
  }
  setStatus(app, "Generating your affirmations note…");

  let generated;
  try {
    // The user's model choice goes first, then the Flash Lite backups.
    const models = [options.model, ...GEMINI_FLASH_LITE_CHAIN.filter((m) => m !== options.model)];

    generated = await generateStructuredFields({
      apiKey,
      models,
      fields: AFFIRMATIONS_FIELDS,
      responseSchema: buildAffirmationsSchema(options.count),
      maxOutputTokens: computeAffirmationTokenBudget(options.count),
      prompt: buildAffirmationsPrompt({ topic: options.topic, count: options.count })
    });
  } catch (err) {
    setStatus(app, "");
    await alertFailure(app, "Affirmations generation failed.", err);
    return;
  }

  const { fields: generatedFields, modelUsed } = generated;
  const fields = {
    ...generatedFields,
    affirmations: generatedFields.affirmations.slice(0, options.count)
  };
  const modelLabel = modelUsed === options.model ? modelUsed : `${modelUsed} (fallback from ${options.model})`;

  const now = new Date();
  const stamp = formatStamp(now);
  const title = buildNoteTitle(options.topic, DEFAULT_TOPIC, now);
  const markdown = buildAffirmationsNoteMarkdown(
    renderAffirmationsNote({ ...fields, topic: options.topic }),
    {
      topic: options.topic,
      count: fields.affirmations.length,
      model: modelLabel,
      stamp
    }
  );

  setStatus(app, "Saving your affirmations note…");

  let uuid;
  try {
    uuid = await createNote(app, title, [TAG_AFFIRMATIONS_REPORTS]);
    if (typeof uuid !== "string" || !uuid.trim()) {
      throw new Error("Note creation returned no UUID.");
    }
    await insertNoteContent(app, uuid, markdown);
  } catch (err) {
    setStatus(app, "");
    let summary = "Could not create the affirmations note.";
    if (uuid) {
      summary = `Could not write the affirmations into the new note (${uuid}).`;
      try {
        const deleted = await deleteNote(app, uuid);
        summary +=
          deleted === false ? " An empty note may have been left behind." : " The empty note was removed.";
      } catch {
        summary += " An empty note may have been left behind.";
      }
    }
    await alertFailure(app, summary, err);
    return;
  }

  setStatus(app, "");

  try {
    await openNote(app, uuid);
  } catch (err) {
    await alertFailure(app, "Affirmations saved, but the note could not be opened.", err);
    return;
  }

  await alert(app, STATUS_MESSAGES.completed, { preface: PLUGIN_NAME });
}
