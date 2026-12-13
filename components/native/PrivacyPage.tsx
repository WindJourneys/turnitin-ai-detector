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
        <div className="policy-date ss-container"><span>{ui.policyEffective}</span> <time dateTime="2025-01-01">January 1, 2025</time></div>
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
            ) : undefined}
          />
        ))}
        {action ? <PageClosing title={ui.privacyClosingTitle} line={ui.privacyClosingLine} action={action} /> : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
