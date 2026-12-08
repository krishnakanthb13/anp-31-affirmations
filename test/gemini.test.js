import { jest } from "@jest/globals";
import {
  GeminiError,
  describeError,
  extractText,
  generateContent,
  generateContentWithRetry,
  generateStructuredFields,
  isRetryable,
  warrantsModelFallback
} from "../lib/api/gemini.js";
import { AFFIRMATIONS_FIELDS, ERROR_MESSAGE_MAX_LENGTH, buildAffirmationsSchema } from "../lib/constants.js";

const AFFIRMATIONS_SCHEMA = buildAffirmationsSchema(2);

function mockFetchOk(payload, url = "https://generativelanguage.googleapis.com/v1beta/models/m:generateContent") {
  return jest.fn().mockResolvedValue({
    ok: true,
    status: 200,
    url,
    json: async () => payload
  });
}

describe("gemini API — GeminiError, isRetryable, extractText, describeError", () => {
  test("Happy Path: classifies retryable vs non-retryable statuses", () => {
    for (const status of [0, 429, 500, 502, 503, 504]) {
      expect(isRetryable(new GeminiError("err", status))).toBe(true);
    }
    for (const status of [400, 401, 403, 404]) {
      expect(isRetryable(new GeminiError("err", status))).toBe(false);
    }
    expect(isRetryable(new Error("plain"))).toBe(false);
  });

  test("Edge Cases: explicit retryable flag overrides status-based classification", () => {
    expect(isRetryable(new GeminiError("empty", 200, true))).toBe(true);
    expect(isRetryable(new GeminiError("transport", 0, false))).toBe(false);
  });

  test("Happy Path: warrantsModelFallback flags unknown/unsupported models only", () => {
    expect(warrantsModelFallback(new GeminiError("not found", 404))).toBe(true);
    expect(warrantsModelFallback(new GeminiError("Model x is not supported", 400))).toBe(true);
    expect(warrantsModelFallback(new GeminiError("bad request", 400))).toBe(false);
    expect(warrantsModelFallback(new GeminiError("rate limited", 429))).toBe(false);
    expect(warrantsModelFallback(new Error("plain"))).toBe(false);
  });

  test("Happy Path & Edge Cases: extractText joins text parts and skips thought parts", () => {
    expect(extractText({ candidates: [{ content: { parts: [{ text: "  hi  " }] } }] })).toBe("hi");
    expect(
      extractText({
        candidates: [{ content: { parts: [{ text: '{"a":' }, { text: "1}" }] } }]
      })
    ).toBe('{"a":1}');
    expect(
      extractText({
        candidates: [{ content: { parts: [{ text: "thinking...", thought: true }, { text: "answer" }] } }]
      })
    ).toBe("answer");
    expect(extractText({})).toBe("");
    expect(extractText(null)).toBe("");
  });

  test("Error Handling: describeError maps statuses and sanitizes upstream message", () => {
    expect(describeError(401, null)).toContain("rejected the API key");
    expect(describeError(403, null)).toContain("rejected the API key");
    expect(describeError(429, null)).toContain("rate limit");
    expect(describeError(200, { promptFeedback: { blockReason: "SAFETY\nBLOCK" } })).toContain("SAFETY BLOCK");

    const longMsg = `Bad\n${"a".repeat(500)}`;
    const described = describeError(500, { error: { message: longMsg } });
    expect(described).not.toContain("\n");
    expect(described.length).toBeLessThanOrEqual(ERROR_MESSAGE_MAX_LENGTH + 30);
    expect(describeError(502, null)).toContain("status 502");
  });
});

describe("gemini API — generateContent", () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
  });

  test("Happy Path: sends x-goog-api-key header, encoded model, and structured schema", async () => {
    global.fetch = mockFetchOk({ candidates: [{ content: { parts: [{ text: '{"ok":true}' }] } }] });

    const text = await generateContent({
      apiKey: "key-123",
      model: "gemini-3.1-flash-lite",
      prompt: "Write affirmations",
      responseSchema: AFFIRMATIONS_SCHEMA
    });

    expect(text).toBe('{"ok":true}');
    const [url, init] = global.fetch.mock.calls[0];
    expect(url).toContain("/models/gemini-3.1-flash-lite:generateContent");
    expect(url).not.toContain("key-123");
    expect(init.headers["x-goog-api-key"]).toBe("key-123");
    const parsedBody = JSON.parse(init.body);
    expect(parsedBody.generationConfig.responseMimeType).toBe("application/json");
    expect(parsedBody.generationConfig.responseSchema).toEqual(AFFIRMATIONS_SCHEMA);
  });

  test("Error Handling: validates apiKey, model, and prompt before fetching", async () => {
    global.fetch = jest.fn();
    await expect(generateContent({ apiKey: "", model: "m", prompt: "p" })).rejects.toMatchObject({ status: 401 });
    await expect(generateContent({ apiKey: "k", model: "", prompt: "p" })).rejects.toMatchObject({ status: 400 });
    await expect(generateContent({ apiKey: "k", model: "m", prompt: "  " })).rejects.toMatchObject({ status: 400 });
    expect(global.fetch).not.toHaveBeenCalled();
  });

  test("Error Handling: rejects insecure http redirect, AbortError timeout, and empty finishReason", async () => {
    global.fetch = mockFetchOk(
      { candidates: [{ content: { parts: [{ text: "ok" }] } }] },
      "http://insecure.example.com/model"
    );
    await expect(
      generateContent({ apiKey: "k", model: "m", prompt: "p" })
    ).rejects.toThrow("insecure (non-HTTPS)");

    const abortErr = Object.assign(new Error("aborted"), { name: "AbortError" });
    global.fetch = jest.fn().mockRejectedValue(abortErr);
    await expect(generateContent({ apiKey: "k", model: "m", prompt: "p", timeoutMs: 1000 })).rejects.toMatchObject({
      status: 504
    });

    global.fetch = mockFetchOk({ candidates: [{ finishReason: "MAX_TOKENS", content: { parts: [] } }] });
    await expect(generateContent({ apiKey: "k", model: "m", prompt: "p" })).rejects.toThrow("output token limit");
  });
});

