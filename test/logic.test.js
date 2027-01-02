const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const {
  TRUST_CHANGE,
  AGREE_AT,
  DISTRESS,
  isDistressed,
  moodFor,
  clampTrust,
  updateTrust,
  cleanHistory,
  stripUnspokenQuotes,
} = require("../lib/logic.js");

describe("trust updates and clamping", () => {
  it("matches the expected deltas for each approach", () => {
    assert.deepEqual(TRUST_CHANGE, { patient: 1, neutral: 0, rushed: -1, forceful: -2 });
    assert.equal(updateTrust(3, "patient"), 4);
    assert.equal(updateTrust(3, "neutral"), 3);
    assert.equal(updateTrust(3, "rushed"), 2);
    assert.equal(updateTrust(3, "forceful"), 1);
  });

  it("clamps trust between 0 and 10 and defaults non-finite values to 3", () => {
    assert.equal(updateTrust(0, "rushed"), 0);
    assert.equal(updateTrust(0, "forceful"), 0);
    assert.equal(updateTrust(1, "forceful"), 0);
    assert.equal(updateTrust(10, "patient"), 10);
    assert.equal(clampTrust(-5), 0);
    assert.equal(clampTrust(15), 10);
    assert.equal(clampTrust(NaN), 3);
    assert.equal(clampTrust(undefined), 3);
  });
});

describe("moodFor", () => {
  it("returns the right mood at every boundary including AGREE_AT", () => {
    assert.equal(AGREE_AT, 6);
    assert.ok(moodFor(0).startsWith("UPSET:"));
    assert.ok(moodFor(1).startsWith("UPSET:"));
    assert.ok(moodFor(2).startsWith("WARY:"));
    assert.ok(moodFor(3).startsWith("WARY:"));
    assert.ok(moodFor(4).startsWith("SOFTENING:"));
    assert.ok(moodFor(AGREE_AT - 1).startsWith("SOFTENING:"));
    assert.ok(moodFor(AGREE_AT).startsWith("TRUSTING:"));
    assert.ok(moodFor(10).startsWith("TRUSTING:"));
  });
});

describe("distress check", () => {
  it("triggers on clear first-person distress phrases", () => {
    const phrases = [
      "I'm really overwhelmed",
      "I am crying",
      "I can't breathe",
      "I'm having a panic attack",
      "I want to hurt myself",
      "I don't want to live",
      "I\u2019m not okay",
      "I am feeling very distressed",
      "I want to end my life",
    ];
    for (const phrase of phrases) {
      assert.equal(isDistressed(phrase), true, `expected distress for: ${phrase}`);
    }
    assert.equal(DISTRESS.test("panic attack"), true);
  });

  it("does not trigger on ordinary care talk", () => {
    const phrases = [
      "I understand you don't want to shower",
      "I'm not okay with forcing you",
      "Are you feeling upset today?",
      "You smell, get up now",
      "Take your time, Margaret",
      "Would you like a warm towel first?",
    ];
    for (const phrase of phrases) {
      assert.equal(isDistressed(phrase), false, `unexpected distress for: ${phrase}`);
    }
  });
});

describe("cleanHistory", () => {
  it("returns an empty array for non-array inputs", () => {
    assert.deepEqual(cleanHistory(null), []);
    assert.deepEqual(cleanHistory("hello"), []);
  });

  it("drops invalid entries and keeps only the last 40 valid messages", () => {
    const valid = Array.from({ length: 50 }, (_, i) => ({
      role: i % 2 === 0 ? "user" : "assistant",
      content: `msg ${i}`,
      approach: "patient",
    }));
    const mixed = [
      null,
      { role: "system", content: "ignored" },
      { role: "user", content: 123 },
      { role: "assistant" },
      ...valid,
    ];

    const cleaned = cleanHistory(mixed);
    assert.equal(cleaned.length, 40);
    assert.equal(cleaned[0].content, "msg 10");
    assert.equal(cleaned[39].content, "msg 49");
    assert.equal(Object.hasOwn(cleaned[0], "approach"), false);
  });

  it("preserves valid approach tags when keepApproach is true and caps content length", () => {
    const history = [
      { role: "user", content: "a".repeat(700), approach: "rushed" },
      { role: "user", content: "hello", approach: "made_up" },
    ];
    const cleaned = cleanHistory(history, true);
    assert.equal(cleaned[0].content.length, 600);
    assert.equal(cleaned[0].approach, "rushed");
    assert.equal(Object.hasOwn(cleaned[1], "approach"), false);
  });
});

describe("stripUnspokenQuotes", () => {
  it("keeps quotes spoken by the student and clears ones that were not", () => {
    const student = [
      { role: "user", content: "Would you like me to warm the bathroom first?" },
      { role: "user", content: "We can try again after lunch, no rush." },
    ];
    const result = {
      communication: { quote: "warm the bathroom first" },
      consent: { quote: "You must shower right now" },
      dignity: { quote: "" },
    };

    stripUnspokenQuotes(result, student);

    assert.equal(result.communication.quote, "warm the bathroom first");
    assert.equal(result.consent.quote, "");
    assert.equal(result.dignity.quote, "");
  });
});
