export const MIN_WORDS = 20;
export const MAX_WORDS = 2500;

export type CueCode = "transition" | "opening" | "rhythm" | "repetition";
export type SentenceCue = { code: CueCode; detail: string };
export type SentenceFinding = {
  number: number;
  text: string;
  start: number;
  end: number;
  words: number;
  cues: SentenceCue[];
};
export type DraftAnalysis = {
  score: number;
  band: string;
  wordCount: number;
  sentenceCount: number;
  averageSentenceWords: number;
  lengthVariation: number;
  transitionCount: number;
  repeatedOpeningCount: number;
  repeatedWordCount: number;
  findings: SentenceFinding[];
};

const TRANSITIONS = [
  "in conclusion", "in summary", "overall", "furthermore", "moreover",
  "additionally", "consequently", "therefore", "thus", "however",
  "nevertheless", "nonetheless", "in addition", "for example",
  "for instance", "on the other hand", "as a result", "in contrast",
  "it is important to note", "it is worth noting", "firstly", "secondly",
  "finally", "ultimately", "in today's world", "throughout history",
];
const STOP_WORDS = new Set("a an the and or but if then than that this these those of to in on at by for from with as is are was were be been being it its his her their our your my we you he she they i not no so do does did have has had can could will would should may might must".split(" "));

export function countDraftWords(text: string): number {
  return text.trim() ? text.trim().split(/\s+/).length : 0;
}

