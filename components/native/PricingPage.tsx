import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { PageClosing, PageIntro } from "./ContentBits";
import { Faq, PlanCard, Plans, Section, inline } from "@/components/Layout";
import type { NativeRouteProps } from "@/components/native/registry";
import { uiStringsFor } from "@/lib/ui-strings";

const PLAN = {
  free: { name: "Free", price: "$0", period: "", terms: "No account needed for a first local check.", features: ["5 checks per month", "2,500 words per check", "Sentence highlights and revision reasons", "Paste text only"] },
  pro: { name: "Pro", price: "$9", period: "/ month", terms: "$4.50 first month for new customers; then $9/month. Or $90 yearly.", features: ["50 checks per month", "30,000 words per check", "30 PDF or Word uploads per month", "30 PDF reports per month", "Batches up to 5 files"] },
  pro_yearly: { name: "Pro yearly", price: "$7.50", period: "/ month", terms: "Billed $90 yearly. Save 17% against monthly billing.", features: ["Every Pro feature", "50 checks per month", "30,000 words per check", "30 PDF reports per month"] },
  studio: { name: "Studio", price: "$19", period: "/ month", terms: "Or $190 yearly. Cancel anytime.", features: ["200 checks per month", "100,000 words per check", "200 PDF or Word uploads per month", "Batches up to 50 files", "Priority email support"] },
  studio_yearly: { name: "Studio yearly", price: "$15.83", period: "/ month", terms: "Billed $190 yearly. Save 17% against monthly billing.", features: ["Every Studio feature", "200 checks per month", "100,000 words per check", "200 PDF reports per month"] },
} as const;

function Plan({ id, comingSoon, featured = false }: { id: keyof typeof PLAN; comingSoon: string; featured?: boolean }) {
  const plan = PLAN[id];
  const paid = id !== "free";
  return <PlanCard name={plan.name} price={plan.price} period={plan.period} terms={plan.terms} features={plan.features} featured={featured} action={paid ? <span className="ss-plan-terms">{comingSoon}</span> : <a href="/#tool">Start free check</a>} />;
}

export function PricingPage({ content, config }: NativeRouteProps) {
  const ui = uiStringsFor(config.language);
  const [plans, comparison, faq] = content.sections;
  return <><SiteHeader config={config} currentPath="/pricing/" /><main id="main-content" className="pricing-page">
    <PageIntro title={content.h1} text={content.heroText} action={content.ctas?.[0]} className="pricing-intro" />
    <Section id={plans.id} title={plans.title} className="pricing-plans"><p>{inline(plans.body)}</p>
      <Plans periods={{ month: ui.billingMonthly, year: ui.billingAnnual }} defaultPeriod="month">
        <Plan id="free" comingSoon={ui.comingSoon} />
        <Plan id="pro" comingSoon={ui.comingSoon} featured />
        <Plan id="pro_yearly" comingSoon={ui.comingSoon} />
        <Plan id="studio" comingSoon={ui.comingSoon} />
        <Plan id="studio_yearly" comingSoon={ui.comingSoon} />
      </Plans>
    </Section>
    {comparison.table ? <Section id={comparison.id} title={comparison.title} band><p>{inline(comparison.body)}</p><p className="checked-date">Last checked <time dateTime={comparison.table.lastCheckedAt}>{comparison.table.lastCheckedAt}</time></p><div className="ss-scroll"><table><caption>{comparison.table.caption}</caption><thead><tr>{comparison.table.columns.map((cell) => <th key={cell} scope="col">{cell}</th>)}</tr></thead><tbody>{comparison.table.rows.map((row, index) => <tr key={index}>{row.cells.map((cell, cellIndex) => cellIndex === 0 ? <th key={cellIndex} scope="row">{cell}</th> : <td key={cellIndex}>{cell}</td>)}</tr>)}</tbody></table></div></Section> : null}
    <Section id={faq.id} title={faq.title}><p>{inline(faq.body)}</p>{content.faq ? <Faq items={content.faq} /> : null}</Section>
    <PageClosing title={ui.pricingClosingTitle} line={ui.pricingClosingLine} action={{ label: ui.startFreeCheck, href: "/#tool" }} />
  </main><SiteFooter config={config} /></>;
}
