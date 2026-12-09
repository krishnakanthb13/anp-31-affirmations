/**
 * @file index.js
 * @description Barrel for the API layer: Amplenote app wrappers and Gemini client exports.
 */

export {
  alert,
  createNote,
  deleteNote,
  getApiKey,
  insertNoteContent,
  openNote,
  prompt,
  requireApiKey,
  setStatus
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
