// Text for the Wholesale, FAQ, Privacy and Not-found pages and the shared labels on the product pages, in English
// and Hindi. Wording rules as in productPages.js: facts and uses only; no organic, pure, fresh, natural, premium,
// chemical-free, health or nutrition claims, and nothing we cannot back up (prices, certificates, delivery times).

export const UI = {
  en: {
    home: 'Home',
    products: 'Products',
    packs: 'Pack sizes',
    orderNow: 'Order now',
    whatsapp: 'Order on WhatsApp',
    bulk: 'Bulk / wholesale enquiry',
    call: 'Call',
    storageTitle: 'How to store it',
    faqTitle: 'Questions',
    otherProducts: 'Our other products',
    view: 'View',
    from: 'From our family farm in Bainganiya, Narmadapuram, Madhya Pradesh',
    waOrder: (name) => `Hello Madhu Grains, I want to order ${name}.`,
    waBulk: (name) => `Hello Madhu Grains, I want ${name} in bulk. Quantity per month: ___ kg. Town: ___`,
  },
  hi: {
    home: 'होम',
    products: 'उत्पाद',
    packs: 'पैक साइज़',
    orderNow: 'ऑर्डर करें',
    whatsapp: 'WhatsApp पर ऑर्डर करें',
    bulk: 'थोक / होलसेल पूछताछ',
    call: 'कॉल करें',
    storageTitle: 'कैसे रखें',
    faqTitle: 'सवाल-जवाब',
    otherProducts: 'हमारे दूसरे उत्पाद',
    view: 'देखें',
    from: 'बैंगनिया, नर्मदापुरम, मध्य प्रदेश के हमारे परिवार के खेत से',
    waOrder: (name) => `नमस्ते मधु ग्रेन्स, मुझे ${name} ऑर्डर करना है।`,
    waBulk: (name) => `नमस्ते मधु ग्रेन्स, मुझे थोक में ${name} चाहिए। महीने की मात्रा: ___ किलो। शहर: ___`,
  },
};

