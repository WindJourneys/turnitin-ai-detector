"use client";

import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { Faq, Points, Section } from "@/components/Layout";
import content from "@/content/methodology.json";
import { analyzeDraft } from "@/lib/draft-analysis";
import config from "@/lib/site-config.json";
import type { Route, SiteConfig } from "@/lib/site-config";
import { CopySection, PageIntro, richInline } from "./ContentBits";

const sampleResult = analyzeDraft(
  "In conclusion, it is important to note that the findings were consistent. " +
  "The study examines the survey responses. The study shows a clear trend. The study finds that the results were consistent. " +
  "Furthermore, the results show that the study was effective. Moreover, the study is useful for researchers. " +
  "In summary, it is important to note that the study was clear."
);

function HighlightedOpening({ text }: { text: string }) {
  const lead = text.split(" ").slice(0, 2).join(" ");
  return <><mark>{lead}</mark>{text.slice(lead.length)}</>;
}

/** Real output of analyzeDraft() on the two sentences quoted under "signals". */
function SampleReportFigure() {
  const [stockFinding, openingFinding] = sampleResult.findings;
  return (
    <figure className="method-sample" aria-labelledby="method-sample-title">
      <div className="method-sample-head">
        <figcaption id="method-sample-title">Sample local pre-check result</figcaption>
        <p className="method-sample-score"><strong>{sampleResult.score}</strong> / 100</p>
      </div>
      <p className="method-sample-band">{sampleResult.band}</p>
      <p className="method-sample-meta">
        {sampleResult.wordCount} words · {sampleResult.sentenceCount} sentences · {sampleResult.transitionCount} stock transitions · {sampleResult.repeatedOpeningCount} repeated openings
      </p>
      <blockquote>
        <p><HighlightedOpening text={stockFinding.text} /></p>
        <p className="method-sample-cue"><strong>Stock transition:</strong> {stockFinding.cues[0].detail}</p>
      </blockquote>
      <blockquote>
        <p><mark>The study</mark> examines… <mark>The study</mark> shows… <mark>The study</mark> finds…</p>
        <p className="method-sample-cue"><strong>Repeated opening:</strong> {openingFinding.cues[0].detail}</p>
      </blockquote>
    </figure>
  );
}

function SignalWeightTable() {
  const rows = [
    ["Stock transition phrases", "Sentence opens with a phrase from the fixed list", "Up to 30 pts"],
    ["Repeated sentence openings", "Same first 2 words open 3 or more sentences", "Up to 25 pts"],
    ["Even sentence rhythm", "Sentence-length variation coefficient below 0.38", "Up to 25 pts"],
    ["Repeated content words", "Repeated share of draft content words above 18%", "Up to 20 pts"],
  ];
  return (
    <div className="method-table-card">
      <table>
        <thead><tr><th scope="col">Local signal</th><th scope="col">What the rule measures</th><th scope="col">Ceiling</th></tr></thead>
        <tbody>
          {rows.map(([signal, rule, cap]) => <tr key={signal}><th scope="row">{signal}</th><td>{rule}</td><td>{cap}</td></tr>)}
          <tr className="method-table-total"><th scope="row">Combined score</th><td>Sum of the four capped components</td><td>0–100 pts</td></tr>
        </tbody>
      </table>
    </div>
  );
}

