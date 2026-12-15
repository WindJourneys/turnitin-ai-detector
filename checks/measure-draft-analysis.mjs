import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const samples = {
  empty: "",
  repeated: Array.from({ length: 20 }, () => "This exact sentence repeats throughout the draft without adding any new evidence or detail.").join(" "),
  distinct: [
    "The library opens at seven, and Mara shelves the returned atlases before the first students arrive.",
    "A crack in the window lets cold air move across the reading table.",
    "She covers her notes with her hand when Mr. Bell asks about the missing map.",
    "By noon, the atlas is back on its shelf, although one thin page remains folded inside her coat."
  ].join(" "),
  uniform: [
    "The committee reviewed the proposal during the scheduled meeting on Monday morning.",
    "The members discussed the budget and recorded several questions for the next session.",
    "The chair requested additional figures before the group would announce its final decision.",
    "The secretary arranged the supporting documents beside the agenda for everyone present.",
    "The treasurer compared the revised expenses against the estimates from the previous quarter.",
    "The attendees concluded the discussion after considering each remaining item on the schedule."
  ].join(" "),
  formulaic: "In conclusion, this essay demonstrates the topic. Furthermore, it is important to note that many factors matter. Moreover, the evidence shows the issue is significant. Additionally, this is a complex concern for every reader."
};
const moduleUrl = pathToFileURL(resolve("lib/draft-analysis.ts")).href;
const program = `
import { analyzeDraft } from ${JSON.stringify(moduleUrl)};
const samples = ${JSON.stringify(samples)};
const results = Object.fromEntries(Object.entries(samples).map(([key, text]) => {
  try { return [key, analyzeDraft(text)]; }
  catch (error) { return [key, { error: error.message }]; }
}));
console.log(JSON.stringify(results));
`;
const run = spawnSync(process.execPath, ["--experimental-strip-types", "--no-warnings", "--input-type=module", "-e", program], { encoding: "utf8" });
if (run.status !== 0) {
  console.log(`MEASURE ${JSON.stringify({ name: "draft analysis import", ok: false, detail: (run.stderr || run.stdout).slice(0, 240) })}`);
  process.exit(1);
}
const results = JSON.parse(run.stdout.trim().split("\n").at(-1));
let failed = false;
function measure(name, ok, value, unit, detail) {
  if (!ok) failed = true;
  console.log(`MEASURE ${JSON.stringify({ name, ok, value, unit, detail })}`);
}
for (const [name, result] of Object.entries(results)) {
  if (name === "empty") {
    measure("empty draft rejection", result.error === "too_short", result.error, "error", "blank input is rejected before scoring");
    continue;
  }
  // Deliberately use a second, whitespace-based counter rather than the engine's tokenizer.
  const independentWords = samples[name].trim().split(/\s+/).length;
  const ids = result.findings.map((finding) => finding.number);
  measure(`${name} analysis shape`, Number.isFinite(result.score) && result.score >= 0 && result.score <= 100 && result.wordCount === independentWords && result.findings.every((finding) => finding.number >= 1 && finding.number <= result.sentenceCount && finding.cues.length > 0 && finding.text.length > 0), result.score, "score", `${result.wordCount} words; ${result.sentenceCount} sentences; ${result.findings.length} findings`);
  measure(`${name} independent word count`, result.wordCount === independentWords, result.wordCount, "words", `expected ${independentWords}`);
  measure(`${name} one finding per sentence`, new Set(ids).size === ids.length, result.findings.length, "findings", "no duplicate sentence findings");
}
measure("repeated drafting is surfaced", results.repeated.score > 0 && results.repeated.findings.some((finding) => finding.cues.some((cue) => cue.code === "opening")), results.repeated.score, "score", "20 identical sentences must not look clean");
measure("varied concrete prose is not forced into a verdict", results.distinct.score < results.repeated.score && results.distinct.findings.length < results.repeated.findings.length, results.distinct.score, "score", `repeated ${results.repeated.score}; distinct ${results.distinct.score}`);
measure("uniform cadence is explained", results.uniform.findings.some((finding) => finding.cues.some((cue) => cue.code === "rhythm" && cue.detail.length > 20)), results.uniform.findings.length, "findings", "similar sentence lengths produce a readable rhythm cue");
measure("formulaic transitions are explained", results.formulaic.findings.some((finding) => finding.cues.some((cue) => cue.code === "transition" && cue.detail.length > 20)), results.formulaic.transitionCount, "transitions", "stock phrases produce sentence-level reasons");
process.exit(failed ? 1 : 0);
