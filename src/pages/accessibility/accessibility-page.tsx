import '../privacy-policy/privacy-policy.css';
import './accessibility.css';

import type { ReactNode } from 'react';
import type { AccessibilityInline } from 'src/services/accessibility.service';

import { useEffect } from 'react';

import { useHomepage } from 'src/hooks/use-homepage';
import { useAccessibility } from 'src/hooks/use-accessibility';

import { MainLayout } from 'src/layouts/website/main-layout';

import { PageMeta } from 'src/components/website/page-meta';

function Inline({ nodes }: { nodes: AccessibilityInline[] }) {
  return nodes.map((node, index) => {
    if ('url' in node) return <a key={index} href={node.url}><Inline nodes={node.children} /></a>;
    let content: ReactNode = node.text;
    if (node.code) content = <code>{content}</code>;
    if (node.bold) content = <strong>{content}</strong>;
    if (node.italic) content = <em>{content}</em>;
    if (node.underline) content = <u>{content}</u>;
    if (node.strikethrough) content = <s>{content}</s>;
    return <span key={index}>{content}</span>;
  });
}

export default function AccessibilityPage() {
  const { content: homepage, loading } = useHomepage();
  const content = useAccessibility();
  useEffect(() => { window.scrollTo(0, 0); }, []);
  const date = new Date(`${content.lastUpdated}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  });
  return (
    <MainLayout global={homepage.global} loading={loading} colorFlow={false} mainClassName="privacy-page accessibility-page">
      <PageMeta setTitle title={`${content.title} | Capitar Ventures`} description="Read the Capitar Ventures Accessibility Statement and find contact details for accessibility feedback and help." path="/accessibility" />
      <article className="privacy-content accessibility-content" aria-labelledby="accessibility-title">
        <h1 id="accessibility-title">{content.title}</h1>
        <p className="accessibility-updated"><strong>Last updated:</strong> <time dateTime={content.lastUpdated}>{date}</time></p>
        <div className="accessibility-sections">
          {content.introduction.split(/\n\s*\n/).map((paragraph, index) => <p key={index}>{paragraph}</p>)}
          {content.sections.map((section, index) => (
            <section key={index} aria-labelledby={`accessibility-section-${index}`}>
              <h2 id={`accessibility-section-${index}`}>{section.heading}</h2>
              {section.blocks.map((block, i) => {
                if (block.type === 'paragraph') return <p key={i}><Inline nodes={block.children} /></p>;
                const List = block.format === 'ordered' ? 'ol' : 'ul';
                return <List key={i}>{block.children.map((item, j) => <li key={j}><Inline nodes={item.children} /></li>)}</List>;
              })}
            </section>
          ))}
        </div>
      </article>
    </MainLayout>
  );
}
