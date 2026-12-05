import React from 'react';
import { Helmet } from 'react-helmet-async';
import { SITE_NAME, DEFAULT_IMAGE, fullUrl, fullImage } from '../../seo/site';

// One set of search and share tags per page. `path` is the page's own address ("/chakki-atta"),
// `jsonLd` is one schema.org object or a list of them. Pages that must not appear in Google pass noindex.
const SEO = ({
  title,
  description,
  path = '/',
  image = DEFAULT_IMAGE,
  imageAlt,
  type = 'website',
  jsonLd,
  noindex = false,
  keywords,
  lang = 'en',
  alternates, // [{ lang: 'en' | 'hi', path }] for a page that exists in both languages
}) => {
  const url = fullUrl(path);
  const img = fullImage(image);
  const blocks = jsonLd ? (Array.isArray(jsonLd) ? jsonLd : [jsonLd]) : [];

  return (
    <Helmet prioritizeSeoTags>
      <html lang={lang === 'hi' ? 'hi-IN' : 'en-IN'} />
      <title>{title}</title>
      <meta name="description" content={description} />
      {keywords && <meta name="keywords" content={keywords} />}
      <meta
        name="robots"
        content={noindex ? 'noindex, follow' : 'index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1'}
      />
      {!noindex && <link rel="canonical" href={url} />}
      {!noindex && alternates && alternates.map((a) => (
        <link key={a.lang} rel="alternate" hrefLang={a.lang === 'hi' ? 'hi-IN' : 'en-IN'} href={fullUrl(a.path)} />
      ))}
      {!noindex && alternates && (
        <link rel="alternate" hrefLang="x-default" href={fullUrl((alternates.find((a) => a.lang === 'en') || alternates[0]).path)} />
      )}

      <meta property="og:type" content={type} />
      <meta property="og:site_name" content={SITE_NAME} />
      <meta property="og:url" content={url} />
      <meta property="og:title" content={title} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={img} />
      {imageAlt && <meta property="og:image:alt" content={imageAlt} />}
      <meta property="og:locale" content={lang === 'hi' ? 'hi_IN' : 'en_IN'} />
      <meta property="og:locale:alternate" content={lang === 'hi' ? 'en_IN' : 'hi_IN'} />

      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={title} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={img} />

      {blocks.map((b, i) => (
        <script key={i} type="application/ld+json">{JSON.stringify(b)}</script>
      ))}
    </Helmet>
  );
};

export default SEO;
