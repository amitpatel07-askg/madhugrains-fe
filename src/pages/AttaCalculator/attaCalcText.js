// Text for the "how much atta a month" calculator (/atta-calculator), in English and Hindi.
// Wording rules as in src/seo/productPages.js: facts only; no organic, pure, fresh, natural, premium, best or
// chemical-free; no health, nutrition or "how much you should eat" advice (the page only does kitchen arithmetic);
// no prices or delivery promises.

export const ATTA_CALC = {
  path: '/atta-calculator',
  title: 'Atta Calculator: How Much Atta Does Your Family Need in a Month? | Madhu Grains',
  description:
    'Enter how many people eat at home and how many rotis each eats a day. See about how many kg of atta your family uses in a month and which chakki atta packs (5, 10 or 25 kg) cover it.',

  en: {
    eyebrow: 'Atta calculator',
    h1: 'How much atta does your family need in a month?',
    lead: 'Tell us how many people eat at home and how many rotis each one eats in a day. We will show about how many kilos of atta that is in a month, and which packs cover it.',

    familyTitle: 'Your family',
    adults: 'Adults',
    kids: 'Children',
    count: 'How many',
    rotis: 'Rotis a day, each',
    less: 'Fewer',
    more: 'More',
    sizeTitle: 'Size of your roti',
    sizes: {
      small: { name: 'Small', note: 'phulka' },
      medium: { name: 'Medium', note: 'everyday roti' },
      large: { name: 'Large', note: 'thick roti' },
    },
    grams: (g) => `about ${g} g atta`,
    extra: 'Add 10% for parathas, puris and guests',

    resultTitle: 'Every month, about',
    kg: 'kg',
    kgWord: 'kg of atta',
    perDay: (g, r) => `About ${g} g a day · ${r} rotis`,
    perMonth: (n) => `About ${n} rotis in a month`,
    empty: 'Add at least one person to see the atta you need.',

    plansTitle: 'Packs that cover the month',
    planBest: 'Our suggestion',
    planAlt: 'Or',
    packName: 'Chakki Atta',
    lasts: (d) => `lasts about ${d} days`,
    total: (kg) => `${kg} kg in all`,
    monthBar: 'How long it lasts',
    day: (n) => `day ${n}`,
    over: (d) => `+${d} days`,

    add: 'Add to order list',
    added: 'Added to your list',
    wa: 'Ask on WhatsApp',
    waText: (kg, packs) =>
      `Hello Madhu Grains, the atta calculator says my family needs about ${kg} kg of atta a month. I would like Chakki Atta: ${packs}. Please tell me the rate and delivery.`,
    share: 'Send this calculator to family',
    shareText: (kg) => `Our family needs about ${kg} kg of atta a month. Work out yours here: `,
    note: 'This is an estimate: every kitchen makes rotis a little differently. Rate and delivery are confirmed on the phone or WhatsApp; nothing is paid on the website.',

    howTitle: 'How we worked it out',
    how: [
      'A medium roti takes about 30 g of atta, counting the dry atta used for rolling. So 1 kg of atta makes about 33 medium rotis.',
      'A small roti or phulka takes about 20 g, a large or thick roti about 40 g.',
      'Rotis a day × 30 days gives the atta for a month. Parathas, puris and guests can add about 10% more.',
      'The packs are picked so the month is covered without much atta left over.',
    ],
    faqTitle: 'Questions',
    faqs: [
      {
        q: 'How many rotis does 1 kg of atta make?',
        a: 'About 33 medium rotis, if each roti takes about 30 g of atta including the dry atta used for rolling. Small phulkas use less (about 20 g each), thick rotis more (about 40 g).',
      },
      {
        q: 'How much atta does a family of four use in a month?',
        a: 'If two adults eat 6 rotis a day each and two children 3 each, that is 18 rotis a day, about 540 g of atta. Over 30 days that is about 16 kg, or about 18 kg with 10% added for parathas, puris and guests.',
      },
      {
        q: 'Which pack size should I order?',
        a: 'Up to about 5 kg a month, a 5 kg pack; up to about 10 kg, a 10 kg pack; for 20 kg or more, a 25 kg bag or 10 kg packs work well. The calculator above picks the packs for your own numbers.',
      },
    ],
    moreTitle: 'Our Chakki Atta',
    moreText: 'Wheat from our own farm, ground on a stone chakki with the bran left in. Packs of 1, 5 and 10 kg, and a 25 kg bag.',
    moreAtta: 'See Chakki Atta',
    moreJourney: 'From our field to your atta',
  },

  hi: {
    eyebrow: 'आटा कैलकुलेटर',
    h1: 'महीने का आटा कितना लगेगा?',
    lead: 'घर में कितने लोग खाते हैं और हर कोई दिन में कितनी रोटी खाता है, बस इतना बताइए। हम बताएंगे कि महीने में करीब कितने किलो आटा लगेगा और कौन-से पैक से पूरा होगा।',

    familyTitle: 'आपका परिवार',
    adults: 'बड़े',
    kids: 'बच्चे',
    count: 'कितने',
    rotis: 'हर एक, दिन में रोटी',
    less: 'कम करें',
    more: 'बढ़ाएं',
    sizeTitle: 'आपकी रोटी का साइज़',
    sizes: {
      small: { name: 'छोटी', note: 'फुल्का' },
      medium: { name: 'मध्यम', note: 'रोज़ की रोटी' },
      large: { name: 'बड़ी', note: 'मोटी रोटी' },
    },
    grams: (g) => `करीब ${g} ग्राम आटा`,
    extra: 'पराठे, पूरी और मेहमानों के लिए 10% ज़्यादा जोड़ें',

    resultTitle: 'हर महीने करीब',
    kg: 'किलो',
    kgWord: 'किलो आटा',
    perDay: (g, r) => `रोज़ करीब ${g} ग्राम · ${r} रोटी`,
    perMonth: (n) => `महीने में करीब ${n} रोटी`,
    empty: 'आटे का हिसाब देखने के लिए कम से कम एक व्यक्ति जोड़िए।',

    plansTitle: 'महीने भर के लिए पैक',
    planBest: 'हमारा सुझाव',
    planAlt: 'या',
    packName: 'चक्की आटा',
    lasts: (d) => `करीब ${d} दिन चलेगा`,
    total: (kg) => `कुल ${kg} किलो`,
    monthBar: 'कितने दिन चलेगा',
    day: (n) => `${n}वां दिन`,
    over: (d) => `+${d} दिन`,

    add: 'ऑर्डर लिस्ट में जोड़ें',
    added: 'लिस्ट में जुड़ गया',
    wa: 'WhatsApp पर पूछें',
    waText: (kg, packs) =>
      `नमस्ते मधु ग्रेन्स, आटा कैलकुलेटर से मेरे घर का हिसाब करीब ${kg} किलो आटा महीना आया। मुझे चक्की आटा चाहिए: ${packs}। रेट और डिलीवरी बताइए।`,
    share: 'यह कैलकुलेटर घरवालों को भेजें',
    shareText: (kg) => `हमारे घर में महीने का करीब ${kg} किलो आटा लगता है। अपना हिसाब यहाँ निकालिए: `,
    note: 'यह अंदाज़ा है, हर घर में रोटी थोड़ी अलग बनती है। रेट और डिलीवरी फ़ोन या WhatsApp पर पक्की होगी; वेबसाइट पर कोई पैसा नहीं कटता।',

    howTitle: 'हिसाब कैसे लगाया',
    how: [
      'एक मध्यम रोटी में करीब 30 ग्राम आटा लगता है, बेलते समय का सूखा आटा मिलाकर। यानी 1 किलो आटे से करीब 33 मध्यम रोटी।',
      'छोटी रोटी या फुल्का करीब 20 ग्राम, बड़ी या मोटी रोटी करीब 40 ग्राम।',
      'रोज़ की रोटी × 30 दिन = महीने का आटा। पराठे, पूरी और मेहमानों के लिए करीब 10% ज़्यादा जोड़ सकते हैं।',
      'पैक ऐसे चुने हैं कि महीना पूरा निकल जाए और ज़्यादा आटा बचा न रहे।',
    ],
    faqTitle: 'सवाल-जवाब',
    faqs: [
      {
        q: '1 किलो आटे में कितनी रोटी बनती है?',
        a: 'करीब 33 मध्यम रोटी, अगर एक रोटी में बेलने वाला सूखा आटा मिलाकर करीब 30 ग्राम आटा लगे। छोटे फुल्के में कम (करीब 20 ग्राम) और मोटी रोटी में ज़्यादा (करीब 40 ग्राम) लगता है।',
      },
      {
        q: 'चार लोगों के परिवार में महीने का कितना आटा लगता है?',
        a: 'अगर दो बड़े रोज़ 6-6 रोटी और दो बच्चे 3-3 रोटी खाते हैं, तो दिन की 18 रोटी, यानी करीब 540 ग्राम आटा। 30 दिन में करीब 16 किलो, और पराठे-पूरी व मेहमानों का 10% मिलाकर करीब 18 किलो।',
      },
      {
        q: 'कौन-सा पैक लें?',
        a: 'महीने का 5 किलो तक हो तो 5 किलो का पैक, 10 किलो तक हो तो 10 किलो का पैक, और 20 किलो या ज़्यादा हो तो 25 किलो की बोरी या 10 किलो के पैक। ऊपर का कैलकुलेटर आपके घर के हिसाब से पैक चुन देता है।',
      },
    ],
    moreTitle: 'हमारा चक्की आटा',
    moreText: 'हमारे खेत का गेहूं, पत्थर की चक्की पर पिसा, चोकर समेत। 1, 5 और 10 किलो के पैक और 25 किलो की बोरी।',
    moreAtta: 'चक्की आटा देखें',
    moreJourney: 'खेत से आटे तक का सफ़र',
  },
};
