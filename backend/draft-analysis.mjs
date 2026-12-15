const TRANSITIONS = /^(however|moreover|furthermore|in addition|additionally|consequently|therefore|thus|in conclusion|overall|firstly|secondly|finally)\b/i;
const PHRASES = [
  "in today's fast-paced world", "in today's digital age", "since the dawn of time",
  "it is important to note", "plays a crucial role", "plays a vital role",
  "in the realm of", "delve into", "delves into", "a testament to", "the landscape of",
  "navigate the complexities", "foster a sense", "shed light on", "underscores the importance",
  "highlighting the importance", "it is essential to", "a wide range of", "in an era where",
];
const REASONS = {
  transition: "Starts with a common stock transition; try naming the relationship in your own words.",
  phrase: "Contains a formulaic phrase; replace it with a specific claim or concrete detail.",
  uniform: "Sits in a run of sentences with unusually uniform length; vary the rhythm where it helps the argument.",
  abstract: "Uses an abstract opening without a concrete subject; name who or what the sentence is about.",
};

function splitSentences(text) {
  const found = [];
  const pattern = /[^.!?\n]+(?:[.!?]+(?=\s|$)|$)/g;
  let match;
  while ((match = pattern.exec(text))) {
    const raw = match[0];
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const start = match.index + raw.indexOf(trimmed);
    const words = trimmed.match(/[\p{L}\p{N}’'-]+/gu) ?? [];
    found.push({ text: trimmed, start, end: start + trimmed.length, words: words.length });
  }
  return found.filter((sentence) => sentence.words > 0);
}

/** Same four deterministic writing-pattern signals as the browser checker. */
export function analyzeDraft(text) {
  const sentences = splitSentences(text.trim());
  if (!sentences.length) throw new Error("empty_text");
  const lengths = sentences.map((sentence) => sentence.words);
  const mean = lengths.reduce((sum, value) => sum + value, 0) / lengths.length;
  const variance = lengths.reduce((sum, value) => sum + (value - mean) ** 2, 0) / lengths.length;
  const variation = mean ? Math.sqrt(variance) / mean : 0;
  const transitions = sentences.filter((sentence) => TRANSITIONS.test(sentence.text)).length;
  const abstract = sentences.filter((sentence) => /^(it is|there is|there are|this is|these are|in this|the fact that)\b/i.test(sentence.text)).length;
  const found = [];
  for (const sentence of sentences) {
    const lower = sentence.text.toLowerCase();
    const reasons = [];
    if (TRANSITIONS.test(sentence.text)) reasons.push(REASONS.transition);
    if (PHRASES.some((phrase) => lower.includes(phrase))) reasons.push(REASONS.phrase);
    if (variation < 0.3 && mean >= 10 && sentence.words >= mean - 3 && sentence.words <= mean + 3) reasons.push(REASONS.uniform);
    if (/^(it is|there is|there are|this is|these are|in this|the fact that)\b/i.test(sentence.text)) reasons.push(REASONS.abstract);
    if (reasons.length) found.push({ text: sentence.text, start: sentence.start, end: sentence.end, reasons });
  }
  const density = found.length / sentences.length;
  const phraseCount = sentences.reduce((count, sentence) => count + PHRASES.filter((phrase) => sentence.text.toLowerCase().includes(phrase)).length, 0);
  const raw = density * 58 + (transitions / sentences.length) * 16 + (abstract / sentences.length) * 10 + Math.min(phraseCount / sentences.length, 0.5) * 24 + Math.max(0, 0.45 - variation) * 30;
  const score = Math.max(1, Math.min(99, Math.round(raw)));
  return {
    words: sentences.reduce((sum, sentence) => sum + sentence.words, 0),
    score,
    band: score < 25 ? "Fewer formulaic patterns" : score < 60 ? "Several formulaic patterns" : "Many formulaic patterns",
    findings: found.slice(0, 3).map((item) => ({ text: item.text, reasons: item.reasons })),
    stats: { sentences: sentences.length, variation: Number(variation.toFixed(2)), transitions, flagged: found.length },
    disclaimer: "Writing-pattern signals only. This is not a probability of AI authorship, a Turnitin report, or proof of misconduct.",
  };
}
