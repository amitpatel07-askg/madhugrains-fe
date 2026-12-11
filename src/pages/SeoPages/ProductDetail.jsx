import React, { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowRight, ChevronRight, MessageCircle, Phone, Plus, Minus, Check, Play, Wheat, Package, Truck, ShoppingBag,
} from 'lucide-react';
import SEO from '../../components/SEO';
import { useLanguage } from '../../context/LanguageContext';
import { PRODUCT_PAGES, productBySlug } from '../../seo/productPages';
import { UI } from '../../seo/pagesText';
import { BUSINESS, ORG_ID, SITE_URL, breadcrumbSchema, faqSchema, fullImage } from '../../seo/site';
import { whatsappLink } from '../../lib/api';
import NotFound from './NotFound';
import { articlesForProduct } from '../../blog/posts';
import PackShot from '../../shop/PackShot';
import ProductCard, { PackChips, PriceTag } from '../../shop/ProductCard';
import { useCart } from '../../shop/CartContext';
import { shopProduct, defaultPack, packInfo, priceOf, PRICES, rupees } from '../../shop/catalog';
import '../../shop/shop.css';
import './seoPages.css';
import './productPage.css';

const T = {
  en: {
    pack: 'Pack picture',
    photo: 'Photo',
    video: 'How it is made',
    qty: 'Quantity',
    add: 'Add to order list',
    added: (n) => `Added · ${n} in your list`,
    weight: 'Choose pack size',
    deliver: 'Delivery or pick-up, confirmed with you on call',
    orderWays: 'Order here, on WhatsApp or by phone',
    about: 'About this product',
    info: 'Product information',
    infoRows: {
      product: 'Product',
      net: 'Net quantity',
      price: 'Price',
      priceAsk: 'Confirmed with you when you order',
      by: 'Packed and sold by',
      origin: 'Country of origin',
      care: 'Customer care',
    },
    india: 'India',
    more: 'You may also like',
    note: 'Pictures of the pack are drawings; the real pack may look a little different.',
  },
  hi: {
    pack: 'पैक की तस्वीर',
    photo: 'फ़ोटो',
    video: 'कैसे बनता है',
    qty: 'मात्रा',
    add: 'ऑर्डर लिस्ट में जोड़ें',
    added: (n) => `जुड़ गया · लिस्ट में ${n}`,
    weight: 'पैक का वज़न चुनें',
    deliver: 'डिलीवरी या पिक-अप, फ़ोन पर आपसे पक्का करके',
    orderWays: 'यहीं, WhatsApp पर या फ़ोन से ऑर्डर करें',
    about: 'इस सामान के बारे में',
    info: 'सामान की जानकारी',
    infoRows: {
      product: 'सामान',
      net: 'शुद्ध मात्रा',
      price: 'दाम',
      priceAsk: 'ऑर्डर करते समय आपसे पक्का करेंगे',
      by: 'पैक और बिक्री',
      origin: 'मूल देश',
      care: 'ग्राहक सहायता',
    },
    india: 'भारत',
    more: 'ये भी देखें',
    note: 'पैक की तस्वीर चित्र है; असली पैक थोड़ा अलग दिख सकता है।',
  },
};

const ADDRESS = {
  en: `Madhu Grains, Village ${BUSINESS.address.village}, Tehsil ${BUSINESS.address.tehsil}, District ${BUSINESS.address.district}, ${BUSINESS.address.state} ${BUSINESS.address.pin}`,
  hi: `मधु ग्रेन्स, ग्राम बैंगनिया, तहसील सोहागपुर, ज़िला नर्मदापुरम, मध्य प्रदेश ${BUSINESS.address.pin}`,
};

// One page per product at the top level (/chakki-atta, /long-grain-rice, ...), so each can be found on its own in search.
const ProductDetail = () => {
  const { slug } = useParams();
  const page = productBySlug(slug);
  if (!page) return <NotFound />;
  return <ProductView key={page.slug} page={page} />;
};

