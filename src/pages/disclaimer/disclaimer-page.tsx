import '../privacy-policy/privacy-policy.css';
import './disclaimer.css';

import { useEffect } from 'react';
import { Link } from 'react-router-dom';

import { useHomepage } from 'src/hooks/use-homepage';
import { useDisclaimer } from 'src/hooks/use-disclaimer';

import { MainLayout } from 'src/layouts/website/main-layout';

import { PageMeta } from 'src/components/website/page-meta';

function LegalText({ text }: { text: string }) {
  return text.split(/([\w.+-]+@[\w.-]+\.[a-z]{2,}|Regulatory Disclosures page|"(?:Website|Capitar|we|us|our)")/gi).map((part, index) => {
    if (/^[\w.+-]+@[\w.-]+\.[a-z]{2,}$/i.test(part)) return <a key={index} href={`mailto:${part}`}>{part}</a>;
    if (/^Regulatory Disclosures page$/i.test(part)) return <Link key={index} to="/regulatory-disclosures">{part}</Link>;
    if (/^"(?:Website|Capitar|we|us|our)"$/.test(part)) return <strong key={index}>{part}</strong>;
    return part;
  });
}

export default function DisclaimerPage() {
  const { content: homepage, loading } = useHomepage();
  const content = useDisclaimer();
  useEffect(() => { window.scrollTo(0, 0); }, []);
  const date = new Date(`${content.lastUpdated}T00:00:00Z`).toLocaleDateString('en-GB', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC',
  });
  return (
    <MainLayout global={homepage.global} loading={loading} colorFlow={false} mainClassName="privacy-page disclaimer-page">
      <PageMeta setTitle title={`${content.title} | Capitar Ventures`} description="Read the Capitar Ventures website Disclaimer." path="/disclaimer" />
      <article className="privacy-content disclaimer-content" aria-labelledby="disclaimer-title">
        <h1 id="disclaimer-title">{content.title}</h1>
        <p className="disclaimer-updated"><strong>Last updated:</strong> <time dateTime={content.lastUpdated}>{date}</time></p>
        <div className="disclaimer-sections">
          {content.introduction.split(/\n\s*\n/).map((paragraph, index) => <p key={index}><LegalText text={paragraph} /></p>)}
          {content.sections.map((section, index) => (
            <section key={index} aria-labelledby={`disclaimer-section-${index}`}>
              <h2 id={`disclaimer-section-${index}`}>{section.heading}</h2>
              {section.body.split(/\n\s*\n/).map((paragraph, i) => <p key={i}><LegalText text={paragraph} /></p>)}
            </section>
          ))}
        </div>
      </article>
    </MainLayout>
  );
}
