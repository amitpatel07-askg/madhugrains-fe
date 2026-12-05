import React, { useRef, useState } from 'react';
import { Check, CheckCircle, Phone, Send, Loader, AlertCircle, RotateCcw } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import { apiPost, whatsappLink, wakeApi } from '../../../lib/api';
import WaIcon from '../WaIcon';
import './QuoteSection.css';

const EMPTY = { name: '', phone: '', email: '', need: 'wholesale', message: '', website: '' };

// Accepts 98765 43210, +91 98765 43210, 098765 43210 and Hindi digits (९८७…). Returns the 10 digits or null.
function indianMobile(raw) {
  const digits = String(raw || '')
    .replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x0966))
    .replace(/\D/g, '');
  let n = digits;
  if (n.length === 12 && n.startsWith('91')) n = n.slice(2);
  else if (n.length === 11 && n.startsWith('0')) n = n.slice(1);
  return /^[6-9]\d{9}$/.test(n) ? n : null;
}

const fill = (s, vars) => s.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? '');

const QuoteSection = () => {
  const { t } = useLanguage();
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle'); // idle | sending | done | error
  const [failMsg, setFailMsg] = useState('');
  const [sent, setSent] = useState(null);
  const woke = useRef(false);

  const needs = [
    { value: 'retail', label: t('home.needRetail') },
    { value: 'wholesale', label: t('home.needWholesale') },
    { value: 'distributor', label: t('home.needDistributor') },
    { value: 'general', label: t('home.needGeneral') },
  ];
  const needLabel = needs.find((n) => n.value === form.need)?.label || form.need;

  const onFocus = () => {
    if (!woke.current) { woke.current = true; wakeApi(); }
  };

  const onChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    if (errors[name]) setErrors((er) => ({ ...er, [name]: undefined }));
  };

  const validate = () => {
    const er = {};
    if (form.name.trim().length < 2) er.name = t('home.errName');
    if (!indianMobile(form.phone)) er.phone = t('home.errPhone');
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) er.email = t('home.errEmail');
    return er;
  };

  const waText = () => {
    const phone = indianMobile(form.phone);
    const lines = [
      t('home.waQuoteIntro'),
      `${t('home.waName')}: ${form.name.trim()}`,
      `${t('home.waPhone')}: ${phone ? `+91 ${phone}` : form.phone.trim()}`,
      form.email.trim() && `${t('home.waEmail')}: ${form.email.trim()}`,
      `${t('home.waNeed')}: ${needLabel}`,
      form.message.trim() && `${t('home.waMessage')}: ${form.message.trim()}`,
    ];
    return lines.filter(Boolean).join('\n');
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (status === 'sending') return;
    const er = validate();
    setErrors(er);
    if (Object.keys(er).length) {
      const first = Object.keys(er)[0];
      document.getElementById(`hm-q-${first}`)?.focus();
      return;
    }
    const phone = indianMobile(form.phone);
    setStatus('sending');
    setFailMsg('');
    try {
      await apiPost('/contact', {
        name: form.name.trim(),
        phone: `+91${phone}`,
        email: form.email.trim() || undefined,
        subject: form.need,
        message: form.message.trim() || `${t('home.defaultMessage')} – ${needLabel}`,
        source: 'home',
        website: form.website,
      });
      setSent({ name: form.name.trim().split(/\s+/)[0], phone: `+91 ${phone.slice(0, 5)} ${phone.slice(5)}` });
      setStatus('done');
    } catch (err) {
      const s = err?.status ?? 0;
      setFailMsg(s === 0 || s >= 500 ? t('home.errNetwork') : s === 429 ? t('home.errBusy') : t('home.errCheck'));
      setStatus('error');
    }
  };

  const reset = () => {
    setForm(EMPTY);
    setErrors({});
    setStatus('idle');
    setSent(null);
  };

  const points = [t('home.quotePoint1'), t('home.quotePoint2'), t('home.quotePoint3')];

  return (
    <section className="hm-section hm-quote" id="quote">
      <div className="container">
        <div className="hm-quote-card reveal">
          <div className="hm-quote-info hm-on-dark">
            <span className="hm-eyebrow">{t('home.quoteEyebrow')}</span>
            <h2 className="hm-title">{t('home.quoteTitle')}</h2>
            <p className="hm-lead">{t('home.quoteDesc')}</p>

            <ul className="hm-quote-points">
              {points.map((p) => (
                <li key={p}>
                  <span className="hm-quote-tick"><Check size={14} strokeWidth={3} /></span>
                  {p}
                </li>
              ))}
            </ul>

            <div className="hm-quote-direct">
              <p>{t('home.quoteOr')}</p>
              <div className="hm-quote-direct-btns">
                <a href="tel:+917489254540" className="btn hm-quote-call">
                  <Phone size={18} />
                  {t('home.callUs')}
                </a>
                <a
                  href={whatsappLink(t('home.waQuoteIntro'))}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn hm-btn-wa"
                >
                  <WaIcon size={18} />
                  {t('home.whatsappUs')}
                </a>
              </div>
            </div>
          </div>

          <div className="hm-quote-form-wrap">
            {status === 'done' && sent ? (
              <div className="hm-quote-done" role="status">
                <span className="hm-quote-done-icon"><CheckCircle size={40} /></span>
                <h3>{fill(t('home.thanksTitle'), sent)}</h3>
                <p>{fill(t('home.thanksText'), sent)}</p>
                <button type="button" className="btn btn-outline hm-pill" onClick={reset}>
                  <RotateCcw size={16} />
                  {t('home.sendAnother')}
                </button>
              </div>
            ) : (
              <form className="hm-quote-form" onSubmit={onSubmit} onFocus={onFocus} noValidate>
                <h3 className="hm-quote-form-title">{t('home.formTitle')}</h3>

                <div className="hm-quote-row">
                  <div className={`hm-field${errors.name ? ' has-error' : ''}`}>
                    <label htmlFor="hm-q-name">{t('home.formName')} <span aria-hidden="true">*</span></label>
                    <input
                      id="hm-q-name" name="name" type="text" autoComplete="name" maxLength={80}
                      value={form.name} onChange={onChange} placeholder={t('home.formNamePh')}
                      aria-invalid={!!errors.name} aria-describedby={errors.name ? 'hm-q-name-err' : undefined} required
                    />
                    {errors.name && <span className="hm-field-err" id="hm-q-name-err">{errors.name}</span>}
                  </div>
                  <div className={`hm-field${errors.phone ? ' has-error' : ''}`}>
                    <label htmlFor="hm-q-phone">{t('home.formPhone')} <span aria-hidden="true">*</span></label>
                    <div className="hm-phone">
                      <span className="hm-phone-cc">+91</span>
                      <input
                        id="hm-q-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={18}
                        value={form.phone} onChange={onChange} placeholder={t('home.formPhonePh')}
                        aria-invalid={!!errors.phone} aria-describedby={errors.phone ? 'hm-q-phone-err' : undefined} required
                      />
                    </div>
                    {errors.phone && <span className="hm-field-err" id="hm-q-phone-err">{errors.phone}</span>}
                  </div>
                </div>

                <div className="hm-quote-row">
                  <div className="hm-field">
                    <label htmlFor="hm-q-need">{t('home.formNeed')}</label>
                    <select id="hm-q-need" name="need" value={form.need} onChange={onChange}>
                      {needs.map((n) => <option key={n.value} value={n.value}>{n.label}</option>)}
                    </select>
                  </div>
                  <div className={`hm-field${errors.email ? ' has-error' : ''}`}>
                    <label htmlFor="hm-q-email">{t('home.formEmail')}</label>
                    <input
                      id="hm-q-email" name="email" type="email" autoComplete="email" maxLength={120}
                      value={form.email} onChange={onChange} placeholder={t('home.formEmailPh')}
                      aria-invalid={!!errors.email} aria-describedby={errors.email ? 'hm-q-email-err' : undefined}
                    />
                    {errors.email && <span className="hm-field-err" id="hm-q-email-err">{errors.email}</span>}
                  </div>
                </div>

                <div className="hm-field">
                  <label htmlFor="hm-q-message">{t('home.formMessage')}</label>
                  <textarea
                    id="hm-q-message" name="message" rows={3} maxLength={1000}
                    value={form.message} onChange={onChange} placeholder={t('home.formMessagePh')}
                  />
                </div>

                {/* Spam trap: people never see or fill this; bots that fill it are ignored by the server */}
                <div className="hm-hp" aria-hidden="true">
                  <label htmlFor="hm-q-website">Website</label>
                  <input id="hm-q-website" name="website" type="text" tabIndex={-1} autoComplete="off" value={form.website} onChange={onChange} />
                </div>

                {status === 'error' && (
                  <div className="hm-quote-fail" role="alert">
                    <AlertCircle size={20} />
                    <div>
                      <p>{failMsg}</p>
                      <a href={whatsappLink(waText())} target="_blank" rel="noopener noreferrer" className="btn btn-sm hm-btn-wa">
                        <WaIcon size={16} />
                        {t('home.sendOnWhatsapp')}
                      </a>
                    </div>
                  </div>
                )}

                <button type="submit" className="btn btn-primary btn-lg hm-quote-submit" disabled={status === 'sending'}>
                  {status === 'sending' ? (
                    <><Loader size={18} className="hm-spin" /> {t('home.formSending')}</>
                  ) : status === 'error' ? (
                    <><RotateCcw size={18} /> {t('home.tryAgain')}</>
                  ) : (
                    <><Send size={18} /> {t('home.formSubmit')}</>
                  )}
                </button>
                <p className="hm-quote-privacy">{t('home.formPrivacy')}</p>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default QuoteSection;
