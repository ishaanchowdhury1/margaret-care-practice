const { describe, it, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const handler = require("../api/margaret.js");

function makeRes() {
  return {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

describe("handler input validation", () => {
  let originalFetch;
  let originalKey;
  let fetchCalled;

  beforeEach(() => {
    originalFetch = global.fetch;
    originalKey = process.env.GROQ_API_KEY;
    fetchCalled = false;
    global.fetch = async () => {
      fetchCalled = true;
      throw new Error("fetch should not be called");
    };
  });

  afterEach(() => {
    global.fetch = originalFetch;
    if (originalKey === undefined) delete process.env.GROQ_API_KEY;
    else process.env.GROQ_API_KEY = originalKey;
  });

  it("rejects non-POST methods with 405 without throwing", async () => {
    process.env.GROQ_API_KEY = "test-key";
    const res = makeRes();
    await handler({ method: "GET", body: { job: "chat" } }, res);
    assert.equal(res.statusCode, 405);
    assert.deepEqual(res.body, { error: "Use POST." });
    assert.equal(fetchCalled, false);
  });

  it("rejects unknown job names with 400 without throwing", async () => {
    process.env.GROQ_API_KEY = "test-key";
    const res = makeRes();
    await handler({ method: "POST", body: { job: "unknown" } }, res);
    assert.equal(res.statusCode, 400);
    assert.deepEqual(res.body, { error: "Unknown job." });
    assert.equal(fetchCalled, false);
  });
});
