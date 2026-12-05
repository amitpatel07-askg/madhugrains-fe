// All blog articles. Each post file holds one topic in two languages (en and hi), each with its own address
// (/blog/<slug>), so Hindi and English searches both find a page written for them. Plain data with no imports, so
// scripts/prerender.mjs can read it to save each article as HTML and list it in the sitemap.
import chakkiVsPackagedAtta from './chakki-vs-packaged-atta.js';
import softRoti from './soft-roti.js';
import storeGrains from './store-grains.js';
import homeChecks from './home-checks.js';
import bulkBuyingGuide from './bulk-buying-guide.js';

export const BLOG_PATH = '/blog/';

export const POSTS = [softRoti, storeGrains, chakkiVsPackagedAtta, homeChecks, bulkBuyingGuide]
  .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

// One entry per article page: a post in one language.
export const ARTICLES = POSTS.flatMap((post) =>
  ['hi', 'en'].map((lang) => ({ post, lang, data: post[lang], path: `/blog/${post[lang].slug}` })),
);

export const articleBySlug = (slug) => ARTICLES.find((a) => a.data.slug === slug);
export const articlesForProduct = (productSlug, lang) =>
  ARTICLES.filter((a) => a.lang === lang && a.post.products.includes(productSlug));
