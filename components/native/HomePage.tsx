import { Faq, Section, Points, Closing, inline } from "../Layout";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import DetectorTool from "./DetectorTool";
import { uiStringsFor } from "../../lib/ui-strings";
import type { NativeRouteProps } from "./registry";

function body(section: { title: string; body: string }, lang: string) {
  return <div className="reading-copy"><p>{inline(section.body)}</p></div>;
}

export function HomePage({ route, content, config }: NativeRouteProps) {
  const lang = config.language;
  const ui = uiStringsFor(lang);
  const [how, ...rest] = content.sections;
  const lastUpdated = route.lastModified
    ? new Date(`${route.lastModified}T00:00:00Z`).toLocaleDateString(lang === "en" ? "en-US" : lang, { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" })
    : "";
  return (
    <>
      <SiteHeader config={config} currentPath="/" />
      <main id="main-content">
        <section className="hero-review ss-lines" aria-labelledby="home-title">
          <div className="ss-container">
            <h1 id="home-title">{content.h1}</h1>
            <DetectorTool language={lang} />
          </div>
        </section>
        <Section id="how-it-works" title={how.title}>
          {body(how, lang)}
          {how.items?.length ? <Points items={how.items.map((item) => ({ title: item.title, text: inline(item.body) }))} /> : null}
        </Section>
        {rest.map((section) => (
          <Section key={section.id} id={section.id} title={section.title} band={section.id === "limitations-and-privacy"} className={`home-${section.id}`}>
            {body(section, lang)}
            {section.id === "limitations-and-privacy" ? (
              <div className="home-score-grid">
                <figure className="home-score-figure">
                  <figcaption>How the 0–100 score bands read</figcaption>
                  <ol className="home-score-bands">
                    <li data-band="low"><span>0–24</span> Fewer formulaic patterns</li>
                    <li data-band="mixed"><span>25–49</span> Mixed writing patterns</li>
                    <li data-band="high"><span>50–74</span> Several formulaic patterns</li>
                    <li data-band="very-high"><span>75–100</span> Many formulaic patterns</li>
                  </ol>
                  <div role="group" className="home-cue-weights" aria-label="Score weights: transitions 30, repeated openings 25, even rhythm 25, word reuse 20">
                    <span style={{ flexGrow: 30 }}>Transitions 30</span>
                    <span style={{ flexGrow: 25 }}>Openings 25</span>
                    <span style={{ flexGrow: 25 }}>Rhythm 25</span>
                    <span style={{ flexGrow: 20 }}>Reuse 20</span>
                  </div>
                </figure>
                {section.items?.length ? (
                  <div className="home-signal-table ss-scroll">
                    <table>
                      <thead><tr><th scope="col">Signal checked locally</th><th scope="col">What the report gives back</th></tr></thead>
                      <tbody>
                        {section.items.map((item) => (
                          <tr key={item.title}><th scope="row">{item.title}</th><td>{inline(item.body)}</td></tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : null}
              </div>
            ) : null}
            {section.id !== "limitations-and-privacy" && section.items?.length ? <Points items={section.items.map((item) => ({ title: item.title, text: inline(item.body) }))} /> : null}
            {section.steps?.length ? (
              <ol className="home-step-flow">
                {section.steps.map((item, stepIndex) => (
                  <li key={item.title}><span className="home-step-number" aria-hidden="true">{stepIndex + 1}</span><div><strong>{item.title}</strong><p>{inline(item.body)}</p></div></li>
                ))}
              </ol>
            ) : null}
            {section.id === "what-you-get" ? <div className="report-example"><div className="report-example-head"><span>{ui.sentence} 12</span><strong>{ui.exampleFlagged}</strong></div><mark>{ui.exampleQuote}</mark><p>{ui.exampleReason}</p></div> : null}
          </Section>
        ))}
        {lastUpdated ? <p className="page-updated"><time dateTime={route.lastModified}>Last updated: {lastUpdated}</time></p> : null}
        {content.faq?.length ? <Section id="faq" title="Questions before you check a draft"><Faq items={content.faq} /></Section> : null}
        <Closing title={ui.homeClosingTitle} line={ui.homeClosingLine} action={<a className="ss-primary" href="#tool">{ui.homeClosingAction}</a>} />
      </main>
      <SiteFooter config={config} />
    </>
  );
}
