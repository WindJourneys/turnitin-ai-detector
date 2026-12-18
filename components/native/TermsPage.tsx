import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { CopySection, PageClosing, PageIntro } from "./ContentBits";
import type { NativeRouteProps } from "@/components/native/registry";
import { uiStringsFor } from "@/lib/ui-strings";

export function TermsPage({ content, config }: NativeRouteProps) {
  const ui = uiStringsFor(config.language);
  const action = content.ctas?.[0];
  return (
    <>
      <SiteHeader config={config} currentPath="/terms/" />
      <main id="main-content" className="legal-page terms-page">
        <PageIntro title={content.h1} text={content.heroText} action={action} className="terms-intro" />
        <div className="policy-date ss-container"><span>{ui.policyEffective}</span> <time dateTime="2025-01-01">January 1, 2025</time></div>
        <div className="terms-layout">
          {content.sections.map((section) => (
            <CopySection
              key={section.id}
              section={section}
              band={section.id === "acceptable-use"}
              className={`terms-section terms-${section.id}`}
            >
              {section.id === "score-limits" ? (
                <dl className="score-legend">
                  <div><dt>0–24</dt><dd>{ui.scoreFew}</dd></div>
                  <div><dt>25–59</dt><dd>{ui.scoreSeveral}</dd></div>
                  <div><dt>60–100</dt><dd>{ui.scoreMany}</dd></div>
                </dl>
              ) : null}
            </CopySection>
          ))}
        </div>
        {action ? <PageClosing title={ui.termsClosingTitle} line={ui.termsClosingLine} action={action} /> : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
