import React from 'react';
import SEO from '../../components/SEO';
import { PRIVACY } from '../../seo/pagesText';
import './seoPages.css';

// Privacy notice for the details people type into the site's forms and chat (Digital Personal Data Protection Act, 2023).
const Privacy = () => (
  <div className="sp-page">
    <SEO title={PRIVACY.title} description={PRIVACY.description} path={PRIVACY.path} />
    <section className="sp-hero sp-hero--plain">
      <div className="container sp-narrow">
        <h1 className="sp-h1">Privacy Policy</h1>
        <p className="sp-also">Last updated: {PRIVACY.updated}</p>
      </div>
    </section>
    <section className="sp-section">
      <div className="container sp-narrow sp-prose">
        {PRIVACY.sections.map((s) => (
          <div key={s.h}>
            <h2>{s.h}</h2>
            {s.p.map((t) => <p key={t}>{t}</p>)}
          </div>
        ))}
      </div>
    </section>
  </div>
);

export default Privacy;
