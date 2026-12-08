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

export {
  GeminiError,
  describeError,
  extractText,
  generateContent,
  generateContentWithRetry,
  generateStructuredFields,
  isRetryable,
  warrantsModelFallback
} from "./gemini.js";