export const WHOLESALE = {
  path: '/wholesale',
  title: 'Wholesale Atta, Rice, Chana Dal & Besan Supplier in Narmadapuram, MP | Madhu Grains',
  description:
    'Bulk chakki atta, rice, chana dal, besan and daliya in 25 kg bags from Bainganiya, Narmadapuram (MP). For kirana shops, hotels, dhabas, caterers, hostels, mess and distributors. Enquire on WhatsApp.',
  en: {
    eyebrow: 'Wholesale & bulk supply',
    h1: 'Wholesale chakki atta, rice and dal, straight from the farm',
    lead:
      'We grow and grind in Bainganiya, Narmadapuram district, and supply 25 kg bags and regular monthly quantities to shops and kitchens in Madhya Pradesh. No middlemen between our farm and your store or kitchen.',
    whoTitle: 'Who we supply',
    who: [
      { t: 'Kirana shops & retailers', d: 'Atta, rice, dal, besan and daliya in 1, 5 and 10 kg packs for your shelves, or 25 kg bags for loose sale.' },
      { t: 'Hotels, dhabas & caterers', d: 'Regular 25 kg bags of chakki atta, rice, chana dal and besan for kitchens that cook every day.' },
      { t: 'Hostels, mess & institutions', d: 'Monthly supply for schools, hostels, PG mess and canteens, planned around your menu.' },
      { t: 'Distributors & traders', d: 'Larger regular quantities for traders who supply other towns. Talk to us about volumes.' },
    ],
    productsTitle: 'What you can order in bulk',
    howTitle: 'How bulk orders work',
    how: [
      'Send us the products, monthly quantity and your town on WhatsApp or by phone.',
      'We reply with availability, the rate and how we can deliver to you.',
      'You can start with a small first order to check the atta and grains.',
      'After that we plan a regular supply with you.',
    ],
    whyTitle: 'Why buy from us',
    why: [
      'We grow the wheat and grind it ourselves, so you know where your atta comes from.',
      'Stone chakki atta, which many customers ask shops for by name.',
      'One supplier for atta, rice, chana dal, besan and daliya.',
      'You talk directly to the family that runs the farm.',
    ],
    ctaTitle: 'Get a bulk rate',
    ctaText: 'Tell us what you need and how much each month, and we will reply with availability and the rate.',
    waText: 'Hello Madhu Grains, I want a wholesale / bulk rate.\nBusiness type: ___\nProducts: ___\nQuantity per month: ___ kg\nTown: ___',
  },
  hi: {
    eyebrow: 'थोक और होलसेल सप्लाई',
    h1: 'थोक में चक्की आटा, चावल और दाल, सीधे खेत से',
    lead:
      'हम नर्मदापुरम ज़िले के बैंगनिया में उगाते और पीसते हैं, और मध्य प्रदेश की दुकानों और रसोइयों को 25 किलो की बोरी और हर महीने की तय मात्रा में सप्लाई करते हैं। हमारे खेत और आपकी दुकान या रसोई के बीच कोई बिचौलिया नहीं।',
    whoTitle: 'हम किसे सप्लाई करते हैं',
    who: [
      { t: 'किराना दुकान और रिटेलर', d: 'आपकी दुकान के लिए आटा, चावल, दाल, बेसन और दलिया के 1, 5 और 10 किलो के पैक, या खुले में बेचने के लिए 25 किलो की बोरी।' },
      { t: 'होटल, ढाबे और कैटरर', d: 'रोज़ खाना बनाने वाली रसोई के लिए चक्की आटा, चावल, चना दाल और बेसन की 25 किलो की बोरियां।' },
      { t: 'हॉस्टल, मेस और संस्थान', d: 'स्कूल, हॉस्टल, पीजी मेस और कैंटीन के लिए आपके मेन्यू के हिसाब से हर महीने की सप्लाई।' },
      { t: 'डिस्ट्रीब्यूटर और व्यापारी', d: 'दूसरे शहरों में सप्लाई करने वाले व्यापारियों के लिए ज़्यादा मात्रा। मात्रा के बारे में हमसे बात करें।' },
    ],
    productsTitle: 'थोक में क्या मंगा सकते हैं',
    howTitle: 'थोक ऑर्डर कैसे होता है',
    how: [
      'WhatsApp या फ़ोन पर उत्पाद, महीने की मात्रा और अपना शहर बताएं।',
      'हम उपलब्धता, रेट और आप तक पहुंचाने का तरीका बताएंगे।',
      'आटा और अनाज जांचने के लिए पहले छोटा ऑर्डर दे सकते हैं।',
      'उसके बाद आपके साथ हर महीने की सप्लाई तय करते हैं।',
    ],
    whyTitle: 'हमसे क्यों लें',
    why: [
      'गेहूं हम खुद उगाते और पीसते हैं, इसलिए आपको पता रहता है कि आटा कहां से आया।',
      'पत्थर की चक्की का आटा, जिसे कई ग्राहक दुकान पर नाम लेकर मांगते हैं।',
      'आटा, चावल, चना दाल, बेसन और दलिया, सब एक ही सप्लायर से।',
      'आप सीधे उस परिवार से बात करते हैं जो खेत चलाता है।',
    ],
    ctaTitle: 'थोक रेट पूछें',
    ctaText: 'बताइए क्या चाहिए और हर महीने कितना, हम उपलब्धता और रेट बताएंगे।',
    waText: 'नमस्ते मधु ग्रेन्स, मुझे थोक / होलसेल रेट चाहिए।\nकाम: ___\nउत्पाद: ___\nमहीने की मात्रा: ___ किलो\nशहर: ___',
  },
};

