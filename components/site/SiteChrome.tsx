"use client";

import type { SiteConfig } from "../../lib/site-config";
import { usePathname } from "next/navigation";
import { SiteEvents } from "../SiteEvents";
import { uiStringsFor } from "../../lib/ui-strings";

type HeaderProps = {
  config: SiteConfig;
  currentPath?: string;
  action?: { label: string; href: string };
};

export function SiteHeader({ config, currentPath = "/", action }: HeaderProps) {
  const s = uiStringsFor(config.language);
  const pathname = usePathname();
  const activePath = pathname ?? currentPath;
  const mainAction = action ?? { label: s.checkDraft, href: "/#tool" };
  const links = config.nav.map((item) => {
    const current = item.href === activePath || (item.href !== "/" && activePath.startsWith(item.href));
    return <a key={item.href} href={item.href} aria-current={current ? "page" : undefined}>{item.label}</a>;
  });
  return (
    <>
      <a className="skip-link" href="#main-content">{s.skipToContent}</a>
      <SiteEvents />
      <header className="site-header">
        <div className="header-inner">
          <a className="brand" href="/" aria-label={config.brandName}>
            <img src={config.brandLogo || "/brand/logo.svg"} alt="" width="40" height="40" />
            <span>{config.brandName}</span>
          </a>
          <nav className="desktop-nav" aria-label={s.primaryNavigation}>{links}</nav>
          <a className="header-action" href={mainAction.href}>{mainAction.label}</a>
          <details className="mobile-menu">
            <summary aria-label={s.menuLabel}><span /><span /><span /><b>{s.menuLabel}</b></summary>
            <nav aria-label={s.mobileNavigation}>{links}<a className="menu-action" href={mainAction.href}>{mainAction.label}</a></nav>
          </details>
        </div>
      </header>
    </>
  );
}

export function SiteFooter({ config }: { config: SiteConfig }) {
  const s = uiStringsFor(config.language);
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div className="footer-brand">
          <a className="brand" href="/"><img src={config.brandLogo || "/brand/logo.svg"} alt="" width="44" height="44" /><span>{config.brandName}</span></a>
          <p>{s.footerPromise}</p>
          <a className="footer-email" href="mailto:support@turnitinaidetector.app">support@turnitinaidetector.app</a>
        </div>
        <div className="footer-groups">
          {(config.footerGroups ?? []).map((group) => (
            <nav key={group.title} aria-label={group.title}>
              <h2>{group.title}</h2>
              <ul>{group.links.map((link) => <li key={link.href}><a href={link.href}>{link.label}</a></li>)}</ul>
            </nav>
          ))}
        </div>
      </div>
      <div className="footer-smallprint">
        <p>{config.footerNote}</p>
        <p>{s.disclaimer}</p>
        <a href="https://shipsite.ai" target="_blank" rel="noreferrer">{s.builtWith} <span>ShipSite</span></a>
      </div>
    </footer>
  );
}
