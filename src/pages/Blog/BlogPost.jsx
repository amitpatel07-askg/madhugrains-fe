import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ChevronRight, Clock, Link2, MessageCircle, Share2, Lightbulb, HelpCircle, Check } from 'lucide-react';
import SEO from '../../components/SEO';
import NotFound from '../SeoPages/NotFound';
import RichText, { plain } from '../../blog/RichText';
import { ARTICLES, BLOG_PATH, articleBySlug } from '../../blog/posts';
import { blogImage, blogPhoto } from '../../blog/blogImages';
import { productBySlug } from '../../seo/productPages';
import { SITE_URL, ORG_ID, fullImage, breadcrumbSchema, faqSchema } from '../../seo/site';
import { whatsappLink } from '../../lib/api';
import './blog.css';

const T = {
  en: {
    home: 'Home', min: 'min read', other: 'हिंदी में पढ़ें', faq: 'Questions people ask', question: 'Question for you',
    answer: 'Answer on WhatsApp', share: 'Share this article', copy: 'Copy link', copied: 'Copied',
    products: 'Products in this article', more: 'More to read', view: 'View',
    waAnswer: (q) => `Hello Madhu Grains! My answer to "${q}" is: `,
    by: 'Madhu Grains, a farming family in Bainganiya, Narmadapuram (MP)',
  },
  hi: {
    home: 'होम', min: 'मिनट में पढ़ें', other: 'Read in English', faq: 'लोग ये भी पूछते हैं', question: 'आपके लिए सवाल',
    answer: 'WhatsApp पर जवाब दें', share: 'यह लेख शेयर करें', copy: 'लिंक कॉपी करें', copied: 'कॉपी हो गया',
    products: 'इस लेख में बताए उत्पाद', more: 'और पढ़ें', view: 'देखें',
    waAnswer: (q) => `नमस्ते मधु ग्रेन्स! "${q}" का मेरा जवाब: `,
    by: 'मधु ग्रेन्स, बैंगनिया, नर्मदापुरम (म.प्र.) का किसान परिवार',
  },
};

const formatDate = (iso, lang) => new Date(`${iso}T00:00:00`).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'long', year: 'numeric' });

function Block({ b }) {
  switch (b.type) {
    case 'h2': return <h2>{b.text}</h2>;
    case 'ul': return <ul>{b.items.map((it, i) => <li key={i}><RichText text={it} /></li>)}</ul>;
    case 'ol': return <ol>{b.items.map((it, i) => <li key={i}><RichText text={it} /></li>)}</ol>;
    case 'tip': return <aside className="bl-tip"><Lightbulb size={20} aria-hidden="true" /><p><RichText text={b.text} /></p></aside>;
    default: return <p><RichText text={b.text} /></p>;
  }
}

