import {
  assertSecureResponseUrl,
  buildAffirmationsNoteMarkdown,
  buildNoteTitle,
  formatStamp,
  renderAffirmationsNote,
  sanitizeInline,
  trimText
} from "../lib/utils/index.js";

describe("utils/security — sanitizeInline, trimText, assertSecureResponseUrl", () => {
  test("Happy Path: collapses whitespace/newlines and preserves ZWJ emoji", () => {
    expect(sanitizeInline("  Hello\n\tworld  ")).toBe("Hello world");
    expect(sanitizeInline("Family 👨‍👩‍👧‍👦 peace")).toBe("Family 👨‍👩‍👧‍👦 peace");
  });

  test("Edge Cases: strips invisible/bidi chars, truncates safely on astral code points, handles non-strings", () => {
    expect(sanitizeInline("a\u200Bb\u202Ec", 50)).toBe("ab c");
    expect(sanitizeInline("😀😀😀😀", 3)).toBe("😀😀…");
    expect(sanitizeInline("abc", 0)).toBe("");
    expect(sanitizeInline(null)).toBe("");
    expect(trimText("  hi  ")).toBe("hi");
    expect(trimText(42)).toBe("");
  });

  test("Error Handling: assertSecureResponseUrl accepts https/missing URL and rejects http/malformed", () => {
    expect(() => assertSecureResponseUrl({ url: "https://example.com" })).not.toThrow();
    expect(() => assertSecureResponseUrl({})).not.toThrow();
    expect(() => assertSecureResponseUrl({ url: "http://example.com" })).toThrow("insecure (non-HTTPS)");
    expect(() => assertSecureResponseUrl({ url: "not-a-url" })).toThrow("malformed URL");
  });
});

describe("utils/datetime — formatStamp & buildNoteTitle", () => {
  test("Happy Path: formats deterministic YYMMDD_HHMMSS stamp and note title", () => {
    const fixed = new Date(2026, 11, 8, 9, 5, 3); // Dec 8, 2026 09:05:03
    expect(formatStamp(fixed)).toBe("261208_090503");
    expect(buildNoteTitle("Gratitude", "Random Topic", fixed)).toBe("Gratitude — 261208_090503");
  });

  test("Edge Cases / Regression: handles invalid Date and blank fallback safely", () => {
    expect(formatStamp(new Date("invalid"))).toMatch(/^\d{6}_\d{6}$/);
    expect(formatStamp("not-a-date")).toMatch(/^\d{6}_\d{6}$/);
    const fixed = new Date(2026, 11, 8, 9, 5, 3);
    expect(buildNoteTitle("   ", "   ", fixed)).toBe("Random Topic — 261208_090503");
  });
});

describe("utils/markdown — renderAffirmationsNote & buildAffirmationsNoteMarkdown", () => {
  test("Happy Path: renders structured affirmations and metadata footer", () => {
    const body = renderAffirmationsNote({
      heading: "Inner Calm",
      context: "Pause and breathe.",
      affirmations: ["I am calm.", "I am focused."],
      guidance: "Repeat three times.",
      topic: "Calmness"
    });

    expect(body).toContain("### Inner Calm");
    expect(body).toContain("**Context:** Pause and breathe.");
    expect(body).toContain("1. I am calm.\n2. I am focused.");
    expect(body).toContain("**Guidance:** Repeat three times.");

    const full = buildAffirmationsNoteMarkdown(body, {
      topic: "Calmness",
      count: 2,
      model: "gemini-3.1-flash-lite",
      stamp: "261208_090503"
    });
    expect(full).toContain("> Topic: Calmness.");
    expect(full).toContain("> When: Affirmations_Pro_261208_090503.");
    expect(full).toContain("> Number of Affirmations: 2.");
    expect(full).toContain("> Model: gemini-3.1-flash-lite.");
  });

  test("Security: escapes markdown metacharacters in model/user fields", () => {
    const body = renderAffirmationsNote({
      heading: "# Not A Heading",
      context: "**bold** and _italic_",
      affirmations: ["I [am] `strong`.", "2. nested item", "- bullet"],
      guidance: "See [link](http://example.com).",
      topic: "T"
    });

    expect(body).toContain("### \\# Not A Heading");
    expect(body).toContain("**Context:** \\*\\*bold\\*\\* and \\_italic\\_");
    expect(body).toContain("1. I \\[am\\] \\`strong\\`.");
    expect(body).toContain("2. 2\\. nested item");
    expect(body).toContain("3. \\- bullet");
    expect(body).toContain("**Guidance:** See \\[link\\](http://example.com).");
  });

  test("Edge Cases / Regression: handles missing arguments without undefined or crashes", () => {
    const body = renderAffirmationsNote();
    expect(body).toContain("### Random Topic");
    expect(body).toContain("1. No affirmations returned.");

    const full = buildAffirmationsNoteMarkdown(body);
    expect(full).not.toContain("undefined");
    expect(full).toContain("> Number of Affirmations: 10.");
    expect(full).toMatch(/> When: Affirmations_Pro_\d{6}_\d{6}\./);
  });
});