function BandScaleFigure() {
  const bands = [
    { range: "0–24", width: 25, label: "Fewer formulaic patterns", note: "Few strong signals; still review your own evidence." },
    { range: "25–49", width: 25, label: "Mixed writing patterns", note: "Some formulaic cues mixed with varied writing." },
    { range: "50–74", width: 25, label: "Several formulaic patterns", note: "Repeated frames worth editing for clarity." },
    { range: "75–100", width: 25, label: "Many formulaic patterns", note: "Dense formulaic signals; start with the highlights." },
  ];
  return (
    <figure className="method-bands" role="img" aria-label="Score scale from 0 to 100: 0–24 Fewer formulaic patterns, 25–49 Mixed writing patterns, 50–74 Several formulaic patterns, 75–100 Many formulaic patterns.">
      <figcaption>How the four caps add up to 100</figcaption>
      <div className="method-weight-bar" aria-hidden="true">
        <span style={{ flex: 30 }}>30</span><span style={{ flex: 25 }}>25</span><span style={{ flex: 25 }}>25</span><span style={{ flex: 20 }}>20</span>
      </div>
      <div className="method-scale-track" aria-hidden="true">
        {bands.map((band, i) => <span key={band.range} data-tone={i} style={{ flex: band.width }} />)}
      </div>
      <div className="method-scale-ticks" aria-hidden="true"><span>0</span><span>25</span><span>50</span><span>75</span><span>100</span></div>
      <dl className="method-band-list">
        {bands.map((band) => <div key={band.range}><dt>{band.range}</dt><dd><strong>{band.label}</strong><span>{band.note}</span></dd></div>)}
      </dl>
    </figure>
  );
}

function DisagreementTable() {
  return (
    <div className="method-table-card">
      <table>
        <thead><tr><th scope="col">Setting</th><th scope="col">Commercial detectors</th><th scope="col">Local pre-check</th></tr></thead>
        <tbody>
          <tr><th scope="row">Engine</th><td>Proprietary trained models</td><td>Fixed, visible local rules</td></tr>
          <tr><th scope="row">Reference data</th><td>Large human and AI text sets</td><td>No training corpus or upload</td></tr>
          <tr><th scope="row">Thresholds</th><td>Provider or institution controls</td><td>Four public caps: 30/25/25/20</td></tr>
          <tr><th scope="row">Result</th><td>Often a likelihood or verdict</td><td>Revision score plus sentence cues</td></tr>
        </tbody>
      </table>
    </div>
  );
}

function LimitsDiagram() {
  return (
    <div className="method-limits" role="img" aria-label="Two paths: formal academic or non-native English phrasing can trigger a false flag, while edited AI text or naturally varied rhythm can pass with a low score.">
      <div className="method-limit-path">
        <strong>False flag path</strong>
        <span>Formal academic frame or taught non-native English phrasing</span><i aria-hidden="true">↓</i>
        <span>Rule matches a formulaic cue</span><i aria-hidden="true">↓</i>
        <b>Review prompt, never proof of misconduct</b>
      </div>
      <div className="method-limit-path">
        <strong>Missed cue path</strong>
        <span>Edited AI text or naturally varied sentence rhythm</span><i aria-hidden="true">↓</i>
        <span>Fewer local rules cross their threshold</span><i aria-hidden="true">↓</i>
        <b>Low score, never proof of human authorship</b>
      </div>
    </div>
  );
}

function LocalWorkflowFigure() {
  return (
    <div className="method-workflow">
      <div className="local-flow" role="img" aria-label="Draft stays in the browser, four local checks run in the tab, and sentence notes plus an optional text report stay on your device.">
        <span>Draft in browser</span><span>Local rules in tab</span><span>Cues + TXT report</span>
      </div>
      <ol className="method-step-loop">
        <li><strong>1. Read the band</strong> — overall pattern density</li>
        <li><strong>2. Open highlights</strong> — the reason beside each sentence</li>
        <li><strong>3. Edit for clarity</strong> — state the claim directly</li>
        <li><strong>4. Rerun locally</strong> — nothing leaves your device</li>
      </ol>
    </div>
  );
}

function RevisionTable() {
  return (
    <div className="method-table-card">
      <table>
        <thead><tr><th scope="col">Flagged pattern</th><th scope="col">Revision cue</th></tr></thead>
        <tbody>
          <tr><th scope="row">“In conclusion, it is important to note that…”</th><td>State the finding directly without the stock preamble.</td></tr>
          <tr><th scope="row">“The study examines… The study shows… The study finds…”</th><td>Vary the entry point or combine the related ideas.</td></tr>
        </tbody>
      </table>
    </div>
  );
}

