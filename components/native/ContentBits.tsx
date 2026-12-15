import { Closing, Points, Section, inline } from "@/components/Layout";
import type { PageSection } from "@/lib/content";

export function PageIntro({ title, text, action, className = "" }: {
  title: string;
  text: string;
  action?: { label: string; href: string };
  className?: string;
}) {
  return (
    <section className={`page-intro ss-lines ${className}`}>
      <div className="ss-container page-intro-grid">
        <h1>{title}</h1>
        <div className="page-intro-copy">
          <p>{text}</p>
          {action ? <a className="ss-primary page-intro-action" href={action.href}>{action.label}</a> : null}
        </div>
      </div>
    </section>
  );
}

export function CopySection({ section, band = false, className = "", aside, children }: {
  section: PageSection;
  band?: boolean;
  className?: string;
  aside?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <Section id={section.id} title={section.title} band={band} className={className} aside={aside}>
      <p>{inline(section.body)}</p>
      {children}
      {section.items?.length ? (
        <Points items={section.items.map((item) => ({ title: item.title, text: inline(item.body) }))} />
      ) : null}
      {section.steps?.length ? (
        <Points ordered items={section.steps.map((item) => ({ title: item.title, text: inline(item.body) }))} />
      ) : null}
    </Section>
  );
}

export function PageClosing({ title, line, action }: {
  title: string;
  line: string;
  action: { label: string; href: string };
}) {
  return (
    <Closing title={title} line={line} action={<a className="ss-primary" href={action.href}>{action.label}</a>} />
  );
}
