import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { X, Minus, Plus, Trash2, ShoppingBag, ArrowLeft, CheckCircle, Loader, MessageCircle } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { apiPost, whatsappLink } from '../lib/api';
import { useCart } from './CartContext';
import PackShot from './PackShot';
import { SHOP_PRODUCTS, shopProduct, packInfo, priceOf, rupees } from './catalog';
import './cart.css';

const T = {
  en: {
    title: 'Your order list',
    empty: 'Your list is empty.',
    emptyHint: 'Pick a product and a pack size to start.',
    each: 'each',
    remove: 'Remove',
    total: 'Total',
    rateNote: "We'll confirm today's rate and how we deliver before you pay. Nothing is charged on this website.",
    totalNote: 'We confirm delivery with you before you pay. Nothing is charged on this website.',
    next: 'Continue',
    viaWa: 'Send this list on WhatsApp',
    back: 'Back to list',
    details: 'Where should we contact you?',
    name: 'Your name',
    phone: 'Mobile number',
    address: 'Address (house, street, area)',
    city: 'Town / city',
    pin: 'Pincode',
    notes: 'Anything else? (optional)',
    send: 'Send order',
    sending: 'Sending… the first send can take up to a minute',
    or: 'or',
    waInstead: 'Send on WhatsApp instead',
    needName: 'Please enter your name.',
    needPhone: 'Please enter a 10-digit mobile number.',
    badPin: 'Please enter a 6-digit pincode.',
    offline: "We couldn't send your order just now. Please send the same order on WhatsApp below.",
    doneTitle: 'Thank you! Your order list has reached us.',
    doneText: (p) => `We will call you on ${p} to confirm the rate and delivery.`,
    doneWa: 'Also send it on WhatsApp',
    close: 'Close',
    keep: 'Keep shopping',
  },
  hi: {
    title: 'आपकी ऑर्डर लिस्ट',
    empty: 'लिस्ट अभी ख़ाली है।',
    emptyHint: 'कोई सामान और पैक चुनकर शुरू करें।',
    each: 'प्रति पैक',
    remove: 'हटाएं',
    total: 'कुल',
    rateNote: 'पैसे देने से पहले हम आज का रेट और डिलीवरी आपसे पक्का करेंगे। इस वेबसाइट पर कोई पैसा नहीं कटता।',
    totalNote: 'पैसे देने से पहले हम डिलीवरी आपसे पक्की करेंगे। इस वेबसाइट पर कोई पैसा नहीं कटता।',
    next: 'आगे बढ़ें',
    viaWa: 'यह लिस्ट WhatsApp पर भेजें',
    back: 'लिस्ट पर वापस',
    details: 'हम आपसे कैसे संपर्क करें?',
    name: 'आपका नाम',
    phone: 'मोबाइल नंबर',
    address: 'पता (मकान, गली, मोहल्ला)',
    city: 'गांव / शहर',
    pin: 'पिनकोड',
    notes: 'कुछ और बताना है? (ज़रूरी नहीं)',
    send: 'ऑर्डर भेजें',
    sending: 'भेज रहे हैं… पहली बार में एक मिनट तक लग सकता है',
    or: 'या',
    waInstead: 'WhatsApp से भेजें',
    needName: 'कृपया अपना नाम लिखें।',
    needPhone: 'कृपया 10 अंकों का मोबाइल नंबर लिखें।',
    badPin: 'कृपया 6 अंकों का पिनकोड लिखें।',
    offline: 'अभी ऑर्डर भेजा नहीं जा सका। नीचे WhatsApp बटन से यही ऑर्डर भेज दीजिए।',
    doneTitle: 'धन्यवाद! आपकी ऑर्डर लिस्ट हमें मिल गई है।',
    doneText: (p) => `रेट और डिलीवरी पक्की करने के लिए हम आपको ${p} पर फ़ोन करेंगे।`,
    doneWa: 'WhatsApp पर भी भेजें',
    close: 'बंद करें',
    keep: 'और सामान देखें',
  },
};

const EMPTY_FORM = { name: '', phone: '', address: '', city: '', pin: '', notes: '' };
const digits = (s) => s.replace(/[०-९]/g, (d) => String('०१२३४५६७८९'.indexOf(d))).replace(/\D/g, '');

