import { jest } from "@jest/globals";
import plugin from "../affirmations.js";
import { AI_DISCLAIMER, DEFAULT_GEMINI_MODEL, STATUS_MESSAGES } from "../lib/constants.js";

function createMockApp(overrides = {}) {
  return {
    settings: { "Gemini API Key": "test-api-key" },
    alert: jest.fn().mockResolvedValue(null),
    prompt: jest.fn(),
    createNote: jest.fn().mockResolvedValue("note-uuid-1"),
    insertNoteContent: jest.fn().mockResolvedValue(undefined),
    navigate: jest.fn().mockResolvedValue(true),
    ...overrides
  };
}

function mockGeminiAffirmations(payload) {
  return jest.fn().mockResolvedValue({
    ok: true,
    status: 200,
    url: "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent",
    json: async () => ({
      candidates: [{ content: { parts: [{ text: JSON.stringify(payload) }] } }]
    })
  });
}

const SAMPLE_RESPONSE = {
  heading: "Daily Confidence",
  context: "Confidence grows through consistent small wins.",
  affirmations: ["I trust my abilities.", "I speak with clarity and calm."],
  guidance: "Repeat each affirmation aloud every morning."
};

describe("affirmations.js plugin entry point", () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
  });

  test("Happy Path: registers appOption['AI Affirmations Note']", () => {
    expect(Object.keys(plugin.appOption)).toEqual(["AI Affirmations Note"]);
    expect(typeof plugin.appOption["AI Affirmations Note"]).toBe("function");
  });

  test("Happy Path: prompts, generates affirmations, creates note, opens it, and alerts completion", async () => {
    global.fetch = mockGeminiAffirmations(SAMPLE_RESPONSE);
    const app = createMockApp({
      prompt: jest.fn().mockResolvedValue([DEFAULT_GEMINI_MODEL, "Confidence", "", "2"])
    });

    await plugin.appOption["AI Affirmations Note"](app);

    expect(app.prompt).toHaveBeenCalledTimes(1);
    expect(app.prompt.mock.calls[0][0]).toBe(AI_DISCLAIMER);
    const inputs = app.prompt.mock.calls[0][1].inputs;
    expect(inputs.map((i) => i.label)).toEqual([
      "Gemini Model variants",
      "Affirmations Topic",
      "Custom Requirement (optional - overrides the dropdown)",
      "Number of Affirmations"
    ]);

    expect(app.alert).toHaveBeenNthCalledWith(1, STATUS_MESSAGES.started, { preface: "Affirmations" });
    expect(app.createNote).toHaveBeenCalledWith(expect.stringContaining("Confidence — "), ["-reports/-affirmations"]);
    expect(app.insertNoteContent).toHaveBeenCalledWith(
      { uuid: "note-uuid-1" },
      expect.stringContaining("### Daily Confidence"),
      { atEnd: true }
    );
    expect(app.navigate).toHaveBeenCalledWith("https://www.amplenote.com/notes/note-uuid-1");
    expect(app.alert).toHaveBeenNthCalledWith(2, STATUS_MESSAGES.completed, { preface: "Affirmations" });
  });

  test("Happy Path: custom requirement overrides dropdown topic", async () => {
    global.fetch = mockGeminiAffirmations(SAMPLE_RESPONSE);
    const app = createMockApp({
      prompt: jest.fn().mockResolvedValue(["gemini-4-hydrogen", "Random Topic", "Public Speaking Calm", "5"])
    });

    await plugin.appOption["AI Affirmations Note"](app);

    expect(app.createNote).toHaveBeenCalledWith(
      expect.stringContaining("Public Speaking Calm — "),
      ["-reports/-affirmations"]
    );
    const insertedMarkdown = app.insertNoteContent.mock.calls[0][1];
    expect(insertedMarkdown).toContain("> Topic: Public Speaking Calm.");
    expect(insertedMarkdown).toContain("> Number of Affirmations: 2.");
    expect(insertedMarkdown).toContain("> Model: gemini-4-hydrogen.");
  });

  test("Happy Path: caps output at the requested count and stamps the delivered count", async () => {
    global.fetch = mockGeminiAffirmations({ ...SAMPLE_RESPONSE, affirmations: ["One.", "Two.", "Three."] });
    const app = createMockApp({
      prompt: jest.fn().mockResolvedValue([DEFAULT_GEMINI_MODEL, "Confidence", "", "2"])
    });

    await plugin.appOption["AI Affirmations Note"](app);

    const insertedMarkdown = app.insertNoteContent.mock.calls[0][1];
    expect(insertedMarkdown).toContain("1. One.\n2. Two.");
    expect(insertedMarkdown).not.toContain("Three.");
    expect(insertedMarkdown).toContain("> Number of Affirmations: 2.");
  });

  test("Happy Path: stamps the model that actually generated the note when falling back", async () => {
    global.fetch = jest
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 503, json: async () => ({}) })
      .mockResolvedValueOnce({ ok: false, status: 503, json: async () => ({}) })
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        url: "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent",
        json: async () => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(SAMPLE_RESPONSE) }] } }] })
      });
    const app = createMockApp({
      prompt: jest.fn().mockResolvedValue(["gemini-4-hydrogen", "Confidence", "", "2"])
    });

    await plugin.appOption["AI Affirmations Note"](app);

    const insertedMarkdown = app.insertNoteContent.mock.calls[0][1];
    expect(insertedMarkdown).toContain("> Model: gemini-3.1-flash-lite (fallback from gemini-4-hydrogen).");
    expect(global.fetch).toHaveBeenCalledTimes(3);
  });

  test("Edge Cases: surfaces normalization notices alongside the started alert", async () => {
    global.fetch = mockGeminiAffirmations(SAMPLE_RESPONSE);
    const app = createMockApp({
      prompt: jest.fn().mockResolvedValue([DEFAULT_GEMINI_MODEL, "Confidence", "x".repeat(150), "abc"])
    });

    await plugin.appOption["AI Affirmations Note"](app);

    const startedMessage = app.alert.mock.calls[0][0];
    expect(startedMessage).toContain(STATUS_MESSAGES.started);
    expect(startedMessage).toContain("shortened to 120 characters");
    expect(startedMessage).toContain("whole number - using 10");
    expect(app.createNote).toHaveBeenCalled();
  });

  test("Edge Cases: cancels cleanly when prompt returns null or non-array", async () => {
    const appCancel = createMockApp({ prompt: jest.fn().mockResolvedValue(null) });
    await plugin.appOption["AI Affirmations Note"](appCancel);
    expect(appCancel.alert).toHaveBeenCalledWith(STATUS_MESSAGES.cancelled, { preface: "Affirmations" });
    expect(appCancel.createNote).not.toHaveBeenCalled();

    const appNonArray = createMockApp({ prompt: jest.fn().mockResolvedValue("invalid-shape") });
    await plugin.appOption["AI Affirmations Note"](appNonArray);
    expect(appNonArray.alert).toHaveBeenCalledWith(STATUS_MESSAGES.cancelled, { preface: "Affirmations" });
  });

  test("Error Handling: exits before prompting when Gemini API Key is missing", async () => {
    const app = createMockApp({ settings: {} });
    await plugin.appOption["AI Affirmations Note"](app);

    expect(app.alert).toHaveBeenCalledTimes(1);
    expect(app.alert.mock.calls[0][0]).toContain("Gemini API Key");
    expect(app.prompt).not.toHaveBeenCalled();
  });

  test("Error Handling / Regression: alerts when createNote returns empty UUID and skips insert/open", async () => {
    global.fetch = mockGeminiAffirmations(SAMPLE_RESPONSE);
    const app = createMockApp({
      prompt: jest.fn().mockResolvedValue([DEFAULT_GEMINI_MODEL, "Gratitude", "", "3"]),
      createNote: jest.fn().mockResolvedValue("")
    });

    await plugin.appOption["AI Affirmations Note"](app);

    expect(app.insertNoteContent).not.toHaveBeenCalled();
    expect(app.navigate).not.toHaveBeenCalled();
    expect(app.alert).toHaveBeenLastCalledWith(
      expect.stringContaining("Note creation returned no UUID."),
      { preface: "Affirmations" }
    );
  });

  test("Error Handling: alerts cleanly when Gemini fails, insert fails, or openNote fails", async () => {
    global.fetch = jest.fn().mockResolvedValue({ ok: false, status: 401, json: async () => ({}) });
    const appGeminiFail = createMockApp({
      prompt: jest.fn().mockResolvedValue([DEFAULT_GEMINI_MODEL, "Gratitude", "", "3"])
    });
    await plugin.appOption["AI Affirmations Note"](appGeminiFail);
    expect(appGeminiFail.alert).toHaveBeenLastCalledWith(
      expect.stringContaining("Affirmations generation failed."),
      { preface: "Affirmations" }
    );
    expect(appGeminiFail.createNote).not.toHaveBeenCalled();

    global.fetch = mockGeminiAffirmations(SAMPLE_RESPONSE);
    const appInsertFail = createMockApp({
      prompt: jest.fn().mockResolvedValue([DEFAULT_GEMINI_MODEL, "Gratitude", "", "3"]),
      insertNoteContent: jest.fn().mockRejectedValue(new Error("Disk full"))
    });
    await plugin.appOption["AI Affirmations Note"](appInsertFail);
    expect(appInsertFail.alert).toHaveBeenLastCalledWith(
      expect.stringContaining("Could not write the affirmations into the new note (note-uuid-1)."),
      { preface: "Affirmations" }
    );

    const appOpenFail = createMockApp({
      prompt: jest.fn().mockResolvedValue([DEFAULT_GEMINI_MODEL, "Gratitude", "", "3"]),
      navigate: jest.fn().mockRejectedValue(new Error("Nav blocked"))
    });
    await plugin.appOption["AI Affirmations Note"](appOpenFail);
    expect(appOpenFail.alert).toHaveBeenLastCalledWith(
      expect.stringContaining("Affirmations saved, but the note could not be opened."),
      { preface: "Affirmations" }
    );
  });
});
