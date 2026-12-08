/**
 * @file index.js
 * @description Barrel for the API layer: Amplenote app wrappers and Gemini client exports.
 */

export {
  alert,
  createNote,
  getApiKey,
  insertNoteContent,
  openNote,
  prompt,
  requireApiKey
} from "./amplenote.js";

export { PLUGIN_NAME } from "../constants.js";

export {
  GeminiError,
  describeError,
  extractText,
  generateContent,
  generateContentWithRetry,
  generateStructuredFields,
  isRetryable
} from "./gemini.js";
