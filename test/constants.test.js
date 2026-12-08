import { jest } from "@jest/globals";
import {
  AFFIRMATIONS_FIELDS,
  AFFIRMATIONS_SCHEMA,
  AFFIRMATION_TOPICS,
  CUSTOM_TOPIC,
  DEFAULT_AFFIRMATION_COUNT,
  DEFAULT_GEMINI_MODEL,
  DEFAULT_TOPIC,
  MAX_AFFIRMATION_COUNT,
  TOPIC_MAX_LENGTH,
  TOPIC_POOL,
  buildAffirmationsPrompt,
  buildModelOptions,
  buildTopicInputs,
  pickRandomTopic,
  resolveAffirmationCount,
  resolveTopic
} from "../lib/constants.js";

describe("constants — buildModelOptions", () => {
  test("Happy Path: includes active models with default first and excludes legacy models", () => {
    const options = buildModelOptions();
    const values = options.map((opt) => opt.value);

    expect(values).toContain(DEFAULT_GEMINI_MODEL);
    expect(values).toContain("gemini-4-hydrogen");
    expect(values).not.toContain("gemini-3.6-flash");
    expect(values).not.toContain("gemini-2.5-flash-lite");
    for (const opt of options) {
      expect(typeof opt.label).toBe("string");
      expect(typeof opt.value).toBe("string");
    }
  });
});

describe("constants — buildTopicInputs", () => {
  test("Happy Path: returns topic dropdown with Custom option and optional custom text input", () => {
    const inputs = buildTopicInputs();
    expect(inputs).toHaveLength(2);

    const [dropdown, customField] = inputs;
    expect(dropdown.type).toBe("select");
    expect(dropdown.value).toBe(DEFAULT_TOPIC);
    expect(dropdown.options).toHaveLength(AFFIRMATION_TOPICS.length + 1);
    expect(dropdown.options.at(-1)).toEqual({ label: "Custom…", value: CUSTOM_TOPIC });

    expect(customField.type).toBe("text");
    expect(customField.label).toContain("Custom Requirement");
  });
});

describe("constants — pickRandomTopic", () => {
  test("Happy Path: picks deterministic topic from TOPIC_POOL", () => {
    expect(pickRandomTopic(() => 0)).toBe(TOPIC_POOL[0]);
    expect(pickRandomTopic(() => 0.9999)).toBe(TOPIC_POOL[TOPIC_POOL.length - 1]);
  });

  test("Edge Cases: clamps out-of-bounds random values", () => {
    expect(pickRandomTopic(() => -0.5)).toBe(TOPIC_POOL[0]);
    expect(pickRandomTopic(() => 2)).toBe(TOPIC_POOL[TOPIC_POOL.length - 1]);
  });
});

describe("constants — resolveTopic", () => {
  test("Happy Path: custom input overrides selected dropdown topic", () => {
    expect(resolveTopic("Gratitude", "Morning focus before a talk")).toBe(
      "Morning focus before a talk"
    );
  });

  test("Happy Path: returns selected concrete topic when custom input is empty", () => {
    expect(resolveTopic("Confidence", "")).toBe("Confidence");
  });

  test("Edge Cases: falls back to concrete random topic for Random Topic, Custom, or blank", () => {
    const fixedRandom = () => 0;
    expect(resolveTopic(DEFAULT_TOPIC, "", fixedRandom)).toBe(TOPIC_POOL[0]);
    expect(resolveTopic(CUSTOM_TOPIC, "   ", fixedRandom)).toBe(TOPIC_POOL[0]);
    expect(resolveTopic("", null, fixedRandom)).toBe(TOPIC_POOL[0]);
  });

  test("Error Handling / Security: collapses newlines and caps custom topic length", () => {
    const longTopic = `Line 1\n## Heading ${"x".repeat(200)}`;
    const resolved = resolveTopic("Love", longTopic);
    expect(resolved).not.toContain("\n");
    expect(resolved.length).toBeLessThanOrEqual(TOPIC_MAX_LENGTH);
  });
});

describe("constants — resolveAffirmationCount", () => {
  test("Happy Path: parses positive integer strings and numbers", () => {
    expect(resolveAffirmationCount("7")).toBe(7);
    expect(resolveAffirmationCount(15)).toBe(15);
  });

  test("Edge Cases: clamps values above MAX_AFFIRMATION_COUNT and defaults non-positive/invalid values", () => {
    expect(resolveAffirmationCount("999")).toBe(MAX_AFFIRMATION_COUNT);
    expect(resolveAffirmationCount("0")).toBe(DEFAULT_AFFIRMATION_COUNT);
    expect(resolveAffirmationCount("-5")).toBe(DEFAULT_AFFIRMATION_COUNT);
    expect(resolveAffirmationCount("abc")).toBe(DEFAULT_AFFIRMATION_COUNT);
    expect(resolveAffirmationCount(undefined)).toBe(DEFAULT_AFFIRMATION_COUNT);
  });
});

describe("constants — buildAffirmationsPrompt & schema", () => {
  test("Happy Path: interpolates topic and count into prompt", () => {
    const prompt = buildAffirmationsPrompt({ topic: "Resilience", count: 5 });
    expect(prompt).toContain("Resilience");
    expect(prompt).toContain("5");
    expect(AFFIRMATIONS_SCHEMA.required).toEqual(Object.keys(AFFIRMATIONS_FIELDS));
  });
});
