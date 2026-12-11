import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Check, BellRing, Clock } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import PackShot from './PackShot';
import { useCart } from './CartContext';
import { whatsappLink } from '../lib/api';
import { defaultPack, mrpOf, packInfo, priceOf, rupees } from './catalog';
import './shop.css';

export const T = {
  en: {
    packSize: 'Pack size',
    add: 'Add to order',
    inList: (n) => `In your list · ${n}`,
    ask: "Ask today's rate",
    per: (w) => `for ${w}`,
    view: 'View',
    soon: 'Coming soon',
    soonPrice: 'Price when it launches',
    notify: 'Tell me when it comes',
    notifyMsg: (n, w) => `Hello Madhu Grains, please tell me when ${n} (${w}) is available.`,
  },
  hi: {
    packSize: 'पैक का वज़न',
    add: 'ऑर्डर में जोड़ें',
    inList: (n) => `लिस्ट में · ${n}`,
    ask: 'आज का रेट पूछें',
    per: (w) => `${w} का`,
    view: 'देखें',
    soon: 'जल्द आ रहा है',
    soonPrice: 'रेट शुरू होने पर बताएंगे',
    notify: 'आने पर मुझे बताएं',
    notifyMsg: (n, w) => `नमस्ते मधु ग्रेन्स, ${n} (${w}) आने पर मुझे बताइए।`,
  },
};

// Price line for one pack: "₹260 ₹280 for 5 kg", or "Ask today's rate" when no price is set yet.
export function PriceTag({ id, pack, lang, big = false }) {
  const t = T[lang];
  const price = priceOf(id, pack);
  const mrp = mrpOf(id, pack);
  const w = packInfo(pack)[lang];
  if (price == null) {
    return (
      <p className={`pc-price pc-price--ask${big ? ' pc-price--big' : ''}`}>
        <span className="pc-ask">{t.ask}</span>
        <span className="pc-per">{t.per(w)}</span>
      </p>
    );
  }
  return (
    <p className={`pc-price${big ? ' pc-price--big' : ''}`}>
      <strong>{rupees(price)}</strong>
      {mrp && mrp > price && <s aria-label={lang === 'hi' ? 'एमआरपी' : 'MRP'}>{rupees(mrp)}</s>}
      <span className="pc-per">{t.per(w)}</span>
    </p>
  );
}

// Weight chips. Used on cards and on the product page.
export function PackChips({ product, value, onChange, lang, size = 'sm' }) {
  return (
    <div className={`pc-packs pc-packs--${size}`} role="radiogroup" aria-label={T[lang].packSize}>
      {product.packs.map((k) => {
        const info = packInfo(k);
        const on = k === value;
        return (
          <button
            key={k}
            type="button"
            role="radio"
            aria-checked={on}
            className={`pc-chip${on ? ' is-on' : ''}${info.bulk ? ' pc-chip--bulk' : ''}`}
            onClick={() => onChange(k)}
          >
            {info[lang]}
          </button>
        );
      })}
    </div>
  );
}

// A product that is not on sale yet (ghee, milk): no product page and no order list, just the picture, the sizes
// and a WhatsApp button to be told when it comes.
const SoonCard = ({ product: p, lang }) => {
  const t = T[lang];
  const [pack, setPack] = useState(defaultPack(p));
  const info = packInfo(pack);
  const name = p[lang].name;
  return (
    <article className="pc pc--soon" style={{ '--tint': p.tint, '--tone': p.tone }}>
      <div className="pc-media">
        <span className="pc-tag pc-tag--soon">
          <Clock size={12} aria-hidden="true" /> {t.soon}
        </span>
        <PackShot product={p} pack={pack} className="pc-pack" title={`${p.en.name} ${info.en}`} />
      </div>
      <div className="pc-body">
        <h3 className="pc-title">{name}</h3>
        <p className="pc-line">{p.line[lang]}</p>
        <PackChips product={p} value={pack} onChange={setPack} lang={lang} />
        <p className="pc-price pc-price--soon">
          <span className="pc-ask">{t.soonPrice}</span>
        </p>
        <a className="pc-add pc-add--notify" href={whatsappLink(t.notifyMsg(name, info[lang]))} target="_blank" rel="noopener noreferrer">
          <BellRing size={16} aria-hidden="true" />
          {t.notify}
        </a>
      </div>
    </article>
  );
};

const ProductCard = ({ product: p, startPack }) => {
  const { language } = useLanguage();
  const lang = language === 'hi' ? 'hi' : 'en';
  if (p.soon) return <SoonCard product={p} lang={lang} />;
  return <ShopCard product={p} startPack={startPack} lang={lang} />;
};

const ShopCard = ({ product: p, startPack, lang }) => {
  const t = T[lang];
  const cart = useCart();
  const [pack, setPack] = useState(startPack && p.packs.includes(startPack) ? startPack : defaultPack(p));
  const inList = cart.items.find((x) => x.id === p.id && x.pack === pack)?.qty || 0;
  const name = p[lang].name;

  return (
    <article className="pc" style={{ '--tint': p.tint, '--tone': p.tone }}>
      <Link to={`/${p.slug}`} className="pc-media" aria-label={`${name} – ${t.view}`}>
        <span className="pc-tag">{p.tag[lang]}</span>
        <PackShot product={p} pack={pack} className="pc-pack" title={`${p.en.name} ${packInfo(pack).en}`} />
        <img className="pc-photo" src={p.photo || p.image} alt="" loading="lazy" decoding="async" width="720" height="562" />
      </Link>

      <div className="pc-body">
        <h3 className="pc-title">
          <Link to={`/${p.slug}`}>{name}</Link>
        </h3>
        <p className="pc-line">{p.line[lang]}</p>
        <PackChips product={p} value={pack} onChange={setPack} lang={lang} />
        <PriceTag id={p.id} pack={pack} lang={lang} />
        <button type="button" className={`pc-add${inList ? ' is-in' : ''}`} onClick={() => cart.add(p.id, pack)}>
          {inList ? <Check size={17} aria-hidden="true" /> : <Plus size={17} aria-hidden="true" />}
          {inList ? t.inList(inList) : t.add}
        </button>
      </div>
    </article>
  );
};

export default ProductCard;
