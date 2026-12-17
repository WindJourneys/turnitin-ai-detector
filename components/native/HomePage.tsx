import { Faq, Section, Points, Closing, cardColumns, inline } from "../Layout";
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
          <Section
            key={section.id}
            id={section.id}
            title={section.title}
            band={section.id === "limitations-and-privacy"}
            className={`home-${section.id}`}
            aside={section.id === "limitations-and-privacy" ? (
              <figure className="home-editorial-figure">
                <img src="/images/local-check-editorial.png" alt="Local draft pre-check: text stays in the browser tab while sentence cues are scored and a TXT report is exported." width={640} height={760} loading="lazy" />
                <figcaption>Your draft stays in this tab from paste to TXT export.</figcaption>
              </figure>
            ) : undefined}
          >
            {body(section, lang)}
            {section.id === "limitations-and-privacy" ? (
              <div className="home-signal-map ss-scroll" role="table" aria-label="What the score reads and how to use it">
                <div role="row" className="home-signal-row home-signal-head"><span role="columnheader">Signal checked locally</span><span role="columnheader">What the report gives back</span></div>
                {section.items?.map((item) => (
                  <div role="row" className="home-signal-row" key={item.title}><span role="cell">{item.title}</span><span role="cell">{inline(item.body)}</span></div>
                ))}
              </div>
            ) : null}
            {section.id !== "limitations-and-privacy" && section.items?.length ? <Points items={section.items.map((item) => ({ title: item.title, text: inline(item.body) }))} /> : null}
            {section.steps?.length ? (
              <div className="ss-set">
                <ol className="home-step-flow ss-cards" data-columns={String(cardColumns(section.steps.length))} data-odd={section.steps.length % 2 === 1 ? "" : undefined} data-lone={section.steps.length > 1 && section.steps.length % cardColumns(section.steps.length) === 1 ? "" : undefined}>
                  {section.steps.map((item, stepIndex) => (
                    <li key={item.title}><span className="home-step-number" aria-hidden="true">{stepIndex + 1}</span><strong>{item.title}</strong><p>{inline(item.body)}</p></li>
                  ))}
                </ol>
              </div>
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