// The FAQ page. The English set is also published as FAQPage data for search engines.
export const FAQ = {
  path: '/faq',
  title: 'Questions about Our Atta, Rice, Dal, Orders & Bulk Supply | Madhu Grains',
  description:
    'How to order Madhu Grains chakki atta, rice, chana dal, besan and daliya, pack sizes, bulk and wholesale supply, delivery areas, and whether our products are organic.',
  en: {
    h1: 'Questions and answers',
    lead: 'Answers to what customers and shop owners ask us most. If your question is not here, call or WhatsApp us.',
    items: [
      { q: 'Where are Madhu Grains products from?', a: 'From our family farm in Bainganiya village, Sohagpur tehsil, Narmadapuram district, Madhya Pradesh. Chana for our dal and besan comes from farms around Bainganiya.' },
      { q: 'How do I place an order?', a: 'Use the Order button on any product, send us a message on WhatsApp at +91 74892 54540, or call the same number. Tell us the product, pack size and your address.' },
      { q: 'Which pack sizes do you have?', a: 'Atta and rice come in 1, 5 and 10 kg packs and 25 kg bags. Chana dal, besan and daliya come in 500 g, 1 kg and 5 kg packs and 25 kg bags.' },
      { q: 'Do you sell wholesale or in bulk?', a: 'Yes. We supply kirana shops, hotels, dhabas, caterers, hostels, mess and distributors. Send your products, monthly quantity and town on WhatsApp for a bulk rate.' },
      { q: 'Which areas do you deliver to?', a: 'We are starting with towns near the farm in Narmadapuram district and nearby districts of Madhya Pradesh. Send us your town or PIN code and we will tell you if and how we can deliver.' },
      { q: 'Is your atta organic?', a: 'No. Organic food in India must be certified (NPOP or PGS-India, with the Jaivik Bharat logo), and we do not hold that certificate, so we do not sell our products as organic. We are happy to tell you exactly where the wheat is grown and how it is ground.' },
      { q: 'What is chakki atta?', a: 'Atta ground between stones on a chakki. It usually keeps the bran and has a slightly coarser texture than roller-mill flour. Our atta is ground on a stone chakki.' },
      { q: 'How should I store atta and dal?', a: 'In a clean, dry, airtight container, in a cool place away from damp and direct sun. Always use a dry spoon or bowl.' },
      { q: 'Can I visit the farm?', a: 'Please call us first and we will tell you a good time to come to Bainganiya.' },
    ],
  },
  hi: {
    h1: 'सवाल और जवाब',
    lead: 'ग्राहक और दुकानदार हमसे जो सबसे ज़्यादा पूछते हैं, उसके जवाब। आपका सवाल यहां न हो तो कॉल या WhatsApp करें।',
    items: [
      { q: 'मधु ग्रेन्स के उत्पाद कहां से आते हैं?', a: 'मध्य प्रदेश के नर्मदापुरम ज़िले, सोहागपुर तहसील के बैंगनिया गांव में हमारे परिवार के खेत से। दाल और बेसन के लिए चना बैंगनिया के आसपास के खेतों से आता है।' },
      { q: 'ऑर्डर कैसे करें?', a: 'किसी भी उत्पाद पर ऑर्डर बटन दबाएं, +91 74892 54540 पर WhatsApp करें, या इसी नंबर पर कॉल करें। उत्पाद, पैक साइज़ और अपना पता बताएं।' },
      { q: 'कौन-कौन से पैक मिलते हैं?', a: 'आटा और चावल 1, 5 और 10 किलो के पैक और 25 किलो की बोरी में। चना दाल, बेसन और दलिया 500 ग्राम, 1 किलो, 5 किलो के पैक और 25 किलो की बोरी में।' },
      { q: 'क्या आप थोक में बेचते हैं?', a: 'हां। हम किराना दुकान, होटल, ढाबे, कैटरर, हॉस्टल, मेस और डिस्ट्रीब्यूटर को सप्लाई करते हैं। थोक रेट के लिए उत्पाद, महीने की मात्रा और शहर WhatsApp पर भेजें।' },
      { q: 'आप कहां तक डिलीवरी करते हैं?', a: 'हम नर्मदापुरम ज़िले में खेत के पास के शहरों और मध्य प्रदेश के आसपास के ज़िलों से शुरू कर रहे हैं। अपना शहर या पिन कोड भेजें, हम बताएंगे कि डिलीवरी कैसे हो सकती है।' },
      { q: 'क्या आपका आटा ऑर्गेनिक है?', a: 'नहीं। भारत में ऑर्गेनिक खाने के लिए सर्टिफ़िकेट (NPOP या PGS-India, जैविक भारत लोगो के साथ) ज़रूरी है, और हमारे पास वह नहीं है, इसलिए हम अपने उत्पाद ऑर्गेनिक नहीं बेचते। गेहूं कहां उगा और कैसे पिसा, यह हम आपको पूरा बता सकते हैं।' },
      { q: 'चक्की आटा क्या होता है?', a: 'पत्थर की चक्की में पिसा आटा। इसमें आमतौर पर चोकर रहता है और यह रोलर मिल के आटे से थोड़ा दरदरा होता है। हमारा आटा पत्थर की चक्की पर पिसता है।' },
      { q: 'आटा और दाल कैसे रखें?', a: 'साफ़, सूखे, ढक्कन वाले डिब्बे में, ठंडी जगह पर, नमी और सीधी धूप से दूर। हमेशा सूखा चम्मच या कटोरी इस्तेमाल करें।' },
      { q: 'क्या हम खेत देखने आ सकते हैं?', a: 'पहले हमें कॉल कर लें, हम बैंगनिया आने का सही समय बता देंगे।' },
    ],
  },
};

