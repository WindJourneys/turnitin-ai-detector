import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { CopySection, PageClosing, PageIntro } from "./ContentBits";
import { Points } from "@/components/Layout";
import type { NativeRouteProps } from "@/components/native/registry";
import { uiStringsFor } from "@/lib/ui-strings";

export function RefundPage({ route, content, config }: NativeRouteProps) {
  const ui = uiStringsFor(config.language);
  const action = content.ctas?.[0];
  const lastUpdated = route.lastModified
    ? new Date(`${route.lastModified}T00:00:00Z`).toLocaleDateString(config.language === "en" ? "en-US" : config.language, { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" })
    : "";
  return (
    <>
      <SiteHeader config={config} currentPath="/refund/" />
      <main id="main-content" className="legal-page refund-page">
        <PageIntro title={content.h1} text={content.heroText} action={action} className="refund-intro" />
        {route.lastModified ? (
          <p className="page-updated">Last updated: <time dateTime={route.lastModified}>{lastUpdated}</time></p>
        ) : null}
        <div className="refund-status ss-container"><strong>{ui.refundStatusTitle}</strong><p>{ui.refundStatusBody}</p></div>
        {content.sections.map((section) => (
          <CopySection
            key={section.id}
            section={section}
            band={section.id === "when-we-refund"}
            className={`refund-section refund-${section.id}`}
            aside={section.id === "renewals-and-intro-offer" ? (
              <div className="renewal-example"><span>{ui.renewalExampleLabel}</span><strong>$4.50 → $9</strong><small>{ui.renewalExampleTerms}</small></div>
            ) : undefined}
          >
            {section.id === "how-to-request" ? (
              <Points ordered items={[
                { title: ui.refundStepOneTitle, text: ui.refundStepOneBody },
                { title: ui.refundStepTwoTitle, text: ui.refundStepTwoBody },
                { title: ui.refundStepThreeTitle, text: ui.refundStepThreeBody },
              ]} />
            ) : null}
          </CopySection>
        ))}
        {action ? <PageClosing title={ui.refundClosingTitle} line={ui.refundClosingLine} action={action} /> : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