describe("gemini API — generateContentWithRetry & generateStructuredFields", () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
  });

  test("Happy Path: falls back to second model when first returns 503", async () => {
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 503, json: async () => ({}) })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ candidates: [{ content: { parts: [{ text: "ok" }] } }] })
      });

    const out = await generateContentWithRetry({
      apiKey: "k",
      prompt: "p",
      models: ["gemini-4-hydrogen", "gemini-3.1-flash-lite"],
      attempts: 1,
      retryDelayMs: 0
    });
    expect(out).toEqual({ text: "ok", modelUsed: "gemini-3.1-flash-lite" });
    expect(global.fetch).toHaveBeenCalledTimes(2);
  });

  test("Happy Path: advances to the next model when one is unknown or unsupported", async () => {
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 404, json: async () => ({ error: { message: "not found" } }) })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ candidates: [{ content: { parts: [{ text: "ok" }] } }] })
      });

    const out = await generateContentWithRetry({
      apiKey: "k",
      prompt: "p",
      models: ["gemini-retired", "gemini-3.1-flash-lite"],
      attempts: 2,
      retryDelayMs: 0
    });
    expect(out).toEqual({ text: "ok", modelUsed: "gemini-3.1-flash-lite" });
    expect(global.fetch).toHaveBeenCalledTimes(2);
  });

  test("Edge Cases: retries an empty response and succeeds on the next attempt", async () => {
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ candidates: [{ finishReason: "STOP", content: { parts: [] } }] })
      })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({ candidates: [{ content: { parts: [{ text: "recovered" }] } }] })
      });

    const out = await generateContentWithRetry({
      apiKey: "k",
      prompt: "p",
      models: ["m1"],
      attempts: 2,
      retryDelayMs: 0
    });
    expect(out).toEqual({ text: "recovered", modelUsed: "m1" });
  });

  test("Error Handling: stops immediately on non-retryable 401 and rejects invalid models list", async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 401, json: async () => ({}) });
    await expect(
      generateContentWithRetry({ apiKey: "k", prompt: "p", models: ["m1", "m2"], attempts: 2, retryDelayMs: 0 })
    ).rejects.toMatchObject({ status: 401 });
    expect(global.fetch).toHaveBeenCalledTimes(1);

    await expect(generateContentWithRetry({ apiKey: "k", prompt: "p", models: [] })).rejects.toThrow(
      "No Gemini models configured"
    );
    await expect(generateContentWithRetry({ apiKey: "k", prompt: "p", models: null })).rejects.toThrow(
      "No Gemini models configured"
    );
  });

  test("Happy Path & Edge Cases: generateStructuredFields strips code fences and normalizes fields", async () => {
    const payload = {
      heading: "Confidence\nBoost",
      context: "Own your strengths.",
      affirmations: ["I am capable.", 42, "I trust myself."],
      guidance: "Read each morning."
    };
    global.fetch = mockFetchOk({
      candidates: [{ content: { parts: [{ text: "```json\n" + JSON.stringify(payload) + "\n```" }] } }]
    });

    const result = await generateStructuredFields({
      apiKey: "k",
      prompt: "p",
      models: ["gemini-3.1-flash-lite"],
      responseSchema: AFFIRMATIONS_SCHEMA,
      fields: AFFIRMATIONS_FIELDS
    });

    expect(result).toEqual({
      fields: {
        heading: "Confidence Boost",
        context: "Own your strengths.",
        affirmations: ["I am capable.", "I trust myself."],
        guidance: "Read each morning."
      },
      modelUsed: "gemini-3.1-flash-lite"
    });
  });

  test("Error Handling: rejects malformed JSON or empty affirmations array", async () => {
    global.fetch = mockFetchOk({ candidates: [{ content: { parts: [{ text: "not json" }] } }] });
    await expect(
      generateStructuredFields({
        apiKey: "k",
        prompt: "p",
        models: ["gemini-3.1-flash-lite"],
        responseSchema: AFFIRMATIONS_SCHEMA,
        fields: AFFIRMATIONS_FIELDS
      })
    ).rejects.toThrow("not valid JSON");

    global.fetch = mockFetchOk({ candidates: [{ content: { parts: [{ text: '{"heading": "Daily' }] } }] });
    await expect(
      generateStructuredFields({
        apiKey: "k",
        prompt: "p",
        models: ["gemini-3.1-flash-lite"],
        responseSchema: AFFIRMATIONS_SCHEMA,
        fields: AFFIRMATIONS_FIELDS
      })
    ).rejects.toThrow("cut off before the JSON finished");

    global.fetch = mockFetchOk({
      candidates: [
        { content: { parts: [{ text: JSON.stringify({ heading: "H", context: "C", affirmations: [], guidance: "G" }) }] } }
      ]
    });
    await expect(
      generateStructuredFields({
        apiKey: "k",
        prompt: "p",
        models: ["gemini-3.1-flash-lite"],
        responseSchema: AFFIRMATIONS_SCHEMA,
        fields: AFFIRMATIONS_FIELDS
      })
    ).rejects.toThrow("no affirmations");
  });
});