function ProductView({ page }) {
  const { language } = useLanguage();
  const cart = useCart();
  const p = shopProduct(page.id) || page;
  const lang = language === 'hi' ? 'hi' : 'en';
  const c = p[lang];
  const ui = UI[lang];
  const t = T[lang];
  const path = `/${p.slug}`;

  const [pack, setPack] = useState(defaultPack(p));
  const [qty, setQty] = useState(1);
  const [view, setView] = useState('pack');
  const [justAdded, setJustAdded] = useState(false);
  const [showBar, setShowBar] = useState(false);
  const buyRef = useRef(null);

  const inList = cart.items.find((x) => x.id === p.id && x.pack === pack)?.qty || 0;
  const price = priceOf(p.id, pack);
  const info = packInfo(pack);

  // On phones, show a buy bar at the bottom once the main Add button has scrolled away.
  useEffect(() => {
    let frame = 0;
    const check = () => {
      frame = 0;
      const el = buyRef.current;
      if (el) setShowBar(el.getBoundingClientRect().bottom < 0);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    check();
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);
  useEffect(() => {
    document.body.classList.toggle('has-buybar', showBar);
    return () => document.body.classList.remove('has-buybar');
  }, [showBar]);

  const add = () => {
    cart.add(p.id, pack, qty);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 2500);
  };

  const prices = Object.values(PRICES[p.id] || {}).filter((v) => v != null);
  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Product',
      '@id': `${SITE_URL}${path}#product`,
      name: `${p.en.name} – Madhu Grains`,
      alternateName: p.hi.name,
      description: p.en.description,
      image: fullImage(p.image),
      url: `${SITE_URL}${path}`,
      category: 'Food, Beverages & Tobacco > Food Items > Cooking & Baking Ingredients',
      brand: { '@type': 'Brand', name: BUSINESS.name },
      manufacturer: { '@id': ORG_ID },
      countryOfOrigin: 'IN',
      size: p.packs.join(', '),
      ...(prices.length
        ? {
            offers: {
              '@type': 'AggregateOffer',
              priceCurrency: 'INR',
              lowPrice: Math.min(...prices),
              highPrice: Math.max(...prices),
              offerCount: prices.length,
              seller: { '@id': ORG_ID },
            },
          }
        : {}),
    },
    breadcrumbSchema([
      { name: 'Home', path: '/' },
      { name: 'Products', path: '/products' },
      { name: p.en.name, path },
    ]),
    faqSchema(p.en.faqs),
  ];

  const facts = [
    { icon: Wheat, text: p.origin?.[lang] },
    { icon: Package, text: `${packInfo(p.packs[0])[lang]} – ${packInfo(p.packs[p.packs.length - 1])[lang]}` },
    { icon: Truck, text: t.deliver },
    { icon: MessageCircle, text: t.orderWays },
  ].filter((f) => f.text);

  const reads = articlesForProduct(p.slug, lang);

  return (
    <div className="sp-page pdp-page">
      <SEO title={p.en.title} description={p.en.description} path={path} image={p.image} imageAlt={p.en.name} type="product" jsonLd={jsonLd} />

      <section className="pdp">
        <div className="container pdp-grid">
          <div className="pdp-gallery">
            <div className="pdp-stage" style={{ '--tint': p.tint }}>
              {view === 'pack' && <PackShot product={p} pack={pack} className="pdp-pack" title={`${p.en.name} ${info.en}`} />}
              {view === 'photo' && <img src={p.photo || p.image} alt={`${p.en.name} by Madhu Grains`} width="720" height="562" />}
              {view === 'video' && p.video && (
                <video src={p.video} controls autoPlay muted playsInline loop preload="none" aria-label={t.video} />
              )}
              <span className="pc-tag" style={{ '--tone': p.tone }}>{p.tag?.[lang]}</span>
            </div>
            <div className="pdp-thumbs" role="tablist" aria-label={c.name}>
              <button type="button" role="tab" aria-selected={view === 'pack'} className={view === 'pack' ? 'is-on' : ''} onClick={() => setView('pack')} style={{ '--tint': p.tint }}>
                <PackShot product={p} pack={pack} />
                <span>{t.pack}</span>
              </button>
              <button type="button" role="tab" aria-selected={view === 'photo'} className={view === 'photo' ? 'is-on' : ''} onClick={() => setView('photo')}>
                <img src={p.thumb || p.image} alt="" width="96" height="75" loading="lazy" />
                <span>{t.photo}</span>
              </button>
              {p.video && (
                <button type="button" role="tab" aria-selected={view === 'video'} className={`pdp-thumb-video${view === 'video' ? ' is-on' : ''}`} onClick={() => setView('video')}>
                  <img src={p.thumb || p.image} alt="" width="96" height="75" loading="lazy" />
                  <Play size={22} aria-hidden="true" />
                  <span>{t.video}</span>
                </button>
              )}
            </div>
            {view === 'pack' && <p className="pdp-note">{t.note}</p>}
          </div>

          <div className="pdp-info">
            <nav className="sp-crumbs" aria-label="Breadcrumb">
              <Link to="/">{ui.home}</Link>
              <ChevronRight size={14} aria-hidden="true" />
              <Link to="/products">{ui.products}</Link>
              <ChevronRight size={14} aria-hidden="true" />
              <span aria-current="page">{c.name}</span>
            </nav>
            <h1 className="sp-h1 pdp-h1">{c.name}</h1>
            <p className="sp-also">{c.also}</p>
            <p className="pdp-line">{p.line?.[lang]}</p>

            <PriceTag id={p.id} pack={pack} lang={lang} big />

            <p className="pdp-label">{t.weight}</p>
            <PackChips product={p} value={pack} onChange={setPack} lang={lang} size="md" />

            <div className="pdp-buy" ref={buyRef}>
              <div className="pdp-qty" aria-label={t.qty}>
                <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="−1" disabled={qty <= 1}>
                  <Minus size={18} />
                </button>
                <span aria-live="polite">{qty}</span>
                <button type="button" onClick={() => setQty((q) => Math.min(99, q + 1))} aria-label="+1">
                  <Plus size={18} />
                </button>
              </div>
              <button type="button" className={`pc-add pdp-add${justAdded ? ' is-in' : ''}`} onClick={add}>
                {justAdded ? <Check size={19} aria-hidden="true" /> : <ShoppingBag size={19} aria-hidden="true" />}
                {justAdded ? t.added(inList) : t.add}
                {!justAdded && price != null && <span className="pdp-add-sum">· {rupees(price * qty)}</span>}
              </button>
            </div>
            <a
              className="btn btn-outline pdp-wa"
              href={whatsappLink(`${ui.waOrder(c.name)} ${info[lang]} × ${qty}`)}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle size={18} /> {ui.whatsapp}
            </a>

            <ul className="pdp-facts">
              {facts.map(({ icon: Icon, text }) => (
                <li key={text}>
                  <Icon size={20} aria-hidden="true" />
                  <span>{text}</span>
                </li>
              ))}
            </ul>

            <Link className="sp-textlink" to="/wholesale">
              {ui.bulk} <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      <section className="sp-section pdp-details">
        <div className="container sp-narrow">
          <details open>
            <summary>{t.about}</summary>
            {c.intro.map((x, i) => <p key={i}>{x}</p>)}
          </details>
          <details>
            <summary>{c.stepsTitle}</summary>
            <ol className="sp-steps">
              {c.steps.map((s) => <li key={s}>{s}</li>)}
            </ol>
          </details>
          <details>
            <summary>{c.usesTitle}</summary>
            <ul className="sp-list">
              {c.uses.map((u) => <li key={u}>{u}</li>)}
            </ul>
          </details>
          <details>
            <summary>{ui.storageTitle}</summary>
            <p>{c.storage}</p>
          </details>
          <details>
            <summary>{t.info}</summary>
            <dl className="pdp-dl">
              <dt>{t.infoRows.product}</dt>
              <dd>{c.name} ({c.also})</dd>
              <dt>{t.infoRows.net}</dt>
              <dd>{p.packs.map((k) => packInfo(k)[lang]).join(', ')}</dd>
              <dt>{t.infoRows.price}</dt>
              <dd>{price != null ? `${rupees(price)} (${info[lang]})` : t.infoRows.priceAsk}</dd>
              <dt>{t.infoRows.by}</dt>
              <dd>{ADDRESS[lang]}</dd>
              <dt>{t.infoRows.origin}</dt>
              <dd>{t.india}</dd>
              <dt>{t.infoRows.care}</dt>
              <dd>
                <a href={`tel:${BUSINESS.phone.replace(/-/g, '')}`}>{BUSINESS.phoneDisplay}</a> · <a href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a>
              </dd>
            </dl>
          </details>
        </div>
      </section>

      <section className="sp-section sp-section--tint">
        <div className="container sp-narrow">
          <h2>{ui.faqTitle}</h2>
          <div className="sp-faq">
            {c.faqs.map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
          <p className="sp-contact">
            <a href={`tel:${BUSINESS.phone.replace(/-/g, '')}`}><Phone size={16} /> {ui.call} {BUSINESS.phoneDisplay}</a>
          </p>
        </div>
      </section>

      {reads.length > 0 && (
        <section className="sp-section">
          <div className="container sp-narrow">
            <h2>{lang === 'hi' ? 'काम की बातें' : 'Helpful reads'}</h2>
            <ul className="sp-reads">
              {reads.map((a) => (
                <li key={a.path}>
                  <Link to={a.path}>{a.data.title}</Link>
                  <span>{a.data.excerpt}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section className="sp-section pdp-more">
        <div className="container">
          <h2 className="sp-center">{t.more}</h2>
          <div className="shop-grid pdp-more-grid">
            {PRODUCT_PAGES.filter((o) => o.slug !== p.slug).map((o) => (
              <ProductCard key={o.slug} product={shopProduct(o.id)} />
            ))}
          </div>
        </div>
      </section>

      <div className={`pdp-bar${showBar ? ' is-on' : ''}`} aria-hidden={!showBar}>
        <span className="pdp-bar-thumb" style={{ '--tint': p.tint }}><PackShot product={p} pack={pack} /></span>
        <span className="pdp-bar-text">
          <strong>{c.name}</strong>
          <span>{info[lang]}{price != null ? ` · ${rupees(price)}` : ''}</span>
        </span>
        <button type="button" className="pc-add" onClick={add} tabIndex={showBar ? 0 : -1}>
          {justAdded ? <Check size={18} aria-hidden="true" /> : <Plus size={18} aria-hidden="true" />}
          {justAdded ? (lang === 'hi' ? 'जुड़ गया' : 'Added') : (lang === 'hi' ? 'जोड़ें' : 'Add')}
        </button>
      </div>
    </div>
  );
}

export default ProductDetail;
