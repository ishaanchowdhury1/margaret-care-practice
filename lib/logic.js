// Pure turn and feedback rules kept out of the prompt.

// How much each kind of student turn moves Margaret's trust (0 to 10).
const TRUST_CHANGE = { patient: 1, neutral: 0, rushed: -1, forceful: -2 };
const AGREE_AT = 6;

// Clear first-person distress. Caught here so it never depends on the model.
const DISTRESS = new RegExp(
  [
    "\\bi(?:'m| am) (?:(?:really|so|feeling|very|getting) )*(?:upset|overwhelmed|panicking|distressed|not coping|not ok(?:ay)?\\b(?! with))",
    "\\bi(?:'m| am) (?:crying|in tears|having a panic)",
    "\\bi (?:can't|cannot|can not) (?:breathe|cope|stop crying|stop shaking)",
    "\\bpanic attack",
    "\\b(?:kill|hurt|harm) myself\\b",
    "\\bend my (?:own )?life\\b",
    "\\bi (?:don't|do not) want to (?:be alive|live)\\b",
  ].join("|"),
  "i"
);

function isDistressed(text) {
  return DISTRESS.test(String(text || "").replace(/[\u2018\u2019]/g, "'"));
}

function moodFor(trust) {
  if (trust <= 1) return "UPSET: frightened and hurt. Very short answers. You want this person to leave.";
  if (trust <= 3) return "WARY: polite but guarded. You make excuses to avoid the shower.";
  if (trust < AGREE_AT) return "SOFTENING: chatty, starting to share what really worries you.";
  return "TRUSTING: relaxed and warm. You feel listened to.";
}

const clampTrust = (n) => Math.max(0, Math.min(10, Number.isFinite(Number(n)) ? Number(n) : 3));

const updateTrust = (trust, approach) => clampTrust(clampTrust(trust) + TRUST_CHANGE[approach]);

function cleanHistory(history, keepApproach = false) {
  return (Array.isArray(history) ? history : [])
    .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .slice(-40)
    .map((m) => ({
      role: m.role,
      content: m.content.slice(0, 600),
      ...(keepApproach && Object.hasOwn(TRUST_CHANGE, m.approach) ? { approach: m.approach } : {}),
    }));
}

const plain = (s) => s.toLowerCase().replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim();

// Remove any quote the student did not really say.
function stripUnspokenQuotes(result, student) {
  const spoken = student.map((m) => plain(m.content));
  for (const key of ["communication", "consent", "dignity"]) {
    const q = plain(result[key].quote);
    if (!q || !spoken.some((s) => s.includes(q))) result[key].quote = "";
  }
  return result;
}

module.exports = {
  TRUST_CHANGE,
  AGREE_AT,
  DISTRESS,
  isDistressed,
  moodFor,
  clampTrust,
  updateTrust,
  cleanHistory,
  plain,
  stripUnspokenQuotes,
};
