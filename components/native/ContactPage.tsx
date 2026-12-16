import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { ContactForm } from "./ContactForm";
import { CopySection, PageClosing, PageIntro } from "./ContentBits";
import { Section, Points } from "@/components/Layout";
import type { NativeRouteProps } from "@/components/native/registry";
import { uiStringsFor } from "@/lib/ui-strings";

export function ContactPage({ route, content, config }: NativeRouteProps) {
  const ui = uiStringsFor(config.language);
  const action = content.ctas?.[0];
  const lastUpdated = route.lastModified
    ? new Date(`${route.lastModified}T00:00:00Z`).toLocaleDateString(config.language === "en" ? "en-US" : config.language, { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" })
    : "";
  return (
    <>
      <SiteHeader config={config} currentPath="/contact/" />
      <main id="main-content" className="contact-page">
        <PageIntro title={content.h1} text={content.heroText} className="contact-intro" />
        {route.lastModified ? (
          <p className="page-updated">Last updated: <time dateTime={route.lastModified}>{lastUpdated}</time></p>
        ) : null}
        <section className="contact-workspace ss-lines" aria-labelledby="contact-form-title">
          <div className="ss-container contact-grid">
            <div className="contact-form-wrap">
              <h2 id="contact-form-title">{ui.contactFormTitle}</h2>
              <p>{ui.contactFormIntro}</p>
              <ContactForm language={config.language} />
            </div>
            <aside className="contact-direct">
              <span>{ui.contactEmailEyebrow}</span>
              <a href="mailto:hello@turnitinaidetector.app">hello@turnitinaidetector.app</a>
              <p>{content.description}</p>
              <a className="quiet-link" href="#what-to-include">{ui.contactChecklistLink}</a>
            </aside>
          </div>
        </section>
        {content.sections.map((section, index) => index === 0 ? (
          <CopySection key={section.id} section={section} band className="contact-topics" />
        ) : (
          <CopySection key={section.id} section={section} className={`contact-section contact-${section.id}`} />
        ))}
        <Section title={ui.contactPrivacyTitle} className="contact-privacy-note">
          <p>{ui.contactPrivacyBody}</p>
          <Points items={[{ text: ui.contactPrivacyPoint }]} />
        </Section>
        {action ? <PageClosing title={ui.contactClosingTitle} line={ui.contactClosingLine} action={action} /> : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
