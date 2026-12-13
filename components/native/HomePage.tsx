import { Faq, Section, Points, Closing, inline } from "../Layout";
import { SiteFooter, SiteHeader } from "../site/SiteChrome";
import DetectorTool from "./DetectorTool";
import { uiStringsFor } from "../../lib/ui-strings";
import type { NativeRouteProps } from "./registry";

function body(section: { title: string; body: string }, lang: string) {
  return <div className="reading-copy"><p>{inline(section.body)}</p></div>;
}

export function HomePage({ content, config }: NativeRouteProps) {
  const lang = config.language;
  const ui = uiStringsFor(lang);
  const [how, ...rest] = content.sections;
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
          <Section key={section.id} id={section.id} title={section.title} band={section.id === "limits"} className={`home-${section.id}`}>
            {body(section, lang)}
            {section.items?.length ? <Points items={section.items.map((item) => ({ title: item.title, text: inline(item.body) }))} /> : null}
            {section.steps?.length ? <Points ordered items={section.steps.map((item) => ({ title: item.title, text: inline(item.body) }))} /> : null}
            {section.id === "what-you-get" ? <div className="report-example"><div className="report-example-head"><span>{ui.sentence} 12</span><strong>{ui.exampleFlagged}</strong></div><mark>{ui.exampleQuote}</mark><p>{ui.exampleReason}</p></div> : null}
          </Section>
        ))}
        {content.faq?.length ? <Section id="faq" title="Questions before you check a draft"><Faq items={content.faq} /></Section> : null}
        <Closing title={ui.homeClosingTitle} line={ui.homeClosingLine} action={<a className="ss-primary" href="#tool">{ui.homeClosingAction}</a>} />
      </main>
      <SiteFooter config={config} />
    </>
  );
}
