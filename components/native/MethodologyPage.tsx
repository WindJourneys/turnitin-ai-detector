"use client";

import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { Faq, Section } from "@/components/Layout";
import content from "@/content/methodology.json";
import config from "@/lib/site-config.json";
import type { SiteConfig } from "@/lib/site-config";
import { CopySection, PageIntro, richInline } from "./ContentBits";

export function MethodologyPage() {
  const faqSection = content.sections.find((section) => section.id === "faq")!;
  const guideSections = content.sections.filter((section) => section.id !== faqSection.id);

  return <>
    <SiteHeader config={config as SiteConfig} currentPath="/methodology/" />
    <main id="main-content" tabIndex={-1} className="methodology-page">
      <PageIntro title={content.h1} text={content.heroText} action={content.ctas[0]} />
      {guideSections.map((section, index) => (
        <CopySection key={section.id} section={section} band={index % 2 === 1} />
      ))}
      <Section id={faqSection.id} title={faqSection.title} lead={<>{richInline(faqSection.body)}</>}>
        <Faq items={content.faq} />
      </Section>
    </main>
    <SiteFooter config={config as SiteConfig} />
  </>;
}

export default MethodologyPage;
