import { Fragment, type ReactNode } from "react";
import { Closing, Points, Section, inline } from "@/components/Layout";
import type { PageSection } from "@/lib/content";

/** Renders frozen inline **bold** and *emphasis* copy without leaking raw asterisks. */
export function richInline(value: string): ReactNode[] {
  const linked = inline(value);
  const parts = Array.isArray(linked) ? linked : [linked];
  return parts.flatMap((part, partIndex) => {
    if (typeof part !== "string") return [part];
    const nodes: ReactNode[] = [];
    const boldPattern = /\*\*([^*]+)\*\*/g;
    let cursor = 0;
    let match: RegExpExecArray | null;
    const pushEmphasis = (chunk: string, key: string) => {
      const pieces = chunk.split(/(\*[^*\n]+\*)/g);
      pieces.forEach((piece, pieceIndex) => {
        if (!piece) return;
        if (piece.length > 2 && piece.startsWith("*") && piece.endsWith("*")) {
          nodes.push(<em key={`${key}-e${pieceIndex}`}>{piece.slice(1, -1)}</em>);
        } else {
          nodes.push(<Fragment key={`${key}-t${pieceIndex}`}>{piece}</Fragment>);
        }
      });
    };
    while ((match = boldPattern.exec(part))) {
      if (match.index > cursor) pushEmphasis(part.slice(cursor, match.index), `p${partIndex}-${cursor}`);
      nodes.push(<strong key={`b${partIndex}-${match.index}`}>{match[1]}</strong>);
      cursor = match.index + match[0].length;
    }
    if (cursor < part.length) pushEmphasis(part.slice(cursor), `p${partIndex}-${cursor}`);
    return nodes;
  });
}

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
      <p>{richInline(section.body)}</p>
      {children}
      {section.items?.length ? (
        <Points items={section.items.map((item) => ({ title: item.title, text: richInline(item.body) }))} />
      ) : null}
      {section.steps?.length ? (
        <Points ordered items={section.steps.map((item) => ({ title: item.title, text: richInline(item.body) }))} />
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