export function wordsIn(text: string): string[] {
  return text.match(/[\p{L}\p{N}]+(?:[’'\-][\p{L}\p{N}]+)*/gu) ?? [];
}

function clamp(value: number, min = 0, max = 1): number {
  return Math.min(max, Math.max(min, value));
}

function openingOf(sentence: string): string {
  return wordsIn(sentence).slice(0, 2).join(" ").toLocaleLowerCase("en");
}

function startsWithTransition(sentence: string): string | null {
  const normalized = sentence.trim().toLocaleLowerCase("en").replace(/^["“‘']+/, "");
  return TRANSITIONS.find((phrase) => normalized.startsWith(`${phrase} `) || normalized.startsWith(`${phrase},`)) ?? null;
}

function splitSentences(text: string): Array<{ text: string; start: number; end: number; words: number }> {
  const matches = text.match(/[^.!?]+[.!?]+(?:["”’']+)?|[^.!?]+$/g) ?? [];
  let cursor = 0;
  return matches.map((raw) => {
    const leading = raw.length - raw.trimStart().length;
    const clean = raw.trim();
    const start = text.indexOf(raw, cursor) + leading;
    cursor = start + clean.length;
    return { text: clean, start, end: start + clean.length, words: wordsIn(clean).length };
  }).filter((sentence) => sentence.words > 0);
}

/**
 * A transparent revision heuristic, not a trained authorship classifier.
 * It only counts visible writing patterns and never sends the draft anywhere.
 */
export function analyzeDraft(text: string): DraftAnalysis {
  const words = wordsIn(text);
  const wordCount = countDraftWords(text);
  if (wordCount < MIN_WORDS) throw new Error("too_short");
  if (wordCount > MAX_WORDS) throw new Error("too_long");
  const sentences = splitSentences(text);
  if (!sentences.length) throw new Error("no_sentences");

  const lengths = sentences.map((sentence) => sentence.words);
  const mean = lengths.reduce((sum, value) => sum + value, 0) / lengths.length;
  const variance = lengths.reduce((sum, value) => sum + (value - mean) ** 2, 0) / lengths.length;
  const deviation = Math.sqrt(variance);
  const coefficient = mean ? deviation / mean : 0;

  const transitionBySentence = sentences.map((sentence) =>
    startsWithTransition(sentence.text)
  );
  const transitionCount = transitionBySentence.filter(Boolean).length;
  const openingGroups = new Map<string, number[]>();
  sentences.forEach((sentence, index) => {
    const opening = openingOf(sentence.text);
    if (!opening) return;
    openingGroups.set(opening, [...(openingGroups.get(opening) ?? []), index]);
  });
  const repeatedGroups = [...openingGroups.entries()].filter(([, indexes]) => indexes.length >= 3);
  const repeatedOpeningCount = repeatedGroups.reduce((sum, [, indexes]) => sum + indexes.length, 0);

  const contentWords = words.map((word) => word.toLocaleLowerCase("en")).filter((word) => !STOP_WORDS.has(word) && word.length > 2);
  const uniqueContentWords = new Set(contentWords);
  const repetitionRatio = contentWords.length ? 1 - uniqueContentWords.size / contentWords.length : 0;

  const repeatedWordsBySentence = sentences.map((sentence) => {
    const counts = new Map<string, number>();
    for (const raw of wordsIn(sentence.text)) {
      const word = raw.toLocaleLowerCase("en");
      if (!STOP_WORDS.has(word) && word.length > 3) counts.set(word, (counts.get(word) ?? 0) + 1);
    }
    return [...counts.entries()].filter(([, count]) => count >= 3).map(([word]) => word);
  });
  const repeatedWordCount = repeatedWordsBySentence.reduce((sum, repeated) => sum + repeated.length, 0);

  // Four bounded components make the arithmetic inspectable: transitions 30,
  // repeated openings 25, unusually even sentence rhythm 25, word reuse 20.
  const transitionPoints = 30 * clamp(transitionCount / sentences.length / 0.3);
  const openingPoints = 25 * clamp(repeatedOpeningCount / sentences.length / 0.3);
  const rhythmPoints = 25 * clamp((0.38 - coefficient) / 0.28);
  const repetitionPoints = 20 * clamp((repetitionRatio - 0.18) / 0.3);
  const score = Math.round(transitionPoints + openingPoints + rhythmPoints + repetitionPoints);
  const band = score < 25 ? "Fewer formulaic patterns" : score < 50 ? "Mixed writing patterns" : score < 75 ? "Several formulaic patterns" : "Many formulaic patterns";

  const findings: SentenceFinding[] = sentences.map((sentence, index) => {
    const cues: SentenceCue[] = [];
    const transition = transitionBySentence[index];
    if (transition) cues.push({ code: "transition", detail: `Opens with the stock transition “${transition}.” Try making the connection in your own words.` });
    const opening = openingOf(sentence.text);
    const repeated = repeatedGroups.find(([phrase]) => phrase === opening);
    if (repeated) cues.push({ code: "opening", detail: `The opening “${opening}” appears in ${repeated[1].length} sentences. Vary the entry point or combine related ideas.` });
    if (sentences.length >= 5 && coefficient < 0.24 && Math.abs(sentence.words - mean) <= Math.max(2, deviation)) {
      cues.push({ code: "rhythm", detail: "This sits inside an unusually even run of sentence lengths. Read it aloud and keep the pauses you naturally use." });
    }
    if (repeatedWordsBySentence[index].length) {
      cues.push({ code: "repetition", detail: `Repeats ${repeatedWordsBySentence[index].map((word) => `“${word}”`).join(" and ")} within one sentence. A specific detail or a pronoun may read more naturally.` });
    }
    return { number: index + 1, ...sentence, cues };
  }).filter((sentence) => sentence.cues.length > 0)
    .sort((a, b) => b.cues.length - a.cues.length || a.number - b.number);

  return {
    score, band, wordCount, sentenceCount: sentences.length,
    averageSentenceWords: Math.round(mean * 10) / 10,
    lengthVariation: Math.round(coefficient * 100),
    transitionCount, repeatedOpeningCount, repeatedWordCount, findings,
  };
}

export function reportFor(text: string, analysis: DraftAnalysis): string {
  const lines = [
    "Turnitin AI Detector — AI-writing likelihood report",
    "Independent revision heuristic; not Turnitin and not an academic-integrity verdict.",
    "",
    `Independent AI-writing likelihood: ${analysis.score}/100 (${analysis.band})`,
    `Words: ${analysis.wordCount}; sentences: ${analysis.sentenceCount}; average sentence: ${analysis.averageSentenceWords} words`,
    `Sentence-length variation: ${analysis.lengthVariation}%`,
    "",
    "Sentence revision cues",
  ];
  if (!analysis.findings.length) lines.push("No sentence crossed the stated transition, opening, rhythm, or repetition cues. This does not prove human authorship.");
  const cueLabels: Record<CueCode, string> = {
    transition: "Formulaic transitions",
    opening: "Repeated sentence opening",
    rhythm: "Uniform sentence length",
    repetition: "Repeated content words",
  };
  for (const finding of analysis.findings) {
    lines.push("", `Sentence ${finding.number}: ${finding.text}`);
    finding.cues.forEach((cue) => lines.push(`- ${cueLabels[cue.code]}: ${cue.detail}`));
  }
  lines.push("", "How the score is formed", "Stock transitions contribute up to 30 points, repeated sentence openings up to 25, unusually even sentence lengths up to 25, and repeated content words up to 20. Counts are normalized for draft length. The score is an independent editing prompt only.", "", `Draft reviewed (kept only in your downloaded report):\n${text}`);
  return lines.join("\n");
}