const BlogPost = () => {
  const { slug } = useParams();
  const [copied, setCopied] = useState(false);
  const article = articleBySlug(slug);
  if (!article) return <NotFound />;

  const { post, lang, data, path } = article;
  const t = T[lang];
  const url = `${SITE_URL}${path}`;
  const img = blogImage(post.image);
  const otherLang = lang === 'hi' ? 'en' : 'hi';
  const otherPath = `/blog/${post[otherLang].slug}`;
  const products = post.products.map(productBySlug).filter(Boolean);
  const more = ARTICLES.filter((a) => a.lang === lang && a.post.id !== post.id).slice(0, 3);

  const share = (e) => {
    if (navigator.share) {
      e.preventDefault();
      navigator.share({ title: data.title, url }).catch(() => {});
    }
  };
  const copy = () => {
    navigator.clipboard?.writeText(url).then(() => { setCopied(true); setTimeout(() => setCopied(false), 2000); }).catch(() => {});
  };

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      '@id': `${url}#article`,
      headline: data.title,
      description: data.description,
      image: fullImage(img),
      datePublished: post.date,
      dateModified: post.updated || post.date,
      inLanguage: lang === 'hi' ? 'hi-IN' : 'en-IN',
      mainEntityOfPage: url,
      author: { '@id': ORG_ID, '@type': 'Organization', name: 'Madhu Grains' },
      publisher: { '@id': ORG_ID },
      isPartOf: { '@id': `${SITE_URL}${BLOG_PATH}#blog` },
      about: products.map((p) => ({ '@type': 'Product', name: p.en.name, url: `${SITE_URL}/${p.slug}` })),
    },
    breadcrumbSchema([
      { name: 'Home', path: '/' },
      { name: 'Blog', path: BLOG_PATH },
      { name: data.title, path },
    ]),
    ...(data.faqs?.length ? [faqSchema(data.faqs.map((f) => ({ q: plain(f.q), a: plain(f.a) })))] : []),
  ];

  return (
    <div className="bl-page" lang={lang === 'hi' ? 'hi' : 'en'}>
      <SEO
        title={data.metaTitle}
        description={data.description}
        path={path}
        image={img}
        imageAlt={data.title}
        type="article"
        lang={lang}
        alternates={[{ lang: 'en', path: `/blog/${post.en.slug}` }, { lang: 'hi', path: `/blog/${post.hi.slug}` }]}
        jsonLd={jsonLd}
      />

      <article>
        <header className="bl-hero bl-hero--post">
          <div className="container bl-narrow">
            <nav className="bl-crumbs" aria-label="Breadcrumb">
              <Link to="/">{t.home}</Link>
              <ChevronRight size={14} aria-hidden="true" />
              <Link to={BLOG_PATH}>Blog</Link>
            </nav>
            <h1 className="bl-h1">{data.title}</h1>
            <p className="bl-lead">{data.excerpt}</p>
            <div className="bl-meta bl-meta--post">
              <time dateTime={post.date}>{formatDate(post.date, lang)}</time>
              <span><Clock size={14} aria-hidden="true" /> {data.readMinutes} {t.min}</span>
              <Link to={otherPath} className="bl-switch" hrefLang={otherLang === 'hi' ? 'hi-IN' : 'en-IN'}>{t.other}</Link>
            </div>
          </div>
        </header>

        <div className="container bl-narrow">
          <img className="bl-cover" src={blogPhoto(post.image)} alt={data.title} width="860" height="480" />
          <div className="bl-body">
            {data.body.map((b, i) => <Block key={i} b={b} />)}
          </div>

          {data.question && (
            <aside className="bl-question">
              <HelpCircle size={26} aria-hidden="true" />
              <div>
                <h2>{t.question}</h2>
                <p>{data.question}</p>
                <a className="btn btn-primary" href={whatsappLink(t.waAnswer(data.question))} target="_blank" rel="noopener noreferrer">
                  <MessageCircle size={18} /> {t.answer}
                </a>
              </div>
            </aside>
          )}

          <div className="bl-share">
            <span><Share2 size={18} aria-hidden="true" /> {t.share}</span>
            <a className="bl-share-btn bl-share-btn--wa" href={`https://wa.me/?text=${encodeURIComponent(`${data.title}\n${url}`)}`} target="_blank" rel="noopener noreferrer" onClick={share}>
              <MessageCircle size={16} /> WhatsApp
            </a>
            <a className="bl-share-btn" href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer">Facebook</a>
            <button type="button" className="bl-share-btn" onClick={copy}>
              {copied ? <Check size={16} /> : <Link2 size={16} />} {copied ? t.copied : t.copy}
            </button>
          </div>

          {data.faqs?.length > 0 && (
            <section className="bl-faq">
              <h2>{t.faq}</h2>
              {data.faqs.map((f) => (
                <details key={f.q}>
                  <summary>{f.q}</summary>
                  <p><RichText text={f.a} /></p>
                </details>
              ))}
            </section>
          )}

          <p className="bl-by">{t.by}</p>
        </div>
      </article>

      {products.length > 0 && (
        <section className="bl-section bl-section--tint">
          <div className="container">
            <h2 className="bl-center">{t.products}</h2>
            <div className="bl-products">
              {products.map((p) => (
                <Link key={p.slug} to={`/${p.slug}`} className="bl-product">
                  <img src={p.thumb || p.image} alt="" width="160" height="120" loading="lazy" />
                  <span>{p[lang].name}</span>
                  <small>{t.view} →</small>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {more.length > 0 && (
        <section className="bl-section">
          <div className="container">
            <h2 className="bl-center">{t.more}</h2>
            <div className="bl-grid bl-grid--fit">
              {more.map((a) => (
                <article key={a.path} className="bl-card">
                  <Link to={a.path} className="bl-card-img" tabIndex={-1} aria-hidden="true">
                    <img src={blogPhoto(a.post.image)} alt="" width="480" height="300" loading="lazy" />
                  </Link>
                  <div className="bl-card-body">
                    <h3><Link to={a.path}>{a.data.title}</Link></h3>
                    <p>{a.data.excerpt}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
};

export default BlogPost;
