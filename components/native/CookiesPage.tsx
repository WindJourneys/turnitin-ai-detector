import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import { CopySection, PageClosing, PageIntro } from "./ContentBits";
import type { NativeRouteProps } from "@/components/native/registry";
import { inline } from "@/components/Layout";
import { uiStringsFor } from "@/lib/ui-strings";

export function CookiesPage({ content, config }: NativeRouteProps) {
  const ui = uiStringsFor(config.language);
  const action = content.ctas?.[0];
  return (
    <>
      <SiteHeader config={config} currentPath="/cookies/" />
      <main id="main-content" className="legal-page cookies-page">
        <PageIntro title={content.h1} text={content.heroText} action={action} className="cookies-intro" />
        <div className="policy-date ss-container"><span>{ui.policyEffective}</span> <time dateTime="2025-01-01">January 1, 2025</time></div>
        {content.sections.map((section) => (
          <CopySection
            key={section.id}
            section={section.id === "essential-cookies" ? { ...section, items: undefined } : section}
            className={`cookie-section cookie-${section.id}`}
            band={section.id === "what-we-do-not-use"}
          >
            {section.id === "essential-cookies" ? (
              <table className="cookie-ledger">
                <thead><tr><th>{ui.cookieName}</th><th>{ui.cookiePurpose}</th><th>{ui.cookieDuration}</th></tr></thead>
                <tbody>
                  <tr><td><code>session</code></td><td>{ui.cookieSession}</td><td>{ui.cookieSessionDuration}</td></tr>
                  <tr><td><code>consent</code></td><td>{ui.cookieConsent}</td><td>{ui.cookieConsentDuration}</td></tr>
                  <tr><td><code>billing</code></td><td>{ui.cookieBilling}</td><td>{ui.cookieBillingDuration}</td></tr>
                </tbody>
              </table>
            ) : null}
          </CopySection>
        ))}
        <section className="cookie-contact ss-section ss-lines" aria-labelledby="cookie-contact-title">
          <div className="ss-container"><h2 id="cookie-contact-title">{ui.cookieContactTitle}</h2><p>{inline(ui.cookieContactBody)}</p></div>
        </section>
        {action ? <PageClosing title={ui.cookiesClosingTitle} line={ui.cookiesClosingLine} action={action} /> : null}
      </main>
      <SiteFooter config={config} />
    </>
  );
}
