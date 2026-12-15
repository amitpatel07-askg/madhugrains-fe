import React, { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ArrowRight, Baby, Calculator, Check, ChevronRight, MessageCircle, Minus, Plus, Share2, ShoppingBag, Users,
} from 'lucide-react';
import SEO from '../../components/SEO';
import { useLanguage } from '../../context/LanguageContext';
import { UI } from '../../seo/pagesText';
import { ORG_ID, SITE_URL, breadcrumbSchema, faqSchema } from '../../seo/site';
import { whatsappLink } from '../../lib/api';
import PackShot from '../../shop/PackShot';
import { useCart } from '../../shop/CartContext';
import { packInfo, shopProduct } from '../../shop/catalog';
import { DAYS, LIMITS, ROTI_GRAMS, cleanInput, monthlyNeed, packPlans, roundHalf } from './calc';
import { ATTA_CALC } from './attaCalcText';
import '../../shop/shop.css';
import '../SeoPages/seoPages.css';
import './AttaCalculator.css';

// "महीने का आटा कितना लगेगा?" — the visitor sets the family and roti size, the page shows the atta for a month and
// the packs that cover it, and adds them to the order list in one tap. The answers are kept in this browser, and a
// shared link (?a=2&ar=6&k=2&kr=3&s=medium&x=1) opens with the same numbers.

const STORE = 'madhugrains-atta-calc';
const PARAMS = { a: 'adults', ar: 'adultRotis', k: 'kids', kr: 'kidRotis', s: 'size', x: 'extra' };

function startValues(search) {
  let saved = {};
  try {
    saved = JSON.parse(localStorage.getItem(STORE) || '{}') || {};
  } catch {
    saved = {};
  }
  const q = new URLSearchParams(search);
  const shared = {};
  Object.entries(PARAMS).forEach(([k, name]) => {
    if (!q.has(k)) return;
    const v = q.get(k);
    shared[name] = name === 'size' ? v : name === 'extra' ? v !== '0' : Number(v);
  });
  return cleanInput({ ...saved, ...shared });
}

const shareQuery = (v) =>
  `?a=${v.adults}&ar=${v.adultRotis}&k=${v.kids}&kr=${v.kidRotis}&s=${v.size}&x=${v.extra ? 1 : 0}`;

const fmt = (n) => Number(n).toLocaleString('en-IN', { maximumFractionDigits: 1 });

const packLabel = (pack, lang) => {
  const info = packInfo(pack);
  return info[lang] + (info.bulk ? (lang === 'hi' ? ' बोरी' : ' bag') : '');
};

const planText = (plan, lang) => plan.items.map((x) => `${packLabel(x.pack, lang)} × ${x.qty}`).join(' + ');

function Stepper({ label, value, range, onChange, t }) {
  const [lo, hi] = range;
  return (
    <div className="ac-stepper">
      <span className="ac-stepper-label">{label}</span>
      <div className="ac-stepper-box">
        <button type="button" onClick={() => onChange(value - 1)} disabled={value <= lo} aria-label={`${t.less}: ${label}`}>
          <Minus size={18} />
        </button>
        <output aria-live="polite">{value}</output>
        <button type="button" onClick={() => onChange(value + 1)} disabled={value >= hi} aria-label={`${t.more}: ${label}`}>
          <Plus size={18} />
        </button>
      </div>
    </div>
  );
}

// A row of little rotis, one per roti eaten in a day (up to 36, then "+N").
function RotiRow({ count, size }) {
  const shown = Math.min(count, 36);
  return (
    <div className={`ac-rotis ac-rotis--${size}`} aria-hidden="true">
      {Array.from({ length: shown }, (_, i) => <span key={i} className="ac-roti" />)}
      {count > shown && <span className="ac-rotis-more">+{count - shown}</span>}
    </div>
  );
}

