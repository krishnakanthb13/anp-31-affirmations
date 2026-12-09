/**
 * @file gemini.js
 * @description Google Gemini REST client (generativelanguage.googleapis.com).
 * Builds the request, applies a timeout, normalizes candidate/error shapes, supports
 * structured JSON output, and retries transient failures across a Flash Lite fallback chain.
 */

import {
  AFFIRMATION_ITEM_MAX_LENGTH,
  AFFIRMATION_PROSE_MAX_LENGTH,
  ERROR_MESSAGE_MAX_LENGTH,
  GEMINI_BASE_URL,
  GEMINI_FLASH_LITE_CHAIN,
  GEMINI_MAX_OUTPUT_TOKENS,
  GEMINI_MAX_RETRY_DELAY_MS,
  GEMINI_RETRY_ATTEMPTS,
  GEMINI_RETRY_DELAY_MS,
  GEMINI_SAFETY_SETTINGS,
  GEMINI_TEMPERATURE,
  GEMINI_TIMEOUT_MS,
  GEMINI_TOTAL_TIMEOUT_MS,
  TOPIC_MAX_LENGTH
} from "../constants.js";
import { assertHttpsUrl, assertSecureResponseUrl, sanitizeInline } from "../utils/security.js";

const RETRYABLE_STATUSES = new Set([0, 429, 500, 502, 503, 504]);

/**
 * Error carrying the HTTP status so callers can decide whether a retry is worthwhile.
 */
export class GeminiError extends Error {
  /**
   * @param {string} message - User-facing message.
   * @param {number} status - HTTP status code (0 for network/timeout failures).
   * @param {boolean} [retryable] - Explicit retry override; when omitted the status decides.
   */
  constructor(message, status, retryable) {
    super(message);
    this.name = "GeminiError";
    this.status = status;
    this.retryable = retryable;
  }
}

/**
 * Parses a `Retry-After` header (seconds or HTTP date) into a bounded delay in ms.
 *
 * @param {any} value - Raw `Retry-After` header value.
 * @returns {number|undefined} - Delay in milliseconds, or undefined when absent/invalid.
 */
export function parseRetryAfter(value) {
  if (typeof value !== "string" || !value.trim()) return undefined;

  const trimmed = value.trim();
  const seconds = Number(trimmed);
  if (Number.isFinite(seconds)) {
    if (seconds <= 0) return 0;
    return Math.min(seconds * 1000, GEMINI_MAX_RETRY_DELAY_MS);
  }

  const dateMs = Date.parse(trimmed);
  if (Number.isNaN(dateMs)) return undefined;
  return Math.min(Math.max(0, dateMs - Date.now()), GEMINI_MAX_RETRY_DELAY_MS);
}

/**
 * Whether a failed attempt should be retried.
 *
 * @param {unknown} err - Caught error.
 * @returns {boolean} - True for overload, throttling, network, or empty-response failures.
 */
export function isRetryable(err) {
  if (!(err instanceof GeminiError)) return false;
  return err.retryable === undefined ? RETRYABLE_STATUSES.has(err.status) : err.retryable;
}

/**
 * Whether a failed attempt should advance to the next model in the chain instead
 * of retrying (unknown, retired, or unsupported model ids).
 *
 * @param {unknown} err - Caught error.
 * @returns {boolean} - True when another model might succeed.
 */
export function warrantsModelFallback(err) {
  if (!(err instanceof GeminiError)) return false;
  if (err.status === 404) return true;
  return err.status === 400 && /not found|not supported/i.test(err.message);
}

/**
 * Extracts the concatenated text from a `generateContent` response, joining every
 * text part (responses may be split across parts) and skipping thought summaries.
 *
 * @param {object} data - Parsed API response.
 * @returns {string} - The text content, or an empty string when absent.
 */
export function extractText(data) {
  const parts = data?.candidates?.[0]?.content?.parts || [];
  return parts
    .filter((part) => typeof part?.text === "string" && part?.thought !== true)
    .map((part) => part.text)
    .join("")
    .trim();
}

