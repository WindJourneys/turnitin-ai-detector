"use client";

import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { Faq, PlanCard, Plans, Section } from "@/components/Layout";
import content from "@/content/pricing.json";
import config from "@/lib/site-config.json";
import type { SiteConfig } from "@/lib/site-config";
import { uiStringsFor } from "@/lib/ui-strings";
import { PageIntro } from "./ContentBits";

type Table = { caption: string; columns: string[]; rows: Array<{ cells: string[] }> };

const FREE_FEATURES = ["20–2,500 words per check", "Score and sentence reasons", "TXT summary download"];
const PRO_FEATURES = ["Up to 30,000 words per check", "Word and PDF imports planned", "PDF reports planned"];
const PRO_YEARLY_FEATURES = ["Same Pro checks up to 30,000 words", "Word and PDF imports (planned)", "PDF reports (planned)"];
const STUDIO_FEATURES = ["Up to 100,000 words per check", "Batches up to 50 files planned", "Priority support planned"];
const STUDIO_YEARLY_FEATURES = ["Same Studio checks up to 100,000 words", "Batches up to 50 files (planned)", "Priority support (planned)"];

export function PricingPage() {
  const ui = uiStringsFor("en");
  const plans = content.sections.find((section) => section.id === "plans")!;
  const comparison = content.sections.find((section) => section.id === "comparison")!;
  const faqIntro = content.sections.find((section) => section.id === "faq")!;
  const turnitinCost = content.sections.find((section) => section.id === "turnitin-cost")!;
  const table = comparison.table as Table;
  const billingFaq = content.faq?.slice(0, 4) ?? [];
  const turnitinCostFaq = content.faq?.slice(4) ?? [];
  const comingSoon = (
    <span className="plan-coming" role="status" aria-label={ui.salesPaused}>{ui.comingSoon}</span>
  );

  return <>
    <SiteHeader config={config as SiteConfig} currentPath="/pricing/" />
    <main id="main-content" tabIndex={-1} className="pricing-page">
      <PageIntro title={content.h1} text={content.heroText} action={content.ctas[0]} />
      <Section id={plans.id} title={plans.title} lead={plans.body}>
        <Plans periods={{ month: ui.planMonthly, year: ui.planYearly }} defaultPeriod="month">
          <PlanCard
            name="Free"
            price="$0"
            period={ui.planForever}
            features={FREE_FEATURES}
            action={<a className="ss-primary" href="/#tool">{ui.planStartFree}</a>}
          />
          <PlanCard
            billing="month"
            featured
            name="Pro"
            price="$4.50"
            period={ui.planFirstMonth}
            terms={ui.planProMonthlyTerms}
            features={PRO_FEATURES}
            action={comingSoon}
          />
          <PlanCard
            billing="month"
            name="Studio"
            price="$19"
            period="/month"
            terms={ui.planPlannedMonthly}
            features={STUDIO_FEATURES}
            action={comingSoon}
          />
          <PlanCard
            billing="year"
            featured
            name="Pro"
            price="$7.50"
            period="/month"
            terms={ui.planProYearlyTerms}
            features={PRO_YEARLY_FEATURES}
            action={comingSoon}
          />
          <PlanCard
            billing="year"
            name="Studio"
            price="$15.83"
            period="/month"
            terms={ui.planStudioYearlyTerms}
            features={STUDIO_YEARLY_FEATURES}
            action={comingSoon}
          />
        </Plans>
      </Section>
      <Section id={comparison.id} title={comparison.title} lead={comparison.body} band>
        <div role="group" className="ss-scroll" tabIndex={0} aria-label={table.caption}>
          <table>
            <caption>{table.caption}</caption>
            <thead><tr>{table.columns.map((column) => <th scope="col" key={column}>{column}</th>)}</tr></thead>
            <tbody>{table.rows.map((row, index) => <tr key={index}>{row.cells.map((cell, cellIndex) => cellIndex === 0 ? <th scope="row" key={cellIndex}>{cell}</th> : <td key={cellIndex}>{cell}</td>)}</tr>)}</tbody>
          </table>
        </div>
      </Section>
      <Section id={turnitinCost.id} title={turnitinCost.title} lead={turnitinCost.body} band>
        <Faq items={turnitinCostFaq} />
      </Section>
      <Section id={faqIntro.id} title={faqIntro.title} lead={faqIntro.body}>
        <Faq items={billingFaq} />
      </Section>
    </main>
    <SiteFooter config={config as SiteConfig} />
  </>;
}

export default PricingPage;
