"use client";

import type { ReactNode } from "react";
import { Faq, Points, Section } from "@/components/Layout";
import { siteConfig } from "@/lib/site-config";
import { SiteFooter, SiteHeader } from "@/components/site/SiteChrome";
import content from "@/content/ai-detector-comparison.json";
import type { PageSection } from "@/lib/content";
import { CopySection, PageIntro, richInline } from "./ContentBits";

/** Renders a section body whose markdown blocks include a pipe table and blockquotes. */
function MarkdownBlocks({ text, tableLabel }: { text: string; tableLabel: string }) {
  const nodes: ReactNode[] = [];
  text.split(/\n\s*\n/).map((part) => part.trim()).filter(Boolean).forEach((block, index) => {
    const lines = block.split("\n").map((line) => line.trim()).filter(Boolean);
    if (lines.length >= 2 && lines.every((line) => line.startsWith("|") && line.endsWith("|"))) {
      const rows = lines.filter((line) => !/^\|(?:\s*:?-+:?\s*\|)+$/.test(line));
      const cells = (row: string) => row.slice(1, -1).split("|").map((cell) => cell.trim());
      const [head, ...bodyRows] = rows;
      nodes.push(
        <div key={index} className="ss-scroll comparison-table" role="region" tabIndex={0} aria-label={tableLabel}>
          <table>
            <thead>
              <tr>{cells(head).map((cell, cellIndex) => <th scope="col" key={cellIndex}>{richInline(cell)}</th>)}</tr>
            </thead>
            <tbody>
              {bodyRows.map((row, rowIndex) => (
                <tr key={rowIndex}>
                  {cells(row).map((cell, cellIndex) => cellIndex === 0
                    ? <th scope="row" key={cellIndex}>{richInline(cell)}</th>
                    : <td key={cellIndex}>{richInline(cell)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>,
      );
    } else if (block.startsWith(">")) {
      nodes.push(<blockquote key={index}><p>{richInline(lines.map((line) => line.replace(/^>\s?/, "")).join(" "))}</p></blockquote>);
    } else {
      nodes.push(<p key={index}>{richInline(lines.join(" "))}</p>);
    }
  });
  return <>{nodes}</>;
}

export function AiDetectorComparisonPage() {
  return (
    <>
      <SiteHeader config={siteConfig} currentPath="/ai-detector-comparison/" />
      <main id="main-content" tabIndex={-1} className="methodology-page comparison-page">
        <PageIntro title={content.h1} text={content.heroText} action={content.ctas[0]} />
        {content.sections.map((rawSection) => {
          const section = rawSection as PageSection;
          if (section.id === "comparison") {
            return (
              <Section key={section.id} id={section.id} title={section.title}>
                <MarkdownBlocks text={section.body} tableLabel={`${section.title} comparison table`} />
              </Section>
            );
          }
          if (section.id === "reproducible-sample") {
            return (
              <Section key={section.id} id={section.id} title={section.title} band>
                <MarkdownBlocks text={section.body} tableLabel={section.title} />
              </Section>
            );
          }
          if (section.id === "choose") {
            return (
              <Section key={section.id} id={section.id} title={section.title} band>
                <div className="comparison-split">
                  <p>{richInline(section.body)}</p>
                  {section.items ? <Points items={section.items.map((item) => ({ title: item.title, text: richInline(item.body) }))} /> : null}
                </div>
              </Section>
            );
          }
          if (section.id === "faq") {
            return (
              <Section key={section.id} id={section.id} title={section.title} lead={<>{richInline(section.body)}</>}>
                <Faq items={content.faq} />
              </Section>
            );
          }
          return <CopySection key={section.id} section={section} />;
        })}
      </main>
      <SiteFooter config={siteConfig} />
    </>
  );
}

export default AiDetectorComparisonPage;
