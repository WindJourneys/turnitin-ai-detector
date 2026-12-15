"use client";

import { useState } from "react";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { Faq, PlanCard, Section } from "@/components/Layout";
import content from "@/content/pricing.json";
import { uiStringsFor } from "@/lib/ui-strings";

type Period = "monthly" | "yearly";
type Plan = { id: string; name: string; price: string; unit: string; features: string[]; recommended?: boolean; intro?: string; terms?: string; available: boolean };
type Table = { caption: string; columns: string[]; rows: Array<{ cells: string[] }> };

const monthly: Plan[] = [
  { id: "free", name: "Free", price: "$0", unit: "forever", features: ["20–2,500 words per check", "Score and sentence reasons", "TXT summary download"], available: true },
  { id: "pro", name: "Pro", price: "$4.50", unit: "first month", intro: "then $9/month", terms: "New customers only · planned monthly price", recommended: true, features: ["Up to 30,000 words per check", "Word and PDF imports planned", "PDF reports planned"], available: false },
  { id: "studio", name: "Studio", price: "$19", unit: "/month", terms: "Planned monthly price", features: ["Up to 100,000 words per check", "Batches up to 50 files planned", "Priority support planned"], available: false },
];
const yearly: Plan[] = [
  { id: "free", name: "Free", price: "$0", unit: "forever", features: ["20–2,500 words per check", "Score and sentence reasons", "TXT summary download"], available: true },
  { id: "pro", name: "Pro", price: "$7.50", unit: "/month", intro: "$90 billed yearly · save 17%", terms: "Planned annual price", recommended: true, features: ["Up to 30,000 words per check", "Word and PDF imports planned", "PDF reports planned"], available: false },
  { id: "studio", name: "Studio", price: "$15.83", unit: "/month", intro: "$190 billed yearly · save 17%", terms: "Planned annual price", features: ["Up to 100,000 words per check", "Batches up to 50 files planned", "Priority support planned"], available: false },
];

export default function PricingPage() {
  const ui = uiStringsFor("en");
  const [period, setPeriod] = useState<Period>("monthly");
  const plans = content.sections.find((section) => section.id === "plans")!;
  const comparison = content.sections.find((section) => section.id === "comparison")!;
  const faqIntro = content.sections.find((section) => section.id === "faq")!;
  const table = comparison.table as Table;

  const renderPlans = (which: Period, items: Plan[]) => (
    <div className="plan-grid" data-period={which} hidden={period !== which}>
      {items.map((plan) => <PlanCard
        key={`${which}-${plan.id}`}
        name={plan.name}
        price={plan.price}
        unit={plan.unit}
        features={plan.features}
        recommended={plan.recommended}
        action={plan.available
          ? <a className="ss-primary" href="/#tool">{ui.planStartFree}</a>
          : <span role="group" className="ss-primary plan-coming" aria-label={`${plan.name}: ${ui.comingSoon}`}>{ui.comingSoon}</span>}
      >
        <div className="plan-price-detail">
          {plan.intro ? <p>{plan.intro}</p> : null}
          {plan.terms ? <p className="plan-terms">{plan.terms}</p> : null}
          {!plan.available ? <p className="plan-paused">{ui.salesPaused}</p> : null}
        </div>
      </PlanCard>)}
    </div>
  );

  return <>
    <SiteHeader current="/pricing/" />
    <main id="main-content" tabIndex={-1} className="ss-page-shell">
      <section className="ss-page-hero">
        <p className="page-kicker">{ui.pagePricing}</p>
        <h1>{content.h1}</h1>
        <p className="page-lede">{renderCopy(content.heroText)}</p>
        <a className="ss-primary" href={content.ctas[0].href}>{content.ctas[0].label}</a>
      </section>
      <Section id={plans.id} title={plans.title} lead={plans.body}>
        <div className="period-toggle" role="group" aria-label={ui.planBillingPeriod}>
          <button type="button" className="ss-secondary" aria-pressed={period === "monthly"} onClick={() => setPeriod("monthly")}>{ui.planMonthly}</button>
          <button type="button" className="ss-secondary" aria-pressed={period === "yearly"} onClick={() => setPeriod("yearly")}>{ui.planYearly}</button>
        </div>
        {renderPlans("monthly", monthly)}
        {renderPlans("yearly", yearly)}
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
      <Section id={faqIntro.id} title={faqIntro.title} lead={faqIntro.body}>
        <Faq items={content.faq} />
      </Section>
    </main>
    <SiteFooter />
  </>;
}


function renderCopy(value: string) {
  const text = String(value ?? "");
  const chunks = text.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)\s]+\))/g);
  return chunks.map((chunk, index) => {
    const bold = /^\*\*([^*]+)\*\*$/.exec(chunk);
    if (bold) return <strong key={index}>{bold[1]}</strong>;
    const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(chunk);
    if (!link) return chunk;
    const label = link[1];
    const href = link[2];
    if (href.startsWith("https://")) {
      return <a key={index} href={href} data-prose-link="" rel="nofollow noopener" target="_blank">{label}</a>;
    }
    return <a key={index} href={href} data-prose-link="">{label}</a>;
  });
}
