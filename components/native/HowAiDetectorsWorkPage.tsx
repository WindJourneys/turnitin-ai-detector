"use client";

import { Fragment, type ReactNode } from "react";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { Faq, Section } from "@/components/Layout";
import content from "@/content/how-ai-detectors-work.json";
import config from "@/lib/site-config.json";
import type { Route, SiteConfig } from "@/lib/site-config";
import { PageIntro, richInline } from "./ContentBits";

/** Render a frozen markdown body block: paragraphs, "> " blockquotes and "- " lists. */
function renderBody(body: string): ReactNode[] {
  return body
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block, index) => {
      const lines = block.split("\n");
      if (lines.every((line) => line.startsWith(">"))) {
        const quoted = lines
          .map((line) => line.replace(/^>\s?/, ""))
          .join("\n")
          .split(/\n{2,}/)
          .map((part) => part.trim())
          .filter(Boolean);
        return (
          <blockquote key={index}>
            {quoted.map((part, partIndex) => (
              <p key={partIndex}>{richInline(part)}</p>
            ))}
          </blockquote>
        );
      }
      if (lines.every((line) => /^-\s+/.test(line))) {
        return (
          <ul key={index}>
            {lines.map((line, lineIndex) => (
              <li key={lineIndex}>{richInline(line.replace(/^-\s+/, ""))}</li>
            ))}
          </ul>
        );
      }
      return <p key={index}>{richInline(block)}</p>;
    });
}

export function HowAiDetectorsWorkPage({ route }: { route: Route }) {
  const faqSection = content.sections.find((section) => section.id === "faq")!;
  const sourcesSection = content.sections.find((section) => section.id === "sources")!;
  const guideSections = content.sections.filter(
    (section) => section.id !== faqSection.id && section.id !== sourcesSection.id,
  );
  const lastUpdated = route.lastModified
    ? new Date(`${route.lastModified}T00:00:00Z`).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" })
    : "";

  return (
    <>
      <SiteHeader config={config as SiteConfig} currentPath="/how-ai-detectors-work/" />
      <main id="main-content" tabIndex={-1} className="methodology-page guide-page">
        <PageIntro title={content.h1} text={content.heroText} action={content.ctas[0]} />
        {route.lastModified ? (
          <p className="page-updated">Last updated: <time dateTime={route.lastModified}>{lastUpdated}</time></p>
        ) : null}
        {guideSections.map((section, index) => (
          <Section key={section.id} id={section.id} title={section.title} band={index % 2 === 1}>
            {renderBody(section.body)}
          </Section>
        ))}
        <Section id={faqSection.id} title={faqSection.title} lead={<>{richInline(faqSection.body)}</>}>
          <Faq items={content.faq} />
        </Section>
        <Section id={sourcesSection.id} title={sourcesSection.title} band>
          {renderBody(sourcesSection.body)}
        </Section>
      </main>
      <SiteFooter config={config as SiteConfig} />
    </>
  );
}

export default HowAiDetectorsWorkPage;
