"use client";

import { useRef, useState } from "react";
import { analyzeDraft, countDraftWords, MAX_WORDS, MIN_WORDS, reportFor, type DraftAnalysis } from "../../lib/draft-analysis";
import { uiStringsFor } from "../../lib/ui-strings";
import { track } from "../../lib/shipsite-events";
type RunState = "idle" | "working" | "success" | "error";

// Public-domain sample: O. Henry, The Gift of the Magi (1905), Project Gutenberg #7256.
const SAMPLE = `One dollar and eighty-seven cents. That was all. And sixty cents of it was in pennies. Pennies saved one and two at a time by bulldozing the grocer and the vegetable man and the butcher until one’s cheeks burned with the silent imputation of parsimony that such close dealing implied. Three times Della counted it. One dollar and eighty-seven cents. And the next day would be Christmas. There was clearly nothing to do but flop down on the shabby little couch and howl. So Della did it. Which instigates the moral reflection that life is made up of sobs, sniffles, and smiles, with sniffles predominating. While the mistress of the home is gradually subsiding from the first stage to the second, take a look at the home. A furnished flat at $8 per week. It did not exactly beggar description, but it certainly had that word on the lookout for the mendicancy squad.`;
const yieldFrame = () => new Promise<void>((resolve) => setTimeout(resolve, 120));

