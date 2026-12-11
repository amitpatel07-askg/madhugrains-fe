// Copy for the "Our Difference" page (/our-difference), in English and Hindi.
// Wording rules (see src/seo/site.js): never call the products organic, pure, fresh, natural, premium, best or
// chemical-free, and make no health claims. Only state how the atta is made.

export const DIFFERENCE_PATH = '/our-difference';

// Search and share tags (English, like the other pages).
export const DIFFERENCE_SEO = {
  title: 'From Our Field to Your Atta: What Makes Madhu Grains Different',
  description:
    'See how our chakki atta is made: wheat sown and harvested on our own field in Bainganiya, threshed at our khaliyan, cleaned and stone-ground at our own mill, and packed by us.',
};

// The scroll journey. p0..p1 is the part of the animation (0..1) that belongs to the chapter; `still` is the
// moment drawn for it when the page shows still pictures instead (reduced motion).
export const CHAPTERS = [
  {
    id: 'sow', p0: 0, p1: 0.13, still: 0.075,
    en: { step: 'Sowing', title: 'It starts in our own field', body: 'Our family field is in Bainganiya, Narmadapuram district. In winter we prepare the soil and sow the wheat ourselves.' },
    hi: { step: 'बुवाई', title: 'शुरुआत हमारे अपने खेत से', body: 'हमारा खेत बैंगनिया, ज़िला नर्मदापुरम में है। सर्दियों में ज़मीन तैयार करके गेहूं की बुवाई हम खुद करते हैं।' },
  },
  {
    id: 'grow', p0: 0.13, p1: 0.28, still: 0.25,
    en: { step: 'Growing', title: 'Four months of care', body: 'For about four months we look after the crop: watering, weeding and keeping an eye on the weather, until the ears fill out.' },
    hi: { step: 'बढ़त', title: 'चार महीने की देखभाल', body: 'करीब चार महीने हम फसल की देखभाल करते हैं: सिंचाई, निराई और मौसम पर नज़र, जब तक बालियां भर न जाएं।' },
  },
  {
    id: 'harvest', p0: 0.28, p1: 0.43, still: 0.385,
    en: { step: 'Harvest', title: 'Golden wheat, ready to cut', body: 'In March and April the ears turn golden. The crop is cut and tied into bundles, right there in the field.' },
    hi: { step: 'कटाई', title: 'सुनहरा गेहूं, कटाई का वक्त', body: 'फागुन-चैत में बालियां सुनहरी हो जाती हैं। फसल काटकर वहीं खेत में पूले बांधे जाते हैं।' },
  },
  {
    id: 'khaliyan', p0: 0.43, p1: 0.58, still: 0.535,
    en: { step: 'Khaliyan', title: 'Threshed at our khaliyan', body: 'The bundles come to our khaliyan, the threshing yard. The thresher separates the grain from the straw, and the wheat is filled into bags.' },
    hi: { step: 'खलिहान', title: 'हमारे खलिहान में गहाई', body: 'पूले हमारे खलिहान में आते हैं। थ्रेशर दाना और भूसा अलग करता है, और गेहूं बोरियों में भरा जाता है।' },
  },
  {
    id: 'road', p0: 0.58, p1: 0.7, still: 0.66,
    en: { step: 'To our mill', title: 'Straight to our own mill', body: 'From the khaliyan the wheat goes straight to our own mill. It does not pass through a mandi or a trader on the way.' },
    hi: { step: 'चक्की तक', title: 'सीधे अपनी चक्की पर', body: 'खलिहान से गेहूं सीधे हमारी अपनी चक्की पर आता है। रास्ते में न कोई मंडी, न कोई व्यापारी।' },
  },
  {
    id: 'mill', p0: 0.7, p1: 0.86, still: 0.82,
    en: { step: 'Cleaning & grinding', title: 'Cleaned, then stone-ground', body: 'First the wheat is cleaned and sorted to take out dust, straw and small stones. Then it is ground on a stone chakki in small batches, with the bran left in.' },
    hi: { step: 'सफ़ाई और पिसाई', title: 'पहले सफ़ाई, फिर पत्थर की चक्की', body: 'पहले गेहूं साफ़ करके छांटा जाता है, ताकि धूल, भूसा और कंकड़ निकल जाएं। फिर पत्थर की चक्की पर छोटे-छोटे बैच में पिसाई होती है, चोकर समेत।' },
  },
  {
    id: 'pack', p0: 0.86, p1: 1, still: 0.905,
    en: { step: 'Packing', title: 'Packed by us, on its way to you', body: 'We pack the atta ourselves, in 1, 5 and 10 kg packs and 25 kg bags, for homes, kirana shops, dhabas and mess.' },
    hi: { step: 'पैकिंग', title: 'हम खुद पैक करते हैं, फिर आप तक', body: 'आटा हम खुद पैक करते हैं, 1, 5 और 10 किलो के पैक और 25 किलो की बोरी में, घरों, किराना दुकानों, ढाबों और मेस के लिए।' },
  },
];

