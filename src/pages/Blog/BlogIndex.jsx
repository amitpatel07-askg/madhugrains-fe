import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Clock } from 'lucide-react';
import SEO from '../../components/SEO';
import { useLanguage } from '../../context/LanguageContext';
import { ARTICLES, BLOG_PATH } from '../../blog/posts';
import { blogImage } from '../../blog/blogImages';
import { SITE_URL, ORG_ID, breadcrumbSchema } from '../../seo/site';
import './blog.css';

const T = {
  en: { eyebrow: 'Madhu Grains blog', h1: 'From the farm to your kitchen', lead: 'Practical notes on atta, rice, dal and daily cooking, and help for shops and kitchens that buy in bulk. In Hindi and English.', all: 'All', read: 'Read', min: 'min read', home: 'Home' },
  hi: { eyebrow: 'मधु ग्रेन्स ब्लॉग', h1: 'खेत से रसोई तक, काम की बातें', lead: 'आटा, चावल, दाल और रोज़ के खाने से जुड़ी काम की बातें, और थोक में खरीदने वाली दुकानों और रसोइयों के लिए मदद। हिंदी और अंग्रेज़ी में।', all: 'सभी', read: 'पढ़ें', min: 'मिनट', home: 'होम' },
};

const formatDate = (iso, lang) => new Date(`${iso}T00:00:00`).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

const BlogIndex = () => {
  const { language } = useLanguage();
  const ui = language === 'hi' ? 'hi' : 'en';
  const t = T[ui];
  const [filter, setFilter] = useState('all');
  // The visitor's own language first, then the other.
  const list = ARTICLES.filter((a) => filter === 'all' || a.lang === filter)
    .slice()
    .sort((a, b) => (a.lang === b.lang ? 0 : a.lang === ui ? -1 : 1));

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Blog',
      '@id': `${SITE_URL}${BLOG_PATH}#blog`,
      name: 'Madhu Grains blog',
      url: `${SITE_URL}${BLOG_PATH}`,
      inLanguage: ['hi-IN', 'en-IN'],
      publisher: { '@id': ORG_ID },
      blogPost: ARTICLES.map((a) => ({
        '@type': 'BlogPosting',
        headline: a.data.title,
        url: `${SITE_URL}${a.path}`,
        datePublished: a.post.date,
        inLanguage: a.lang === 'hi' ? 'hi-IN' : 'en-IN',
      })),
    },
    breadcrumbSchema([{ name: 'Home', path: '/' }, { name: 'Blog', path: BLOG_PATH }]),
  ];

  return (
    <div className="bl-page">
      <SEO
        title="Blog – Atta, Rice & Dal Tips in Hindi and English | Madhu Grains"
        description="Soft roti tips, how to store atta and dal, chakki atta vs packaged atta, home checks from FSSAI, and a bulk buying guide for dhabas and mess. In Hindi and English."
        path={BLOG_PATH}
        jsonLd={jsonLd}
      />
      <section className="bl-hero">
        <div className="container bl-narrow">
          <nav className="bl-crumbs" aria-label="Breadcrumb">
            <Link to="/">{t.home}</Link>
            <ChevronRight size={14} aria-hidden="true" />
            <span aria-current="page">Blog</span>
          </nav>
          <span className="bl-eyebrow">{t.eyebrow}</span>
          <h1 className="bl-h1">{t.h1}</h1>
          <p className="bl-lead">{t.lead}</p>
          <div className="bl-filters" role="group" aria-label="Language">
            {[['all', t.all], ['hi', 'हिंदी'], ['en', 'English']].map(([k, label]) => (
              <button key={k} type="button" className={`bl-filter ${filter === k ? 'is-on' : ''}`} aria-pressed={filter === k} onClick={() => setFilter(k)}>
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="bl-section">
        <div className="container bl-grid">
          {list.map((a) => (
            <article key={a.path} className="bl-card" lang={a.lang === 'hi' ? 'hi' : 'en'}>
              <Link to={a.path} className="bl-card-img" tabIndex={-1} aria-hidden="true">
                <img src={blogImage(a.post.image)} alt="" width="480" height="300" loading="lazy" />
                <span className="bl-lang">{a.lang === 'hi' ? 'हिंदी' : 'English'}</span>
              </Link>
              <div className="bl-card-body">
                <h2><Link to={a.path}>{a.data.title}</Link></h2>
                <p>{a.data.excerpt}</p>
                <div className="bl-meta">
                  <time dateTime={a.post.date}>{formatDate(a.post.date, a.lang)}</time>
                  <span><Clock size={14} aria-hidden="true" /> {a.data.readMinutes} {T[a.lang].min}</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};

export default BlogIndex;
