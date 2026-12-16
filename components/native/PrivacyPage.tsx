import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { CopySection, PageClosing, PageIntro } from "./ContentBits";
import type { NativeRouteProps } from "@/components/native/registry";
import { uiStringsFor } from "@/lib/ui-strings";

export function PrivacyPage({ content, config }: NativeRouteProps) {
  const ui = uiStringsFor(config.language);
  const action = content.ctas?.[0];
  return (
    <>
      <SiteHeader config={config} currentPath="/privacy/" />
      <main id="main-content" className="legal-page privacy-page">
        <PageIntro title={content.h1} text={content.heroText} action={action} className="privacy-intro" />
        <section className="policy-date ss-lines" aria-label={ui.policyEffective}>
          <div className="ss-container"><span>{ui.policyEffective}</span> <time dateTime="2025-01-01">January 1, 2025</time></div>
        </section>
        {content.sections.map((section, index) => (
          <CopySection
            key={section.id}
            section={section}
            band={section.id === "your-files"}
            className={section.id === "your-files" ? "files-policy" : "policy-section"}
            aside={index === 0 ? (
              <div className="local-flow" role="img" aria-label={ui.localFlowLabel}>
                <span>{ui.localFlowDraft}</span><span>{ui.localFlowChecks}</span><span>{ui.localFlowResult}</span>
              </div>
            ) : section.id === "paid-accounts-and-files" ? (
              <div className="privacy-summary">
                <strong>{ui.privacyPaidAsideTitle}</strong>
                <dl className="privacy-facts">
                  <div><dt>{ui.privacyPaidAccountLabel}</dt><dd>{ui.privacyPaidAccount}</dd></div>
                  <div><dt>{ui.privacyPaidUsageLabel}</dt><dd>{ui.privacyPaidUsage}</dd></div>
                  <div><dt>{ui.privacyPaidFilesLabel}</dt><dd>{ui.privacyPaidFiles}</dd></div>
                  <div><dt>{ui.privacyPaidCardLabel}</dt><dd>{ui.privacyPaidCard}</dd></div>
                </dl>
              </div>
            ) : section.id === "cookies-and-sharing" ? (
              <div className="privacy-summary">
                <strong>{ui.privacySharingAsideTitle}</strong>
                <ul>
                  <li>{ui.privacySharingLocal}</li>
                  <li>{ui.privacySharingCookies}</li>
                  <li>{ui.privacySharingLogs}</li>
                  <li>{ui.privacySharingSale}</li>
                </ul>
              </div>
            ) : section.id === "your-choices" ? (
              <div className="privacy-summary">
                <strong>{ui.privacyChoicesAsideTitle}</strong>
                <ul>
                  <li>{ui.privacyChoicesRequest}</li>
                  <li>{ui.privacyChoicesVerify}</li>
                  <li>{ui.privacyChoicesCancel}</li>
                  <li>{ui.privacyChoicesUpdates}</li>
                </ul>
              </div>
            ) : undefined}
          />
        ))}
        {action ? <PageClosing title={ui.privacyClosingTitle} line={ui.privacyClosingLine} action={action} /> : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