/**
 * Turns a failed Gemini response into a readable error message.
 *
 * @param {number} status - HTTP status code.
 * @param {object|null} data - Parsed response body, when available.
 * @returns {string} - A user-facing error message.
 */
export function describeError(status, data) {
  const apiMessage = sanitizeInline(data?.error?.message, ERROR_MESSAGE_MAX_LENGTH);
  const blocked = sanitizeInline(data?.promptFeedback?.blockReason, ERROR_MESSAGE_MAX_LENGTH);

  if (status === 401 || status === 403) {
    return 'Gemini rejected the API key. Check the "Gemini API Key" setting in the plugin note.';
  }
  if (status === 429) {
    return "Gemini rate limit reached. Wait a moment or switch to a model with a higher free-tier limit.";
  }
  if (blocked) {
    return `Gemini blocked this request (${blocked}). Try a different topic.`;
  }
  if (apiMessage) {
    return `Gemini error ${status}: ${apiMessage}`;
  }
  return `Gemini request failed with status ${status}.`;
}

/**
 * Waits for the specified delay before retrying.
 *
 * @param {number} ms - Delay duration in milliseconds.
 * @returns {Promise<void>} - Resolves after `ms` milliseconds.
 */
function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Builds a timeout `GeminiError` for an aborted request or body read.
 *
 * @param {number} timeoutMs - Configured timeout in milliseconds.
 * @returns {GeminiError} - Timeout error with HTTP status 504.
 */
function timeoutError(timeoutMs) {
  return new GeminiError(
    `Gemini did not respond within ${Math.round(timeoutMs / 1000)}s. Try again or pick a faster model.`,
    504
  );
}

function withTimeout(promise, timeoutMs, onTimeout) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(onTimeout()), timeoutMs);
  });

  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

/**
 * Classifies an empty 200 response by `finishReason` into a user message and retryability flag.
 *
 * @param {object|null} data - Parsed Gemini API response.
 * @returns {{ message: string, retryable: boolean }} - Error description and retry decision.
 */
function classifyEmptyResponse(data) {
  const reason = sanitizeInline(data?.candidates?.[0]?.finishReason, ERROR_MESSAGE_MAX_LENGTH);

  if (reason === "MAX_TOKENS") {
    return {
      message: "Gemini hit the output token limit before finishing. Try again or pick a model with a larger budget.",
      retryable: false
    };
  }
  if (reason === "SAFETY" || reason === "RECITATION") {
    return {
      message: `Gemini blocked this response (${reason}). Try a different topic.`,
      retryable: false
    };
  }
  return {
    message: "Gemini returned an empty response. Try again, or use a different topic or model.",
    retryable: true
  };
}

/**
 * Posts a prompt to Gemini once, for a single model.
 *
 * @param {object} params - Request parameters.
 * @param {string} params.apiKey - Google Generative Language API key.
 * @param {string} params.model - Model id, e.g. `gemini-3.1-flash-lite`.
 * @param {string} params.prompt - Prompt text.
 * @param {object} [params.responseSchema] - Optional JSON schema enabling structured output.
 * @param {number} [params.maxOutputTokens=GEMINI_MAX_OUTPUT_TOKENS] - Output token ceiling.
 * @param {number} [params.temperature=GEMINI_TEMPERATURE] - Sampling temperature.
 * @param {number} [params.timeoutMs=GEMINI_TIMEOUT_MS] - Abort timeout in milliseconds.
 * @returns {Promise<string>} - Generated text.
 * @throws {GeminiError} - On invalid parameters, network failure, timeout, or API rejection.
 */