export default function DetectorTool({ language = "en" }: { language?: string }) {
  const s = uiStringsFor(language);
  const [text, setText] = useState(SAMPLE);
  const [state, setState] = useState<RunState>("idle");
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<DraftAnalysis | null>(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<"all" | "transition" | "opening">("all");
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  const count = countDraftWords(text);
  const ready = count >= MIN_WORDS && count <= MAX_WORDS;
  // An empty or out-of-range draft remains pressable so the tool shows its inline validation.
  const unavailable = state === "working";
  const primaryLabel = state === "working" ? s.checking : !text.trim() ? s.addDraft : count < MIN_WORDS ? s.addTwenty : count > MAX_WORDS ? s.reduceDraft : s.checkDraftAction;
  const visibleFindings = result ? result.findings.filter((finding) => filter === "all" || finding.cues.some((cue) => cue.code === filter)) : [];

  function updateText(value: string) {
    setText(value); setResult(null); setError(""); setState("idle"); setProgress(0); setFilter("all");
  }
  async function run() {
    if (state === "working") return;
    if (!ready) {
      setError(!text.trim() ? s.emptyDraft : count > MAX_WORDS ? s.tooLong : s.tooShort); setState("error"); textareaRef.current?.focus(); return;
    }
    setFilter("all"); setError(""); setResult(null); setState("working"); setProgress(15);
    await yieldFrame();
    try {
      const analysis = analyzeDraft(text);
      setProgress(75); await yieldFrame(); setResult(analysis); setProgress(100); setState("success");
      requestAnimationFrame(() => {
        const node = resultRef.current;
        if (node && node.getBoundingClientRect().bottom > window.innerHeight && window.innerWidth < 700) node.scrollIntoView({ behavior: "smooth", block: "nearest" });
      });
    } catch (cause) {
      const code = cause instanceof Error ? cause.message : "analysis_failed";
      setError(code === "too_long" ? s.tooLong : code === "too_short" ? s.tooShort : s.analysisFailed); setState("error");
    }
  }
  async function downloadReport() {
    if (!result) return;
    track("export", { format: "txt", sentences: result.sentenceCount });
    await new Promise((resolve) => setTimeout(resolve, 300));
    const blob = new Blob([reportFor(text, result)], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = "draft-revision-report.txt";
    document.body.appendChild(anchor); anchor.click(); anchor.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <section id="tool" className={`ss-tool detector-frame ${result ? "has-result" : ""}`} aria-label={s.toolAriaLabel} data-capability="local-draft-precheck" data-operation="tool-spec" data-state={state} data-error={state === "error" ? "true" : undefined} data-task-reason={state === "error" ? (count > MAX_WORDS ? "too_long" : count < MIN_WORDS ? "too_short" : "analysis_failed") : undefined}>
      <div className="ss-tool-body">
      <div className="detector-grid">
        <div className="draft-editor">
          <div className="editor-heading"><label htmlFor="draft-text">{s.pasteLabel}</label><span className={count > MAX_WORDS ? "word-count over" : "word-count"} aria-live="polite">{count.toLocaleString("en")} / {MAX_WORDS.toLocaleString("en")} {s.words}</span></div>
          <textarea ref={textareaRef} id="draft-text" name="draft" data-tool-input="draft" value={text} onChange={(event) => updateText(event.target.value)} placeholder={s.placeholder} aria-describedby={`draft-hint${error ? " draft-error" : ""}`} aria-invalid={Boolean(error)} spellCheck="true" />
          <details className="more-options">
            <summary>{s.moreOptions}</summary>
            <div className="more-options-body">
              <button type="button" className="text-action" data-shipsite-example onClick={() => updateText(SAMPLE)}>{s.loadSample}</button>
              <button type="button" className="text-action" onClick={() => { updateText(""); textareaRef.current?.focus(); }}>{s.clear}</button>
              <span className="sample-credit" data-shipsite-example-credit>{s.sampleCredit} <a href="https://www.gutenberg.org/ebooks/7256" target="_blank" rel="noreferrer">Project Gutenberg</a></span>
            </div>
          </details>
          <p id="draft-hint" className="field-hint">{s.wordHint}</p>
          {state === "working" ? <div className="working-block" role="status" aria-live="polite"><div className="working-line"><span>{progress < 75 ? s.readingRhythm : s.mappingCues}</span><strong>{progress}%</strong></div><div className="progress-track" role="progressbar" aria-label={s.checking} aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}><span style={{ width: `${progress}%` }} /></div></div> : null}
          <button type="button" className={`primary-action detector-submit${!ready ? " is-not-ready" : ""}`} data-tool-action="primary" data-tool-primary data-jtbd-action data-action="run" aria-disabled={unavailable ? "true" : undefined} aria-busy={state === "working"} onClick={run}>{primaryLabel}</button>
          <p className="privacy-hint">{s.localHint}</p>
          {error ? <p id="draft-error" className="tool-error" role="alert" data-tool-error>{error}</p> : null}
        </div>
        {result ? <div className="detector-result" data-tool-output data-state="result" data-words={result.wordCount} data-score={result.score} data-flag-count={result.findings.length} ref={resultRef} tabIndex={-1} aria-live="polite">
          <div className="result-heading"><div><p className="result-kicker">{s.reviewResult}</p><h2>{result.band}</h2></div><div className="score-block" role="group" aria-label={`${s.patternScore}: ${result.score} ${s.outOfHundred}`}><span className="score-caption">{s.patternScore}</span><strong>{result.score}</strong><span>/100</span></div></div>
          <p className="result-explanation">{s.scoreExplanation}</p>
          <dl className="analysis-stats"><div><dt>{s.sentences}</dt><dd>{result.sentenceCount}</dd></div><div><dt>{s.averageLength}</dt><dd>{result.averageSentenceWords}</dd></div><div><dt>{s.transitions}</dt><dd>{result.transitionCount}</dd></div></dl>
          <div className="result-actions"><button type="button" className="download-action" data-shipsite-export="txt" onClick={downloadReport}>{s.downloadReport}</button></div>
          <p className="result-disclaimer">{s.disclaimer}</p>
          <div className="sentence-review"><h3>{s.reviewLead}</h3><p className="review-subheading">{result.findings.length ? s.sentencesToReview : s.noFlags}</p>{result.findings.length ? <><div className="report-filters" role="group" aria-label={s.reviewResult}><button type="button" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>{s.allFindings} ({result.findings.length})</button><button type="button" aria-pressed={filter === "transition"} onClick={() => setFilter("transition")}>{s.formulaicTransitions} ({result.findings.filter((item) => item.cues.some((cue) => cue.code === "transition")).length})</button><button type="button" aria-pressed={filter === "opening"} onClick={() => setFilter("opening")}>{s.repeatedOpening} ({result.findings.filter((item) => item.cues.some((cue) => cue.code === "opening")).length})</button></div>{visibleFindings.length ? <ol>{visibleFindings.slice(0, 5).map((finding) => <li key={finding.number}><span className="sentence-number">{s.sentence} {finding.number}</span><blockquote>{finding.text}</blockquote><ul>{finding.cues.map((cue) => <li key={cue.code}><strong>{cue.code === "transition" ? s.formulaicTransitions : cue.code === "rhythm" ? s.uniformLength : cue.code === "opening" ? s.repeatedOpening : s.repeatedWords}</strong><span>{cue.detail}</span></li>)}</ul></li>)}</ol> : <p className="filter-empty">{s.noFilterMatches}</p>}{visibleFindings.length > 5 ? <p className="more-cues">{s.moreCues(visibleFindings.length - 5)}</p> : null}</> : <p>{s.noFlagsExplanation}</p>}</div>
        </div> : null}
      </div>
      </div>
    </section>
  );
}