const CartDrawer = () => {
  const cart = useCart();
  const { language } = useLanguage();
  const lang = language === 'hi' ? 'hi' : 'en';
  const t = T[lang];
  const [step, setStep] = useState('list'); // list | details | done
  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState('');
  const [offline, setOffline] = useState(false);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(null); // copy of the list that was sent, for the WhatsApp button on the thank-you step
  const closeRef = useRef(null);
  const { open, setOpen, items } = cart;

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, setOpen]);

  // Closing the drawer after a finished order (or mid-way) means it opens on the list next time.
  useEffect(() => {
    if (!open && step !== 'list') {
      setStep('list');
      setError('');
      setOffline(false);
    }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const nameOf = (id) => shopProduct(id)?.[lang].name || id;
  const line = (x, l = 'en') => {
    const p = priceOf(x.id, x.pack);
    const nm = shopProduct(x.id)?.[l].name || x.id;
    return `${nm} – ${packInfo(x.pack)[l]} × ${x.qty}${p != null ? ` (${rupees(p * x.qty)})` : ''}`;
  };

  const waText = (list, f = form) =>
    [
      lang === 'hi' ? 'नमस्ते Madhu Grains, मुझे यह ऑर्डर करना है:' : 'Hi Madhu Grains, I want to order:',
      ...list.map((x, i) => `${i + 1}. ${line(x, lang)}`),
      f.name && `${lang === 'hi' ? 'नाम' : 'Name'}: ${f.name}`,
      f.phone && `${lang === 'hi' ? 'फ़ोन' : 'Phone'}: ${f.phone}`,
      [f.address, f.city, f.pin].filter(Boolean).join(', '),
      f.notes,
    ]
      .filter(Boolean)
      .join('\n');

  const change = (e) => {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }));
    setError('');
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setError(t.needName);
    const ph = digits(form.phone);
    if (!(ph.length === 10 || (ph.length === 12 && ph.startsWith('91')))) return setError(t.needPhone);
    if (form.pin && !/^\d{6}$/.test(digits(form.pin))) return setError(t.badPin);
    setSending(true);
    setError('');
    setOffline(false);
    const count = items.reduce((n, x) => n + x.qty, 0);
    const one = items.length === 1 ? items[0] : null;
    const summary = items.map((x) => `${nameOf(x.id)} ${packInfo(x.pack).en} ×${x.qty}`).join(', ');
    try {
      await apiPost('/orders', {
        product_id: one ? one.id : 'order-list',
        product_name: (one ? shopProduct(one.id)?.en.name : `Order list: ${summary}`).slice(0, 120),
        packaging_size: one ? one.pack : 'Mixed',
        quantity: count,
        customer_name: form.name.trim(),
        customer_phone: form.phone,
        customer_address: form.address,
        customer_city: form.city,
        customer_pincode: digits(form.pin),
        notes: [items.map((x, i) => `${i + 1}. ${line(x)}`).join('\n'), form.notes && `Note: ${form.notes}`]
          .filter(Boolean)
          .join('\n\n')
          .slice(0, 1500),
        source_page: window.location.pathname,
        website: e.target.elements.website?.value || '',
      });
      setSent({ items, form });
      cart.clear();
      setForm(EMPTY_FORM);
      setStep('done');
    } catch (err) {
      if (err.status === 400) setError(err.message);
      else {
        setOffline(true);
        setError(t.offline);
      }
    } finally {
      setSending(false);
    }
  };

  if (!open) return null;

  return (
    <div className="cd-overlay" onClick={() => setOpen(false)}>
      <aside className="cd" role="dialog" aria-modal="true" aria-label={t.title} onClick={(e) => e.stopPropagation()}>
        <header className="cd-head">
          {step === 'details' ? (
            <button type="button" className="cd-back" onClick={() => setStep('list')}>
              <ArrowLeft size={18} /> {t.back}
            </button>
          ) : (
            <h2>
              <ShoppingBag size={20} aria-hidden="true" /> {t.title}
              {cart.count > 0 && <span className="cd-count">{cart.count}</span>}
            </h2>
          )}
          <button type="button" className="cd-close" onClick={() => setOpen(false)} aria-label={t.close} ref={closeRef}>
            <X size={22} />
          </button>
        </header>

        {step === 'done' && sent ? (
          <div className="cd-done">
            <CheckCircle size={56} aria-hidden="true" />
            <h3>{t.doneTitle}</h3>
            <p>{t.doneText(sent.form.phone)}</p>
            <a className="btn btn-outline" href={whatsappLink(waText(sent.items, sent.form))} target="_blank" rel="noopener noreferrer">
              <MessageCircle size={18} /> {t.doneWa}
            </a>
            <button type="button" className="btn btn-primary" onClick={() => { setStep('list'); setOpen(false); }}>
              {t.close}
            </button>
          </div>
        ) : items.length === 0 ? (
          <div className="cd-empty">
            <p className="cd-empty-title">{t.empty}</p>
            <p>{t.emptyHint}</p>
            <div className="cd-empty-grid">
              {SHOP_PRODUCTS.map((p) => (
                <Link key={p.id} to={`/${p.slug}`} onClick={() => setOpen(false)} style={{ '--tint': p.tint }}>
                  <span className="cd-thumb"><PackShot product={p} pack={p.packs[1]} /></span>
                  {p[lang].name}
                </Link>
              ))}
            </div>
          </div>
        ) : step === 'list' ? (
          <>
            <ul className="cd-items">
              {items.map((x) => {
                const p = shopProduct(x.id);
                if (!p) return null;
                const price = priceOf(x.id, x.pack);
                return (
                  <li key={x.id + x.pack} className="cd-item">
                    <Link to={`/${p.slug}`} className="cd-thumb" style={{ '--tint': p.tint }} onClick={() => setOpen(false)}>
                      <PackShot product={p} pack={x.pack} />
                    </Link>
                    <div className="cd-info">
                      <p className="cd-name">{p[lang].name}</p>
                      <p className="cd-pack">
                        {packInfo(x.pack)[lang]}
                        {price != null && <> · {rupees(price)} {t.each}</>}
                      </p>
                      <div className="cd-row">
                        <div className="cd-qty">
                          <button type="button" onClick={() => cart.setQty(x.id, x.pack, x.qty - 1)} aria-label="−1">
                            <Minus size={15} />
                          </button>
                          <span aria-live="polite">{x.qty}</span>
                          <button type="button" onClick={() => cart.setQty(x.id, x.pack, x.qty + 1)} aria-label="+1">
                            <Plus size={15} />
                          </button>
                        </div>
                        <button type="button" className="cd-remove" onClick={() => cart.remove(x.id, x.pack)}>
                          <Trash2 size={15} /> {t.remove}
                        </button>
                      </div>
                    </div>
                    {price != null && <p className="cd-line-total">{rupees(price * x.qty)}</p>}
                  </li>
                );
              })}
            </ul>
            <footer className="cd-foot">
              {cart.total != null && (
                <p className="cd-total">
                  <span>{t.total}</span>
                  <strong>{rupees(cart.total)}</strong>
                </p>
              )}
              <p className="cd-note">{cart.total != null ? t.totalNote : t.rateNote}</p>
              <button type="button" className="btn btn-primary cd-next" onClick={() => setStep('details')}>
                {t.next}
              </button>
              <a className="cd-wa" href={whatsappLink(waText(items))} target="_blank" rel="noopener noreferrer">
                <MessageCircle size={17} /> {t.viaWa}
              </a>
            </footer>
          </>
        ) : (
          <form className="cd-form" onSubmit={submit} noValidate>
            <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hp-field" />
            <p className="cd-mini">
              {items.map((x) => `${nameOf(x.id)} ${packInfo(x.pack)[lang]} × ${x.qty}`).join(' · ')}
            </p>
            <h3>{t.details}</h3>
            <label>
              <span>{t.name} *</span>
              <input name="name" value={form.name} onChange={change} autoComplete="name" required />
            </label>
            <label>
              <span>{t.phone} *</span>
              <input name="phone" value={form.phone} onChange={change} inputMode="tel" autoComplete="tel" required />
            </label>
            <label>
              <span>{t.address}</span>
              <input name="address" value={form.address} onChange={change} autoComplete="street-address" />
            </label>
            <div className="cd-two">
              <label>
                <span>{t.city}</span>
                <input name="city" value={form.city} onChange={change} autoComplete="address-level2" />
              </label>
              <label>
                <span>{t.pin}</span>
                <input name="pin" value={form.pin} onChange={change} inputMode="numeric" autoComplete="postal-code" maxLength={6} />
              </label>
            </div>
            <label>
              <span>{t.notes}</span>
              <textarea name="notes" value={form.notes} onChange={change} rows={2} />
            </label>
            {error && <p className="cd-error" role="alert">{error}</p>}
            <button type="submit" className="btn btn-primary cd-next" disabled={sending}>
              {sending ? <><Loader size={18} className="cd-spin" /> {t.sending}</> : t.send}
            </button>
            <a
              className={`cd-wa${offline ? ' cd-wa--strong' : ''}`}
              href={whatsappLink(waText(items))}
              target="_blank"
              rel="noopener noreferrer"
            >
              <MessageCircle size={17} /> {t.waInstead}
            </a>
          </form>
        )}
      </aside>
    </div>
  );
};

export default CartDrawer;