export async function generateContent({
  apiKey,
  model,
  prompt,
  responseSchema,
  maxOutputTokens = GEMINI_MAX_OUTPUT_TOKENS,
  temperature = GEMINI_TEMPERATURE,
  timeoutMs = GEMINI_TIMEOUT_MS
}) {
  if (!apiKey) {
    throw new GeminiError('No Gemini API key configured. Add a "Gemini API Key" setting to the plugin note.', 401);
  }
  if (typeof model !== "string" || !model.trim()) {
    throw new GeminiError("No Gemini model specified.", 400);
  }
  if (typeof prompt !== "string" || !prompt.trim()) {
    throw new GeminiError("No prompt provided for Gemini generation.", 400);
  }

  const url = `${GEMINI_BASE_URL}/models/${encodeURIComponent(model)}:generateContent`;
  assertHttpsUrl(url);
  const generationConfig = { temperature, maxOutputTokens };
  const safeTimeoutMs = Number.isFinite(timeoutMs) && timeoutMs > 0 ? timeoutMs : GEMINI_TIMEOUT_MS;
  const startedAt = Date.now();

  if (responseSchema) {
    generationConfig.responseMimeType = "application/json";
    generationConfig.responseSchema = responseSchema;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    let response;
    try {
      response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey
        },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          safetySettings: GEMINI_SAFETY_SETTINGS,
          generationConfig
        }),
        signal: controller.signal
      });
    } catch (err) {
      if (err?.name === "AbortError") throw timeoutError(timeoutMs);
      const detail = sanitizeInline(err?.message, ERROR_MESSAGE_MAX_LENGTH);
      throw new GeminiError(detail ? `Could not reach Gemini: ${detail}` : "Could not reach Gemini.", 0);
    }

    try {
      assertSecureResponseUrl(response);
    } catch (err) {
      throw new GeminiError(err.message, 0, false);
    }

    let data = null;
    try {
      const remaining = Math.max(1, safeTimeoutMs - (Date.now() - startedAt));
      data = await withTimeout(response.json(), remaining, () => timeoutError(safeTimeoutMs));
    } catch (err) {
      if (err?.name === "AbortError") throw timeoutError(safeTimeoutMs);
      if (err instanceof GeminiError) throw err;
      data = null;
    }

    if (!response.ok) {
      const error = new GeminiError(describeError(response.status, data), response.status);
      if (response.status === 429) {
        const retryAfterMs = parseRetryAfter(response.headers?.get?.("retry-after"));
        if (retryAfterMs !== undefined) error.retryAfterMs = retryAfterMs;
      }
      throw error;
    }

    if (data?.promptFeedback?.blockReason) {
      throw new GeminiError(describeError(response.status, data), response.status);
    }

    const text = extractText(data);
    if (!text) {
      const { message, retryable } = classifyEmptyResponse(data);
      throw new GeminiError(message, response.status, retryable);
    }

    return text;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Generates content, retrying transient failures and falling back through a model chain.
 *
 * @param {object} params - Request parameters, plus chain overrides.
 * @param {string[]} [params.models=GEMINI_FLASH_LITE_CHAIN] - Ordered model ids to try.
 * @param {number} [params.attempts=GEMINI_RETRY_ATTEMPTS] - Attempts per model.
 * @param {number} [params.retryDelayMs=GEMINI_RETRY_DELAY_MS] - Base delay between attempts.
 * @returns {Promise<{ text: string, modelUsed: string }>} - Generated text and the model that produced it.
 * @throws {GeminiError} - Last error, annotated with the models attempted.
 */
