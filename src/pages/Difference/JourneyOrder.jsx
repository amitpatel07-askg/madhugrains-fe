import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Minus, Plus, ShoppingBag } from 'lucide-react';
import PackShot from '../../shop/PackShot';
import { PackChips, PriceTag } from '../../shop/ProductCard';
import { useCart } from '../../shop/CartContext';
import { defaultPack, packInfo, shopProduct } from '../../shop/catalog';
import { whatsappLink } from '../../lib/api';
import WaIcon from '../Home/WaIcon';
import '../../shop/shop.css';
import './journeyOrder.css';

// The end of the "field to atta" journey: our chakki atta pack, big, with a panel to book an order.
// Desktop: pack on the left, panel on the right. Phone: pack on top, panel below.
// mode "scroll": lives inside the sticky stage; Journey.jsx flies the pack in from the van (packRef) and fades the
// rest in with the --fq variable. mode "static": a plain block after the list version of the journey.

const PRODUCT_ID = 'atta';

const JourneyOrder = ({ lang, text, mode = 'static', finRef, slotRef, packRef }) => {
  const p = shopProduct(PRODUCT_ID);
  const o = text.order;
  const cart = useCart();
  const [pack, setPack] = useState(() => defaultPack(p));
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  if (!p) return null;
  const info = packInfo(pack);
  const inList = cart?.items.find((x) => x.id === p.id && x.pack === pack)?.qty || 0;

  const add = () => {
    cart.add(p.id, pack, qty);
    setAdded(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setAdded(false), 2500);
  };

  return (
    <div className={`dj-fin dj-fin--${mode}`} ref={finRef}>
      {mode === 'scroll' && <div className="dj-fin-bg" aria-hidden="true" />}
      <div className="dj-fin-grid">
        <div className="dj-fin-media" style={{ '--tint': p.tint }}>
          <div className="dj-fin-glow" aria-hidden="true" />
          <div className="dj-fin-slot" ref={slotRef}>
            <div className="dj-fin-pack" ref={packRef}>
              <PackShot product={p} pack={pack} title={`${p.en.name} ${info.en}`} />
            </div>
          </div>
        </div>

        <div className="dj-fin-card">
          <p className="dj-fin-eyebrow">{o.eyebrow}</p>
          <h3 className="dj-fin-title">{o.title}</h3>
          <p className="dj-fin-name">
            <Link to={`/${p.slug}`}>{p[lang].name}</Link>
            <span>{p.line[lang]}</span>
          </p>
          <PriceTag id={p.id} pack={pack} lang={lang} big />
          <p className="dj-fin-label">{o.packLabel}</p>
          <PackChips product={p} value={pack} onChange={setPack} lang={lang} size="md" />
          <div className="dj-fin-buy">
            <div className="dj-fin-qty" role="group" aria-label={o.qty}>
              <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label={o.less} disabled={qty <= 1}>
                <Minus size={18} aria-hidden="true" />
              </button>
              <span aria-live="polite">{qty}</span>
              <button type="button" onClick={() => setQty((q) => Math.min(99, q + 1))} aria-label={o.more}>
                <Plus size={18} aria-hidden="true" />
              </button>
            </div>
            <button type="button" className={`pc-add dj-fin-add${added ? ' is-in' : ''}`} onClick={add}>
              {added ? <Check size={19} aria-hidden="true" /> : <ShoppingBag size={19} aria-hidden="true" />}
              {added ? o.added(inList) : o.add}
            </button>
          </div>
          <a className="btn dj-fin-wa" href={whatsappLink(o.waMsg(info[lang], qty))} target="_blank" rel="noopener noreferrer">
            <WaIcon size={18} /> {o.wa}
          </a>
          <p className="dj-fin-note">
            {o.note}{' '}
            <Link to={`/${p.slug}`}>
              {o.details} <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default JourneyOrder;
