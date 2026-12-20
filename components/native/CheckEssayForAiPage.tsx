"use client";

import { Faq, Section } from "@/components/Layout";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import content from "@/content/check-essay-for-ai.json";
import config from "@/lib/site-config.json";
import type { SiteConfig } from "@/lib/site-config";
import { CopySection, PageIntro } from "./ContentBits";
import DetectorTool from "./DetectorTool";

export function CheckEssayForAiPage() {
  return <>
    <SiteHeader config={config as SiteConfig} currentPath="/check-essay-for-ai/" />
    <main id="main-content" tabIndex={-1} className="methodology-page essay-ai-page">
      <PageIntro title={content.h1} text={content.heroText} />
      {content.sections.map((section, index) => (
        <CopySection key={section.id} section={section} band={index % 2 === 1}>
          {section.id === "essay-check" ? <DetectorTool /> : null}
        </CopySection>
      ))}
      <Section title="Common questions about checking an essay for AI" band>
        <Faq items={content.faq} />
      </Section>
    </main>
    <SiteFooter config={config as SiteConfig} />
  </>;
}

export default CheckEssayForAiPage;