export async function generateContentWithRetry({
  models = GEMINI_FLASH_LITE_CHAIN,
  attempts = GEMINI_RETRY_ATTEMPTS,
  retryDelayMs = GEMINI_RETRY_DELAY_MS,
  totalTimeoutMs = GEMINI_TOTAL_TIMEOUT_MS,
  timeoutMs = GEMINI_TIMEOUT_MS,
  ...params
}) {
  if (!Array.isArray(models) || !models.length) {
    throw new GeminiError("No Gemini models configured.", 0);
  }

  const deadline = Date.now() + totalTimeoutMs;
  let lastError = null;

  for (const model of models) {
    for (let attempt = 1; attempt <= attempts; attempt += 1) {
      const remaining = deadline - Date.now();
      if (remaining <= 0) {
        lastError = lastError ?? timeoutError(totalTimeoutMs);
        break;
      }

      try {
        const text = await generateContent({
          ...params,
          model,
          timeoutMs: Math.min(timeoutMs, remaining)
        });
        return { text, modelUsed: model };
      } catch (err) {
        lastError = err;

        if (warrantsModelFallback(err) || err.status === 504) break;
        if (!isRetryable(err)) throw err;

        if (attempt < attempts) {
          const retryAfterMs = Number.isFinite(err?.retryAfterMs) ? err.retryAfterMs : 0;
          const wait = Math.min(
            Math.max(retryDelayMs * attempt, retryAfterMs),
            GEMINI_MAX_RETRY_DELAY_MS,
            Math.max(0, deadline - Date.now())
          );
          await delay(wait);
        }
      }
    }
  }

  const tried = models.join(", ");
  throw new GeminiError(
    `${lastError?.message || "Gemini request failed."} (Tried: ${tried}.)`,
    lastError?.status ?? 503
  );
}

/**
 * Parses a JSON object response, stripping optional markdown fences and flagging truncated replies.
 *
 * @param {string} raw - Raw text returned by Gemini.
 * @returns {object} - Parsed JSON object.
 * @throws {Error} - When the response is non-text, truncated, invalid JSON, or not a plain object.
 */
function parseJsonObject(raw) {
  if (typeof raw !== "string") {
    throw new Error("Gemini returned a non-text response. Try again.");
  }
  const text = raw.trim().replace(/^```[a-zA-Z]*\s*/, "").replace(/\s*```$/, "");

  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    if (text.startsWith("{") && !text.endsWith("}")) {
      throw new Error(
        "Gemini's reply was cut off before the JSON finished (it likely hit the output token limit). Try requesting fewer affirmations."
      );
    }
    throw new Error("Gemini returned a response that was not valid JSON. Try again.");
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error("Gemini returned an unexpected response shape. Try again.");
  }

  return parsed;
}

const FIELD_MAX_LENGTHS = {
  heading: TOPIC_MAX_LENGTH,
  affirmations: AFFIRMATION_ITEM_MAX_LENGTH
};

/**
 * Normalizes a structured field according to its declared type (`string` or `string[]`).
 *
 * @param {any} value - Raw field value from the model.
 * @param {string} type - Expected type (`"string"` or `"string[]"`).
 * @param {number} maxLength - Maximum characters kept per value.
 * @returns {string|string[]} - Sanitized value or array of sanitized strings.
 */
function normalizeField(value, type, maxLength) {
  if (type === "string[]") {
    const items = Array.isArray(value) ? value : [value];
    return items
      .map((item) => sanitizeInline(item, maxLength))
      .filter(Boolean);
  }

  return sanitizeInline(value, maxLength);
}

/**
 * Generates structured affirmation note fields with retry and fallback.
 *
 * @param {object} params - Request parameters, forwarded to the retry wrapper.
 * @param {object} params.responseSchema - JSON schema describing the note fields.
 * @param {Object<string, string>} params.fields - Field names mapped to their types.
 * @returns {Promise<{ fields: object, modelUsed: string }>} - Normalized fields and the model that produced them.
 */
export async function generateStructuredFields({ responseSchema, fields, ...params }) {
  const { text: raw, modelUsed } = await generateContentWithRetry({ ...params, responseSchema });
  const parsed = parseJsonObject(raw);

  const result = {};
  for (const [field, type] of Object.entries(fields)) {
    result[field] = normalizeField(
      parsed[field],
      type,
      FIELD_MAX_LENGTHS[field] ?? AFFIRMATION_PROSE_MAX_LENGTH
    );
  }

  if (!Array.isArray(result.affirmations) || !result.affirmations.length) {
    throw new Error("Gemini returned no affirmations. Try a different topic.");
  }

  return { fields: result, modelUsed };
}