export const PRIVACY = {
  path: '/privacy-policy',
  title: 'Privacy Policy | Madhu Grains',
  description: 'What personal information the Madhu Grains website collects, why, where it is kept and how to ask us to correct or delete it.',
  updated: '5 December 2026',
  sections: [
    {
      h: 'Who we are',
      p: ['Madhu Grains is a family farm business in Bainganiya, Sohagpur tehsil, Narmadapuram district, Madhya Pradesh 461771, India. This policy explains how we handle personal information on madhugrains.com, under India\'s Digital Personal Data Protection Act, 2023.'],
    },
    {
      h: 'What we collect',
      p: [
        'Only what you type into our forms: your name, phone number, and where you give them, your email, delivery address, city, PIN code, the products and quantities you want, and your message.',
        'If you use the chat on our website, the messages you type there.',
        'In your own browser we save your language choice and whether you have already closed our welcome pop-ups. This stays on your device and is not sent to us.',
        'We do not use advertising trackers.',
      ],
    },
    {
      h: 'Why we use it',
      p: ['To reply to your order or enquiry, arrange delivery, quote bulk rates, and contact you about that order. We do not sell or rent your information, and we do not use it for anything else without asking you.'],
    },
    {
      h: 'Where it is kept',
      p: [
        'Form details are sent to our own server and stored in our database, both run by hosting providers on our behalf, and a copy is sent to our private Telegram chat so we can reply quickly.',
        'Chat messages are kept with your chat on our server, and may be sent to an AI service provider (Anthropic) only to write the chat\'s reply. Please do not type payment or other sensitive details into the chat.',
        'If you choose to message us on WhatsApp, that conversation is handled by WhatsApp under its own privacy policy.',
      ],
    },
    {
      h: 'How long we keep it',
      p: ['For as long as we need it to serve your order or enquiry and keep basic business records, and then we delete it.'],
    },
    {
      h: 'Your rights',
      p: ['You can ask us to show, correct or delete the information we hold about you, or withdraw your consent, at any time. Write to the email or call the number below and we will respond within 30 days.'],
    },
    {
      h: 'Contact and grievances',
      p: ['Madhu Grains, Bainganiya, Narmadapuram, Madhya Pradesh 461771. Phone / WhatsApp: +91 74892 54540. Email: amitpatelgurjar07@gmail.com.'],
    },
  ],
};

export const NOT_FOUND = {
  en: { h1: 'This page is not here', p: 'The link may be old or mistyped. These pages may help:' },
  hi: { h1: 'यह पेज नहीं मिला', p: 'लिंक पुराना या गलत हो सकता है। ये पेज काम आ सकते हैं:' },
};