export const DIFFERENCE_TEXT = {
  en: {
    navLabel: 'Our Difference',
    home: 'Home',
    eyebrow: 'Our difference',
    h1: 'From our field to your atta',
    lead: 'Our atta stays with one family from start to finish: we sow the wheat, harvest it, grind it and pack it ourselves. Scroll down and follow the wheat.',
    // Heading for screen readers only (the journey has no visible heading of its own).
    journeyTitle: "The wheat's journey, step by step",
    scrollHint: 'Scroll to follow the wheat',
    skip: 'Skip the journey',
    stepWord: 'Step',
    cardsTitle: 'What makes us different',
    cardsSub: 'Six things we do on purpose.',
    cards: [
      { t: 'Wheat from our own field', d: 'We are farmers first. The wheat for our atta grows on our family farm in Bainganiya, Narmadapuram.' },
      { t: 'Khaliyan to chakki, nobody in between', d: 'The wheat goes straight from our khaliyan to our own mill, so we know every step it has been through.' },
      { t: 'Stone chakki, small batches', d: 'Ground between stones in small batches, the way village households have ground their wheat for generations.' },
      { t: 'The whole grain, bran included', d: 'Nothing is taken out. The bran stays in, which gives the atta its slightly coarse, golden feel.' },
      { t: 'Ask us anything about your atta', d: 'Which field, which harvest, how it was ground: call or WhatsApp us and we will tell you.' },
      { t: 'Honest labels', d: 'We do not call our atta organic, because we do not hold that certificate. We would rather tell you exactly how it is made.' },
    ],
    ctaTitle: 'Try our chakki atta at home',
    ctaText: 'Order in 1, 5 or 10 kg packs or a 25 kg bag. We confirm the rate and delivery on call.',
    ctaProduct: 'See chakki atta',
    ctaWa: 'Order on WhatsApp',
    waText: 'Hello Madhu Grains, I want to order chakki atta.',
    ctaAll: 'All products',
    // Small link on the home page.
    homeLink: 'See how our atta is made',
    // The order panel at the end of the journey: a pack lifts out of the van and the visitor can book an order.
    order: {
      dot: 'Order',
      eyebrow: 'Straight from our chakki',
      title: 'Book your order',
      packLabel: 'Choose pack size',
      qty: 'Quantity',
      less: 'One less',
      more: 'One more',
      add: 'Add to order list',
      added: (n) => `Added · ${n} in your list`,
      wa: 'Order on WhatsApp',
      waMsg: (w, n) => `Hello Madhu Grains, I want to order Chakki Atta, ${w} × ${n}.`,
      note: 'Delivery or pick-up, confirmed with you on call.',
      details: 'Full product details',
    },
  },
  hi: {
    navLabel: 'हमारी खासियत',
    home: 'होम',
    eyebrow: 'हमारी खासियत',
    h1: 'हमारे खेत से आपके आटे तक',
    lead: 'हमारा आटा शुरू से आखिर तक एक ही परिवार के हाथ में रहता है: गेहूं की बुवाई, कटाई, पिसाई और पैकिंग, सब हम खुद करते हैं। नीचे स्क्रॉल करें और गेहूं का सफ़र देखें।',
    journeyTitle: 'गेहूं का सफ़र, कदम-दर-कदम',
    scrollHint: 'स्क्रॉल करें, गेहूं का सफ़र देखें',
    skip: 'आगे बढ़ें',
    stepWord: 'कदम',
    cardsTitle: 'हम अलग क्यों हैं',
    cardsSub: 'छह बातें, जो हम सोच-समझकर करते हैं।',
    cards: [
      { t: 'अपने खेत का गेहूं', d: 'हम पहले किसान हैं। हमारे आटे का गेहूं बैंगनिया, नर्मदापुरम के हमारे अपने खेत में उगता है।' },
      { t: 'खलिहान से सीधे चक्की', d: 'गेहूं हमारे खलिहान से सीधे हमारी चक्की पर आता है, इसलिए हमें उसका हर कदम पता होता है।' },
      { t: 'पत्थर की चक्की, छोटे बैच', d: 'छोटे-छोटे बैच में पत्थर की चक्की पर पिसाई, जैसे गांव के घरों में पीढ़ियों से होती आई है।' },
      { t: 'पूरा दाना, चोकर समेत', d: 'कुछ भी निकाला नहीं जाता। चोकर आटे में ही रहता है, इसीलिए आटा हल्का दरदरा और सुनहरा रहता है।' },
      { t: 'अपने आटे के बारे में कुछ भी पूछिए', d: 'कौन सा खेत, कौन सी फसल, कैसे पिसा: फ़ोन या WhatsApp कीजिए, हम बताएंगे।' },
      { t: 'ईमानदार लेबल', d: 'हम अपने आटे को ऑर्गेनिक नहीं कहते, क्योंकि हमारे पास उसका सर्टिफ़िकेट नहीं है। हम आपको सीधे बताते हैं कि आटा कैसे बनता है।' },
    ],
    ctaTitle: 'हमारा चक्की आटा घर पर आज़माइए',
    ctaText: '1, 5 या 10 किलो के पैक या 25 किलो की बोरी मंगाइए। रेट और डिलीवरी फ़ोन पर पक्की करते हैं।',
    ctaProduct: 'चक्की आटा देखें',
    ctaWa: 'WhatsApp पर ऑर्डर करें',
    waText: 'नमस्ते मधु ग्रेन्स, मुझे चक्की आटा मंगाना है।',
    ctaAll: 'सभी सामान',
    homeLink: 'देखें हमारा आटा कैसे बनता है',
    order: {
      dot: 'ऑर्डर',
      eyebrow: 'सीधे हमारी चक्की से',
      title: 'अपना ऑर्डर बुक करें',
      packLabel: 'पैक का वज़न चुनें',
      qty: 'मात्रा',
      less: 'एक कम',
      more: 'एक ज़्यादा',
      add: 'ऑर्डर लिस्ट में जोड़ें',
      added: (n) => `जुड़ गया · लिस्ट में ${n}`,
      wa: 'WhatsApp पर ऑर्डर करें',
      waMsg: (w, n) => `नमस्ते मधु ग्रेन्स, मुझे चक्की आटा ${w} × ${n} ऑर्डर करना है।`,
      note: 'डिलीवरी या पिक-अप, फ़ोन पर आपसे पक्का करके।',
      details: 'पूरी जानकारी देखें',
    },
  },
};