// The month as a bar: how many days each pack in the plan lasts, with a line at day 30.
function MonthBar({ plan, kgPerDay, t }) {
  const totalDays = plan.kg / kgPerDay;
  const span = Math.max(DAYS, totalDays);
  const packsCount = plan.items.reduce((n, x) => n + x.qty, 0);
  const segs = packsCount <= 8
    ? plan.items.flatMap((x) => Array.from({ length: x.qty }, () => ({ kg: x.kg, qty: 1 })))
    : plan.items.map((x) => ({ kg: x.kg, qty: x.qty }));
  return (
    <div className="ac-month">
      <div className="ac-month-head">
        <span>{t.monthBar}</span>
        {totalDays > DAYS + 0.5 && <span className="ac-month-over">{t.over(Math.floor(totalDays - DAYS))}</span>}
      </div>
      <div className="ac-month-bar">
        {segs.map((s, i) => {
          const w = ((s.kg * s.qty) / kgPerDay / span) * 100;
          return (
            <span key={i} className={`ac-seg ac-seg--${i % 3}`} style={{ width: `${w}%` }} title={`${s.kg} ${t.kg}${s.qty > 1 ? ` × ${s.qty}` : ''}`}>
              {w > 11 && `${s.kg}${s.qty > 1 ? `×${s.qty}` : ''}`}
            </span>
          );
        })}
        <i className="ac-month-end" style={{ left: `${(DAYS / span) * 100}%` }} aria-hidden="true" />
      </div>
      <div className="ac-month-ticks" aria-hidden="true">
        <span style={{ left: '0%' }}>1</span>
        <span style={{ left: `${(15 / span) * 100}%` }}>15</span>
        <span style={{ left: `${(DAYS / span) * 100}%` }}>30</span>
      </div>
    </div>
  );
}

