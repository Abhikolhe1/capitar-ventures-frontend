import '../privacy-policy/privacy-policy.css';
import './regulatory-disclosures.css';

import type { ReactNode } from 'react';

import { useEffect } from 'react';

import { useHomepage } from 'src/hooks/use-homepage';
import { useRegulatoryDisclosures } from 'src/hooks/use-regulatory-disclosures';

import { MainLayout } from 'src/layouts/website/main-layout';

import { PageMeta } from 'src/components/website/page-meta';

function DisclosureTable({ label, headers, children }: { label: string; headers: string[]; children: ReactNode }) {
  return (
    <div className="disclosure-table-scroll" role="region" aria-label={label} tabIndex={0} data-scroll-native>
      <table>
        <caption className="disclosure-caption">{label}</caption>
        <thead><tr>{headers.map((header) => <th scope="col" key={header}>{header}</th>)}</tr></thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export default function RegulatoryDisclosuresPage() {
  const { content: homepage, loading } = useHomepage();
  const content = useRegulatoryDisclosures();
  useEffect(() => { window.scrollTo(0, 0); }, []);
  return (
    <MainLayout global={homepage.global} loading={loading} colorFlow={false} mainClassName="privacy-page regulatory-page">
      <PageMeta setTitle title={`${content.title} | Capitar Ventures`} description="Fund information, investor grievance contacts and regulatory disclosures for Capitar Ventures." path="/regulatory-disclosures" />
      <article className="privacy-content regulatory-content" aria-labelledby="regulatory-title">
        <h1 id="regulatory-title">{content.title}</h1>
        <div className="privacy-sections">
          <section aria-labelledby="fund-information">
            <h2 id="fund-information">{content.fundHeading}</h2>
            <DisclosureTable label={content.fundHeading} headers={['Fund name', 'SEBI registration number', 'Category', 'Strategy', 'SCORES ID']}>
              {content.funds.map((fund, i) => <tr key={i}>
                <th scope="row">{fund.name}</th><td>{fund.registrationNumber}</td><td>{fund.category}</td><td>{fund.strategy}</td><td>{fund.scoresId}</td>
              </tr>)}
            </DisclosureTable>
            <p><strong>{content.registeredOfficeLabel}</strong> {content.registeredOffice}</p>
          </section>
          <section aria-labelledby="grievance-resolution">
            <h2 id="grievance-resolution">{content.grievanceHeading}</h2>
            <p>{content.grievanceDescription}</p>
            <section aria-labelledby="investor-relations">
              <h3 id="investor-relations">{content.investorHeading}</h3>
              <DisclosureTable label={content.investorHeading} headers={['For', 'Contact', 'Email']}>
                {content.investorContacts.map((contact, i) => <tr key={i}>
                  <th scope="row">{contact.service}</th><td>{contact.name}</td><td><a href={`mailto:${contact.email}`}>{contact.email}</a></td>
                </tr>)}
              </DisclosureTable>
            </section>
            <section aria-labelledby="compliance-officer">
              <h3 id="compliance-officer">{content.complianceHeading}</h3>
              <p>{content.complianceDescription}</p>
              <DisclosureTable label={content.complianceHeading} headers={['For', 'Email']}>
                {content.complianceContacts.map((contact, i) => <tr key={i}>
                  <th scope="row">{contact.service}</th><td><a href={`mailto:${contact.email}`}>{contact.email}</a></td>
                </tr>)}
              </DisclosureTable>
            </section>
            <section aria-labelledby="scores-complaint">
              <h3 id="scores-complaint">{content.scoresHeading}</h3>
              <p>{content.scoresDescription} <a href={content.scoresUrl} target="_blank" rel="noopener noreferrer">{content.scoresUrl}</a>.</p>
              <p>{content.helplineDescription} <strong>{content.helplinePrimary}</strong> or <strong>{content.helplineSecondary}</strong>.</p>
            </section>
            <section aria-labelledby="smart-odr">
              <h3 id="smart-odr">{content.odrHeading}</h3>
              <p>{content.odrDescription}</p>
              <p><strong>{content.escalationHeading}</strong></p>
              <ol>{content.escalationSteps.map((step, i) => <li key={i}>
                {step.description}{step.url && <> <a href={step.url} target="_blank" rel="noopener noreferrer">{step.url}</a>.</>}
              </li>)}</ol>
            </section>
          </section>
        </div>
      </article>
    </MainLayout>
  );
}
