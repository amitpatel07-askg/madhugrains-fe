import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import { ARTICLES, BLOG_PATH } from '../../../blog/posts';
import { blogPhoto } from '../../../blog/blogImages';
import '../../Blog/blog.css';

// The three newest blog articles in the visitor's language, linking into the blog.
const BlogStrip = () => {
  const { language } = useLanguage();
  const lang = language === 'hi' ? 'hi' : 'en';
  const list = ARTICLES.filter((a) => a.lang === lang).slice(0, 3);
  if (!list.length) return null;

  return (
    <section className="hm-section bl-section" aria-labelledby="home-blog-title">
      <div className="container">
        <header className="hm-head">
          <span className="hm-eyebrow">{lang === 'hi' ? 'ब्लॉग' : 'From our blog'}</span>
          <h2 id="home-blog-title" className="hm-title">{lang === 'hi' ? 'रसोई और खेत की काम की बातें' : 'Useful reads for your kitchen'}</h2>
        </header>
        <div className="bl-grid bl-grid--fit">
          {list.map((a) => (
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
        <p className="bl-center" style={{ marginTop: '1.6rem' }}>
          <Link to={BLOG_PATH} className="hm-link">
            {lang === 'hi' ? 'सभी लेख पढ़ें' : 'Read all articles'} <ArrowRight size={18} />
          </Link>
        </p>
      </div>
    </section>
  );
};

export default BlogStrip;