const AttaCalculator = () => {
  const { language } = useLanguage();
  const lang = language === 'hi' ? 'hi' : 'en';
  const t = ATTA_CALC[lang];
  const ui = UI[lang];
  const { search } = useLocation();
  const cart = useCart();

  const [v, setV] = useState(() => startValues(search));
  const set = (name) => (value) => setV((old) => cleanInput({ ...old, [name]: value }));

  useEffect(() => {
    try {
      localStorage.setItem(STORE, JSON.stringify(v));
    } catch {
      /* private mode: the answers just aren't kept */
    }
  }, [v]);

  const product = shopProduct('atta');
  const packs = useMemo(() => product.packs.map((pack) => ({ pack, kg: packInfo(pack).kg })), [product]);
  const need = useMemo(() => monthlyNeed(v), [v]);
  const plans = useMemo(() => packPlans(need.kgPerMonth, packs), [need.kgPerMonth, packs]);
  const [pick, setPick] = useState(0);
  useEffect(() => setPick(0), [plans]);
  const plan = plans[Math.min(pick, plans.length - 1)];
  const kgPerDay = need.kgPerMonth / DAYS;
  const monthKg = fmt(roundHalf(need.kgPerMonth));
  const hasNeed = need.rotisPerDay > 0;

  const [justAdded, setJustAdded] = useState(false);
  useEffect(() => {
    if (!justAdded) return undefined;
    const id = setTimeout(() => setJustAdded(false), 2600);
    return () => clearTimeout(id);
  }, [justAdded]);
  useEffect(() => setJustAdded(false), [plan]);

  const addPlan = () => {
    if (!plan) return;
    plan.items.forEach((x) => cart.add(product.id, x.pack, x.qty));
    setJustAdded(true);
  };

  const shareUrl = `${SITE_URL}${ATTA_CALC.path}${shareQuery(v)}`;

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebPage',
      '@id': `${SITE_URL}${ATTA_CALC.path}#page`,
      url: `${SITE_URL}${ATTA_CALC.path}`,
      name: 'Atta calculator: how much atta does a family need in a month?',
      description: ATTA_CALC.description,
      inLanguage: ['en-IN', 'hi-IN'],
      publisher: { '@id': ORG_ID },
      about: { '@type': 'Product', name: 'Chakki Atta', url: `${SITE_URL}/chakki-atta` },
    },
    faqSchema(ATTA_CALC.en.faqs),
    breadcrumbSchema([
      { name: 'Home', path: '/' },
      { name: 'Atta calculator', path: ATTA_CALC.path },
    ]),
  ];

  return (
    <div className="sp-page ac-page">
      <SEO title={ATTA_CALC.title} description={ATTA_CALC.description} path={ATTA_CALC.path} jsonLd={jsonLd} />

      <section className="sp-hero sp-hero--plain ac-hero">
        <div className="container">
          <nav className="sp-crumbs" aria-label="Breadcrumb">
            <Link to="/">{ui.home}</Link>
            <ChevronRight size={14} aria-hidden="true" />
            <span aria-current="page">{t.eyebrow}</span>
          </nav>
          <p className="ac-eyebrow">
            <Calculator size={16} aria-hidden="true" /> {t.eyebrow}
          </p>
          <h1 className="sp-h1">{t.h1}</h1>
          <p className="sp-lead">{t.lead}</p>
        </div>
      </section>

      <section className="ac-main">
        <div className="container ac-layout">
          <div className="ac-card ac-inputs">
            <h2 className="ac-card-title">{t.familyTitle}</h2>

            {[
              { key: 'adults', rotis: 'adultRotis', icon: Users, label: t.adults },
              { key: 'kids', rotis: 'kidRotis', icon: Baby, label: t.kids },
            ].map(({ key, rotis, icon: Icon, label }) => (
              <fieldset key={key} className={`ac-group${v[key] === 0 ? ' is-zero' : ''}`}>
                <legend>
                  <Icon size={20} aria-hidden="true" /> {label}
                </legend>
                <div className="ac-group-row">
                  <Stepper label={t.count} value={v[key]} range={LIMITS[key]} onChange={set(key)} t={t} />
                  <Stepper label={t.rotis} value={v[rotis]} range={LIMITS[rotis]} onChange={set(rotis)} t={t} />
                </div>
              </fieldset>
            ))}

            <div className="ac-sizes-block">
              <p className="ac-sub" id="ac-size-label">{t.sizeTitle}</p>
              <div className="ac-sizes" role="radiogroup" aria-labelledby="ac-size-label">
                {Object.keys(ROTI_GRAMS).map((s) => (
                  <button
                    key={s}
                    type="button"
                    role="radio"
                    aria-checked={v.size === s}
                    className={`ac-size${v.size === s ? ' is-on' : ''}`}
                    onClick={() => set('size')(s)}
                  >
                    <span className={`ac-size-roti ac-size-roti--${s}`} aria-hidden="true" />
                    <strong>{t.sizes[s].name}</strong>
                    <small>{t.sizes[s].note}</small>
                    <small className="ac-size-g">{t.grams(ROTI_GRAMS[s])}</small>
                  </button>
                ))}
              </div>
            </div>

            <label className="ac-switch">
              <input type="checkbox" checked={v.extra} onChange={(e) => set('extra')(e.target.checked)} />
              <span className="ac-switch-ui" aria-hidden="true" />
              <span>{t.extra}</span>
            </label>

            {hasNeed && (
              <a className="ac-peek" href="#ac-result">
                = {t.resultTitle} <strong>{monthKg} {t.kg}</strong> <ArrowRight size={16} aria-hidden="true" />
              </a>
            )}
          </div>

          <div className="ac-card ac-result" id="ac-result">
            <div className="ac-big" aria-live="polite">
              {hasNeed ? (
                <>
                  <span className="ac-big-label">{t.resultTitle}</span>
                  <span className="ac-big-num">
                    {monthKg}
                    <small> {t.kgWord}</small>
                  </span>
                </>
              ) : (
                <span className="ac-empty">{t.empty}</span>
              )}
            </div>

            {hasNeed && (
              <>
                <p className="ac-day">{t.perDay(fmt(Math.round(need.gramsPerDay / 10) * 10), need.rotisPerDay)}</p>
                <RotiRow count={need.rotisPerDay} size={v.size} />
                <p className="ac-month-rotis">{t.perMonth(fmt(need.rotisPerMonth))}</p>

                <h3 className="ac-sub ac-plans-title">{t.plansTitle}</h3>
                <div className="ac-plans" role="radiogroup" aria-label={t.plansTitle}>
                  {plans.map((p, i) => (
                    <button
                      key={`${p.kg}-${p.packs}`}
                      type="button"
                      role="radio"
                      aria-checked={plan === p}
                      className={`ac-plan${plan === p ? ' is-on' : ''}`}
                      onClick={() => setPick(i)}
                    >
                      <span className="ac-plan-shots" aria-hidden="true">
                        {p.items.map((x) => (
                          <span key={x.pack} className="ac-plan-shot">
                            <PackShot product={product} pack={x.pack} />
                            {x.qty > 1 && <b className="ac-plan-badge">×{x.qty}</b>}
                          </span>
                        ))}
                      </span>
                      <span className="ac-plan-info">
                        <span className="ac-plan-tag">{i === 0 ? t.planBest : t.planAlt}</span>
                        <span className="ac-plan-lines">
                          {p.items.map((x) => (
                            <span key={x.pack}>
                              {packLabel(x.pack, lang)} <b>× {x.qty}</b>
                            </span>
                          ))}
                        </span>
                        <span className="ac-plan-foot">
                          {t.total(fmt(p.kg))} · {t.lasts(Math.floor(p.kg / kgPerDay))}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>

                {plan && <MonthBar plan={plan} kgPerDay={kgPerDay} t={t} />}

                <div className="ac-actions">
                  <button type="button" className={`pc-add ac-add${justAdded ? ' is-in' : ''}`} onClick={addPlan}>
                    {justAdded ? <Check size={19} aria-hidden="true" /> : <ShoppingBag size={19} aria-hidden="true" />}
                    {justAdded ? t.added : t.add}
                  </button>
                  <a
                    className="btn btn-outline ac-wa"
                    href={whatsappLink(t.waText(monthKg, plan ? planText(plan, lang) : ''))}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <MessageCircle size={18} /> {t.wa}
                  </a>
                </div>
                <a
                  className="sp-textlink ac-share"
                  href={`https://wa.me/?text=${encodeURIComponent(t.shareText(monthKg) + shareUrl)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Share2 size={16} aria-hidden="true" /> {t.share}
                </a>
              </>
            )}
            <p className="ac-note">{t.note}</p>
          </div>
        </div>
      </section>

      <section className="sp-section sp-section--tint">
        <div className="container sp-two">
          <div className="sp-card">
            <h2>{t.howTitle}</h2>
            <ol className="sp-steps">
              {t.how.map((s) => <li key={s}>{s}</li>)}
            </ol>
          </div>
          <div>
            <h2>{t.faqTitle}</h2>
            <div className="sp-faq">
              {t.faqs.map((f) => (
                <details key={f.q}>
                  <summary>{f.q}</summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="sp-section">
        <div className="container sp-narrow">
          <div className="ac-more">
            <Link to="/chakki-atta" className="ac-more-shot" aria-hidden="true" tabIndex={-1}>
              <PackShot product={product} pack="10 Kg Pack" />
            </Link>
            <div>
              <h2>{t.moreTitle}</h2>
              <p>{t.moreText}</p>
              <div className="sp-actions">
                <Link className="btn btn-primary" to="/chakki-atta">
                  {t.moreAtta} <ArrowRight size={18} />
                </Link>
                <Link className="sp-textlink" to="/our-difference">
                  {t.moreJourney} <ArrowRight size={16} />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default AttaCalculator;
