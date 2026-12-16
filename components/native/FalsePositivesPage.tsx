"use client";

import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import content from "@/content/turnitin-false-positives.json";
import config from "@/lib/site-config.json";
import type { SiteConfig } from "@/lib/site-config";
import { CopySection, PageIntro } from "./ContentBits";

export function FalsePositivesPage() {
  return <>
    <SiteHeader config={config as SiteConfig} currentPath="/turnitin-false-positives/" />
    <main id="main-content" tabIndex={-1} className="methodology-page false-positives-page">
      <PageIntro title={content.h1} text={content.heroText} action={content.ctas[0]} />
      {content.sections.map((section, index) => (
        <CopySection key={section.id} section={section} band={index % 2 === 1} />
      ))}
    </main>
    <SiteFooter config={config as SiteConfig} />
  </>;
}

export default FalsePositivesPage;
