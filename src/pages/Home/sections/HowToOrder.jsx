import React from 'react';
import { ShoppingBasket, MessageCircle, PackageCheck, Phone } from 'lucide-react';
import { useLanguage } from '../../../context/LanguageContext';
import { whatsappLink } from '../../../lib/api';
import WaIcon from '../WaIcon';
import './HowToOrder.css';

// Three plain steps. No promise about delivery areas or times: the FAQ says we confirm per town.
const TEXT = {
  en: {
    eyebrow: 'How to order',
    title: 'Ordering takes one message',
    lead: 'No app and no sign-up. Tell us what you need and we take it from there.',
    steps: [
      { t: 'Pick a product and pack', d: 'Chakki atta, long grain rice, chana dal, besan or daliya, from 500 g packs to 25 kg bags.' },
      { t: 'Message or call us', d: 'Send the product, pack size and your town or PIN code on WhatsApp, or call +91 74892 54540.' },
      { t: 'We confirm and pack it', d: 'We reply with the price and how we can deliver it to you, or where you can pick it up.' },
    ],
    wa: 'Order on WhatsApp',
    waText: 'Hello Madhu Grains, I want to order:\nProduct: ___\nPack size: ___\nTown / PIN code: ___',
    call: 'Call +91 74892 54540',
    hours: 'Mon – Sat, 9 AM to 6 PM',
  },
  hi: {
    eyebrow: 'ऑर्डर कैसे करें',
    title: 'ऑर्डर बस एक मैसेज में',
    lead: 'न कोई ऐप, न साइन-अप। बताइए क्या चाहिए, बाकी हम संभाल लेंगे।',
    steps: [
      { t: 'उत्पाद और पैक चुनें', d: 'चक्की आटा, लंबे दाने का चावल, चना दाल, बेसन या दलिया, 500 ग्राम के पैक से 25 किलो की बोरी तक।' },
      { t: 'मैसेज या कॉल करें', d: 'उत्पाद, पैक साइज़ और अपना शहर या पिन कोड WhatsApp पर भेजें, या +91 74892 54540 पर कॉल करें।' },
      { t: 'हम पक्का करके पैक करेंगे', d: 'हम रेट बताएंगे और यह भी कि आप तक कैसे पहुंचाएंगे, या आप कहां से ले सकते हैं।' },
    ],
    wa: 'WhatsApp पर ऑर्डर करें',
    waText: 'नमस्ते मधु ग्रेन्स, मुझे ऑर्डर करना है:\nउत्पाद: ___\nपैक साइज़: ___\nशहर / पिन कोड: ___',
    call: 'कॉल करें +91 74892 54540',
    hours: 'सोम – शनि, सुबह 9 से शाम 6 बजे',
  },
};

const ICONS = [ShoppingBasket, MessageCircle, PackageCheck];

const HowToOrder = () => {
  const { language } = useLanguage();
  const t = TEXT[language === 'hi' ? 'hi' : 'en'];

  return (
    <section className="hm-section hm-order" aria-labelledby="hm-order-title">
      <div className="container">
        <header className="hm-head reveal">
          <span className="hm-eyebrow">{t.eyebrow}</span>
          <h2 id="hm-order-title" className="hm-title">{t.title}</h2>
          <p className="hm-lead">{t.lead}</p>
        </header>

        <ol className="hm-order-steps">
          {t.steps.map((s, i) => {
            const Icon = ICONS[i];
            return (
              <li key={s.t} className="hm-order-step reveal" style={{ '--d': `${0.08 * i}s` }}>
                <span className="hm-order-num" aria-hidden="true">{i + 1}</span>
                <span className="hm-order-icon"><Icon size={26} /></span>
                <h3>{s.t}</h3>
                <p>{s.d}</p>
              </li>
            );
          })}
        </ol>

        <div className="hm-order-cta reveal">
          <a href={whatsappLink(t.waText)} target="_blank" rel="noopener noreferrer" className="btn btn-lg hm-btn-wa">
            <WaIcon size={20} /> {t.wa}
          </a>
          <a href="tel:+917489254540" className="btn btn-lg btn-outline hm-order-call">
            <Phone size={18} /> {t.call}
          </a>
        </div>
        <p className="hm-order-hours">{t.hours}</p>
      </div>
    </section>
  );
};

export default HowToOrder;
