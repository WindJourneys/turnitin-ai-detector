"use client";

import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { Faq, Points, Section } from "@/components/Layout";
import content from "@/content/methodology.json";
import config from "@/lib/site-config.json";
import type { Route, SiteConfig } from "@/lib/site-config";
import { CopySection, PageIntro, richInline } from "./ContentBits";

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
        if (section.id === "limits") {
          const [intro, ...rest] = section.body.split(/(?<=\.)\s+/);
          const bullets = rest.slice(0, 2);
          const outro = rest.slice(2).join(" ");
          return (
            <Section key={section.id} id={section.id} title={section.title} band={index % 2 === 1}>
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
        return <CopySection key={section.id} section={section} band={index % 2 === 1} />;
      })}
      <Section id={faqSection.id} title={faqSection.title} lead={<>{richInline(faqSection.body)}</>}>
        <Faq items={content.faq} />
      </Section>
    </main>
    <SiteFooter config={config as SiteConfig} />
  </>;
}

export default MethodologyPage;