function sectionVisuals(id: string) {
  if (id === "signals") return { children: <SignalWeightTable />, aside: <SampleReportFigure /> };
  if (id === "score-bands") return { aside: <BandScaleFigure /> };
  if (id === "disagreement") return { aside: <DisagreementTable /> };
  if (id === "limits") return { aside: <LimitsDiagram /> };
  if (id === "privacy-workflow") return { aside: <LocalWorkflowFigure /> };
  if (id === "revision") return { aside: <RevisionTable /> };
  return {};
}

export function MethodologyPage({ route }: { route: Route }) {
  const faqSection = content.sections.find((section) => section.id === "faq")!;
  const guideSections = content.sections.filter((section) => section.id !== faqSection.id);
  const lastUpdated = route.lastModified
    ? new Date(`${route.lastModified}T00:00:00Z`).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" })
    : "";

  return <>
    <SiteHeader config={config as SiteConfig} currentPath="/methodology/" />
    <main id="main-content" tabIndex={-1} className="methodology-page">
      <PageIntro title={content.h1} text={content.heroText} action={content.ctas[0]} />
      {route.lastModified ? (
        <p className="page-updated">Last updated: <time dateTime={route.lastModified}>{lastUpdated}</time></p>
      ) : null}
      {guideSections.map((section, index) => {
        const visuals = sectionVisuals(section.id);
        if (section.id === "score-bands") {
          // Short lead copy beside the tall band-scale figure leaves an empty
          // half-column; let the copy lead full-width above the figure instead.
          return (
            <Section key={section.id} id={section.id} title={section.title} lead={<>{richInline(section.body)}</>} band={index % 2 === 1} aside={visuals.aside} />
          );
        }
        if (section.id === "disagreement") {
          // Split the 88-word paragraph into a lead plus scannable bullets;
          // every sentence (and link) of the frozen copy is kept.
          const sentences = section.body.split(/\. (?=[A-Z])/).flatMap((part, index, parts) =>
            index < parts.length - 1 ? [`${part}.`] : [part],
          );
          const [first, ...rest] = sentences;
          const comparison = rest.slice(0, 2);
          const bullets = rest.slice(2);
          return (
            <Section key={section.id} id={section.id} title={section.title} lead={comparison.join(" ")} band={index % 2 === 1} aside={visuals.aside}>
              <p>{richInline(first)}</p>
              <ul>
                {bullets.map((sentence) => <li key={sentence}>{richInline(sentence)}</li>)}
              </ul>
            </Section>
          );
        }
        if (section.id === "limits") {
          const [intro, ...rest] = section.body.split(/(?<=\.)\s+/);
          const bullets = rest.slice(0, 2);
          const outro = rest.slice(2).join(" ");
          return (
            <Section key={section.id} id={section.id} title={section.title} band={index % 2 === 1} aside={visuals.aside}>
              <p>{richInline(intro)}</p>
              <ul>
                {bullets.map((sentence) => <li key={sentence}>{richInline(sentence)}</li>)}
              </ul>
              {outro ? <p>{richInline(outro)}</p> : null}
              {section.items?.length ? (
                <Points items={section.items.map((item) => ({ title: item.title, text: richInline(item.body) }))} />
              ) : null}
            </Section>
          );
        }
        return <CopySection key={section.id} section={section} band={index % 2 === 1} aside={visuals.aside}>{visuals.children}</CopySection>;
      })}
      <Section id={faqSection.id} title={faqSection.title} lead={<>{richInline(faqSection.body)}</>}>
        <Faq items={content.faq} />
      </Section>
    </main>
    <SiteFooter config={config as SiteConfig} />
  </>;
}

export default MethodologyPage;
