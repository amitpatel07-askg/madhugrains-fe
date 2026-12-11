// Text for the product pages (/<slug>, e.g. /chakki-atta), in English and Hindi.
// Wording rules: describe what the product is, how it is made and what it is used for. Do not call it organic,
// pure, fresh, natural, premium or chemical-free, and make no health or nutrition claims (FSSAI 2018 regulations).
import attaImg from '../pages/Home/img/atta.jpg';
import riceImg from '../pages/Home/img/rice.jpg';
import dalImg from '../pages/Home/img/gram-dal.jpg';
import besanImg from '../pages/Home/img/besan.jpg';
import daliyaImg from '../pages/Home/img/daliya.jpg';
// Light WebP copies for showing on the page (the JPG above stays for Google and link previews).
import attaPhoto from '../pages/Home/img/atta.webp';
import attaThumb from '../pages/Home/img/atta-sm.webp';
import ricePhoto from '../pages/Home/img/rice.webp';
import riceThumb from '../pages/Home/img/rice-sm.webp';
import dalPhoto from '../pages/Home/img/gram-dal.webp';
import dalThumb from '../pages/Home/img/gram-dal-sm.webp';
import besanPhoto from '../pages/Home/img/besan.webp';
import besanThumb from '../pages/Home/img/besan-sm.webp';
import daliyaPhoto from '../pages/Home/img/daliya.webp';
import daliyaThumb from '../pages/Home/img/daliya-sm.webp';

const SMALL_PACKS = ['500g Pack', '1 Kg Pack', '5 Kg Pack', '25 Kg Bulk'];
const BIG_PACKS = ['1 Kg Pack', '5 Kg Pack', '10 Kg Pack', '25 Kg Bulk'];

export const PRODUCT_PAGES = [
  {
    slug: 'chakki-atta',
    id: 'atta',
    color: 'golden',
    image: attaImg,
    photo: attaPhoto,
    thumb: attaThumb,
    packs: BIG_PACKS,
    en: {
      name: 'Chakki Atta',
      also: 'Whole wheat flour · गेहूं का आटा',
      title: 'Chakki Atta (Whole Wheat Flour) 1–25 kg, Wholesale & Retail | Madhu Grains',
      description:
        'Stone chakki atta from our own wheat in Bainganiya, Narmadapuram (MP). 1, 5, 10 kg packs and 25 kg bulk bags for homes, kirana shops, dhabas and mess. Order on WhatsApp.',
      intro: [
        'Our atta is whole wheat from our own family farm in Bainganiya, Narmadapuram district, ground on a stone chakki, the way village households have ground their wheat for generations.',
        'The wheat is cleaned and sorted before grinding, and the whole grain, bran included, goes into the flour. That gives the slightly coarse, golden atta many families look for when they make rotis every day.',
      ],
      usesTitle: 'What it is used for',
      uses: ['Rotis and phulkas', 'Parathas', 'Puris', 'Thepla and missi roti', 'Halwa'],
      stepsTitle: 'How we make it',
      steps: [
        'Wheat grown on our family farm in Bainganiya',
        'Cleaned and sorted to take out dust, straw and small stones',
        'Ground on a stone chakki in small batches',
        'Packed in 1, 5 and 10 kg packs or 25 kg bags',
      ],
      storage: 'Keep atta in a clean, dry, airtight container away from damp and direct sun, and use a dry spoon or bowl.',
      faqs: [
        {
          q: 'What is the difference between chakki atta and regular packaged atta?',
          a: 'Chakki atta is ground between stones. It usually keeps the bran in and has a slightly coarser feel, while many factory brands use roller mills. Our atta is ground on a stone chakki.',
        },
        {
          q: 'Which pack sizes do you have?',
          a: '1 kg, 5 kg and 10 kg packs, and 25 kg bulk bags. Shops, dhabas and mess can ask for larger regular quantities on WhatsApp.',
        },
        {
          q: 'Is your atta organic?',
          a: 'No. We do not hold an organic certificate, so we do not sell our atta as organic. We can tell you exactly where the wheat is grown and how it is ground.',
        },
      ],
    },
    hi: {
      name: 'चक्की आटा',
      also: 'गेहूं का आटा · Whole wheat flour',
      intro: [
        'हमारा आटा बैंगनिया, नर्मदापुरम के हमारे अपने खेत के गेहूं से बनता है, और पत्थर की चक्की में पिसता है, जैसे गांव की रसोई में होता आया है।',
        'पीसने से पहले गेहूं साफ़ करके छांटा जाता है, और चोकर समेत पूरा दाना आटे में जाता है। इसीलिए आटा हल्का दरदरा और सुनहरा रहता है, जैसा रोज़ रोटी बनाने वाले घर पसंद करते हैं।',
      ],
      usesTitle: 'किसमें काम आता है',
      uses: ['रोटी और फुलके', 'पराठे', 'पूरी', 'थेपला और मिस्सी रोटी', 'हलवा'],
      stepsTitle: 'हम इसे कैसे बनाते हैं',
      steps: [
        'बैंगनिया में हमारे परिवार के खेत का गेहूं',
        'धूल, भूसा और छोटे कंकड़ निकालने के लिए सफ़ाई और छंटाई',
        'छोटे-छोटे बैच में पत्थर की चक्की पर पिसाई',
        '1, 5 और 10 किलो के पैक या 25 किलो की बोरी में पैकिंग',
      ],
      storage: 'आटे को साफ़, सूखे और ढक्कन वाले डिब्बे में रखें, नमी और सीधी धूप से दूर, और निकालने के लिए सूखा चम्मच या कटोरी लें।',
      faqs: [
        {
          q: 'चक्की आटा और आम पैकेट वाले आटे में क्या फ़र्क है?',
          a: 'चक्की आटा पत्थरों के बीच पिसता है। इसमें आमतौर पर चोकर रहता है और यह थोड़ा दरदरा होता है, जबकि कई फ़ैक्ट्री ब्रांड रोलर मिल का इस्तेमाल करते हैं। हमारा आटा पत्थर की चक्की पर पिसता है।',
        },
        {
          q: 'कौन-कौन से पैक मिलते हैं?',
          a: '1 किलो, 5 किलो और 10 किलो के पैक, और 25 किलो की बोरी। दुकान, ढाबे और मेस ज़्यादा मात्रा के लिए WhatsApp पर पूछ सकते हैं।',
        },
        {
          q: 'क्या आपका आटा ऑर्गेनिक है?',
          a: 'नहीं। हमारे पास ऑर्गेनिक का सर्टिफ़िकेट नहीं है, इसलिए हम इसे ऑर्गेनिक नहीं बेचते। गेहूं कहां उगा और कैसे पिसा, यह हम आपको पूरा बता सकते हैं।',
        },
      ],
    },
  },
  {
    slug: 'long-grain-rice',
    id: 'rice',
    color: 'cream',
    image: riceImg,
    photo: ricePhoto,
    thumb: riceThumb,
    packs: BIG_PACKS,
    en: {
      name: 'Long Grain Rice',
      also: 'Chawal · चावल',
      title: 'Long Grain Rice 1–25 kg Bags, Wholesale & Retail | Madhu Grains',
      description:
        'Long grain rice (chawal) from our family farm in Bainganiya, Narmadapuram (MP). 1, 5, 10 kg packs and 25 kg bags for homes, hotels, caterers and mess. Order on WhatsApp.',
      intro: [
        'Long grain rice for everyday meals, from our family farm in Bainganiya, Narmadapuram district, Madhya Pradesh.',
        'The rice is cleaned and sorted before packing. It suits daily dal-chawal as well as pulao, jeera rice and khichdi, and we pack it in sizes for homes and for kitchens that cook in bulk.',
      ],
      usesTitle: 'What it is used for',
      uses: ['Plain rice with dal', 'Jeera rice', 'Pulao', 'Khichdi', 'Kheer'],
      stepsTitle: 'How we prepare it',
      steps: [
        'Paddy grown on our family farm in Bainganiya',
        'Milled into rice',
        'Cleaned and sorted',
        'Packed in 1, 5 and 10 kg packs or 25 kg bags',
      ],
      storage: 'Store rice in a dry, airtight container in a cool place, and keep it away from moisture.',
      faqs: [
        {
          q: 'Which pack sizes do you have?',
          a: '1 kg, 5 kg and 10 kg packs, and 25 kg bags for hotels, caterers, hostels and shops.',
        },
        {
          q: 'Do you supply rice in bulk?',
          a: 'Yes. Send your monthly quantity and town on WhatsApp and we will reply with availability and the rate.',
        },
      ],
    },
    hi: {
      name: 'लंबे दाने का चावल',
      also: 'Long grain rice · चावल',
      intro: [
        'रोज़ के खाने के लिए लंबे दाने का चावल, बैंगनिया, नर्मदापुरम (मध्य प्रदेश) के हमारे परिवार के खेत से।',
        'पैकिंग से पहले चावल साफ़ करके छांटा जाता है। रोज़ के दाल-चावल से लेकर पुलाव, जीरा राइस और खिचड़ी तक सबमें काम आता है, और घर के साथ-साथ ज़्यादा खाना बनाने वाली रसोई के लिए भी पैक मिलते हैं।',
      ],
      usesTitle: 'किसमें काम आता है',
      uses: ['दाल के साथ सादा चावल', 'जीरा राइस', 'पुलाव', 'खिचड़ी', 'खीर'],
      stepsTitle: 'हम इसे कैसे तैयार करते हैं',
      steps: [
        'बैंगनिया में हमारे परिवार के खेत का धान',
        'धान से चावल निकाला जाता है',
        'सफ़ाई और छंटाई',
        '1, 5 और 10 किलो के पैक या 25 किलो की बोरी में पैकिंग',
      ],
      storage: 'चावल को सूखे, ढक्कन वाले डिब्बे में ठंडी जगह पर रखें, और नमी से बचाएं।',
      faqs: [
        { q: 'कौन-कौन से पैक मिलते हैं?', a: '1, 5 और 10 किलो के पैक, और होटल, कैटरर, हॉस्टल और दुकानों के लिए 25 किलो की बोरी।' },
        { q: 'क्या आप थोक में चावल देते हैं?', a: 'हां। अपनी महीने की मात्रा और शहर WhatsApp पर भेजें, हम उपलब्धता और रेट बताएंगे।' },
      ],
    },
  },
  {
    slug: 'chana-dal',
    id: 'gram-dal',
    color: 'yellow',
    image: dalImg,
    photo: dalPhoto,
    thumb: dalThumb,
    packs: SMALL_PACKS,
    en: {
      name: 'Chana Dal',
      also: 'Split Bengal gram · चना दाल',
      title: 'Chana Dal 500 g–25 kg, Wholesale & Retail | Madhu Grains',
      description:
        'Chana dal from farms around Bainganiya, Narmadapuram (MP), cleaned and sorted. 500 g, 1 kg, 5 kg packs and 25 kg bulk for homes, dhabas, caterers and shops.',
      intro: [
        'Chana dal from farms around Bainganiya in Narmadapuram district, cleaned and sorted before it is packed.',
        'It is the dal for chana dal tadka, dal fry, puran poli and many sweets and namkeen, and kitchens that cook every day can order it in 25 kg bags.',
      ],
      usesTitle: 'What it is used for',
      uses: ['Chana dal tadka', 'Dal fry', 'Puran poli', 'Lauki chana dal', 'Namkeen and sweets'],
      stepsTitle: 'How we prepare it',
      steps: ['Chana from farms around Bainganiya', 'Split into dal', 'Cleaned and sorted', 'Packed from 500 g to 25 kg'],
      storage: 'Keep dal in a dry, airtight container and away from damp.',
      faqs: [
        { q: 'Which pack sizes do you have?', a: '500 g, 1 kg and 5 kg packs, and 25 kg bulk bags.' },
        { q: 'Can shops and dhabas buy chana dal in bulk?', a: 'Yes. Tell us your quantity and town on WhatsApp for availability and the rate.' },
      ],
    },
    hi: {
      name: 'चना दाल',
      also: 'Chana dal · Split Bengal gram',
      intro: [
        'नर्मदापुरम ज़िले में बैंगनिया के आसपास के खेतों की चना दाल, पैकिंग से पहले साफ़ करके छांटी गई।',
        'चना दाल तड़का, दाल फ्राई, पूरन पोली और कई मिठाई-नमकीन में यही दाल लगती है, और रोज़ खाना बनाने वाली रसोई इसे 25 किलो की बोरी में मंगा सकती है।',
      ],
      usesTitle: 'किसमें काम आती है',
      uses: ['चना दाल तड़का', 'दाल फ्राई', 'पूरन पोली', 'लौकी चना दाल', 'नमकीन और मिठाई'],
      stepsTitle: 'हम इसे कैसे तैयार करते हैं',
      steps: ['बैंगनिया के आसपास के खेतों का चना', 'चने से दाल बनाई जाती है', 'सफ़ाई और छंटाई', '500 ग्राम से 25 किलो तक पैकिंग'],
      storage: 'दाल को सूखे, ढक्कन वाले डिब्बे में रखें और नमी से बचाएं।',
      faqs: [
        { q: 'कौन-कौन से पैक मिलते हैं?', a: '500 ग्राम, 1 किलो और 5 किलो के पैक, और 25 किलो की बोरी।' },
        { q: 'क्या दुकान और ढाबे थोक में चना दाल ले सकते हैं?', a: 'हां। अपनी मात्रा और शहर WhatsApp पर बताएं, हम उपलब्धता और रेट बताएंगे।' },
      ],
    },
  },
  {
    slug: 'besan',
    id: 'besan',
    color: 'brown',
    image: besanImg,
    photo: besanPhoto,
    thumb: besanThumb,
    packs: SMALL_PACKS,
    en: {
      name: 'Besan',
      also: 'Gram flour · बेसन',
      title: 'Besan (Gram Flour) 500 g–25 kg, Wholesale for Sweet & Namkeen Shops | Madhu Grains',
      description:
        'Besan (gram flour) ground from chana dal, from Bainganiya, Narmadapuram (MP). 500 g, 1 kg, 5 kg packs and 25 kg bulk for homes, halwais, namkeen makers and caterers.',
      intro: [
        'Besan ground from chana dal, packed in sizes for home kitchens and for halwais, namkeen makers and caterers.',
        'It is the flour behind pakoras, kadhi, besan laddoo, cheela and sev, and it is made from the same chana dal we sell.',
      ],
      usesTitle: 'What it is used for',
      uses: ['Pakoras and bhajiya', 'Kadhi', 'Besan laddoo', 'Cheela', 'Sev and namkeen'],
      stepsTitle: 'How we prepare it',
      steps: ['Chana dal, cleaned and sorted', 'Ground into fine flour', 'Sieved', 'Packed from 500 g to 25 kg'],
      storage: 'Keep besan in a dry, airtight container, away from damp and heat.',
      faqs: [
        { q: 'Which pack sizes do you have?', a: '500 g, 1 kg and 5 kg packs, and 25 kg bulk bags.' },
        { q: 'Do you supply besan to sweet and namkeen shops?', a: 'Yes. Send your monthly quantity and town on WhatsApp and we will reply with availability and the rate.' },
      ],
    },
    hi: {
      name: 'बेसन',
      also: 'Besan · Gram flour',
      intro: [
        'चना दाल से पिसा बेसन, घर की रसोई के साथ-साथ हलवाई, नमकीन बनाने वालों और कैटरर के लिए भी पैक में।',
        'पकौड़े, कढ़ी, बेसन के लड्डू, चीला और सेव, सबमें यही बेसन लगता है, और यह उसी चना दाल से बनता है जो हम बेचते हैं।',
      ],
      usesTitle: 'किसमें काम आता है',
      uses: ['पकौड़े और भजिया', 'कढ़ी', 'बेसन के लड्डू', 'चीला', 'सेव और नमकीन'],
      stepsTitle: 'हम इसे कैसे तैयार करते हैं',
      steps: ['साफ़ और छंटी हुई चना दाल', 'बारीक पिसाई', 'छनाई', '500 ग्राम से 25 किलो तक पैकिंग'],
      storage: 'बेसन को सूखे, ढक्कन वाले डिब्बे में रखें, नमी और गर्मी से दूर।',
      faqs: [
        { q: 'कौन-कौन से पैक मिलते हैं?', a: '500 ग्राम, 1 किलो और 5 किलो के पैक, और 25 किलो की बोरी।' },
        { q: 'क्या आप मिठाई और नमकीन की दुकानों को बेसन देते हैं?', a: 'हां। अपनी महीने की मात्रा और शहर WhatsApp पर भेजें, हम उपलब्धता और रेट बताएंगे।' },
      ],
    },
  },
  {
    slug: 'daliya',
    id: 'daliya',
    color: 'golden',
    image: daliyaImg,
    photo: daliyaPhoto,
    thumb: daliyaThumb,
    packs: SMALL_PACKS,
    en: {
      name: 'Daliya',
      also: 'Broken wheat · गेहूं का दलिया',
      title: 'Daliya (Broken Wheat) 500 g–25 kg Packs | Madhu Grains',
      description:
        'Wheat daliya (broken wheat) from our family farm in Bainganiya, Narmadapuram (MP). 500 g, 1 kg, 5 kg packs and 25 kg bulk for homes, hostels and mess.',
      intro: [
        'Daliya made by breaking our own wheat into small pieces, from our family farm in Bainganiya, Narmadapuram district.',
        'Cook it sweet with milk and jaggery, or salty as daliya khichdi and upma. Hostels and mess can order it in 25 kg bags.',
      ],
      usesTitle: 'What it is used for',
      uses: ['Sweet daliya with milk', 'Daliya khichdi', 'Daliya upma', 'Lapsi'],
      stepsTitle: 'How we make it',
      steps: ['Wheat from our family farm', 'Cleaned and sorted', 'Broken into small pieces', 'Packed from 500 g to 25 kg'],
      storage: 'Store daliya in a dry, airtight container away from moisture.',
      faqs: [
        { q: 'Which pack sizes do you have?', a: '500 g, 1 kg and 5 kg packs, and 25 kg bulk bags.' },
        { q: 'Is daliya the same as broken wheat?', a: 'Yes. Daliya (dalia) is wheat broken into small pieces. It is also called broken wheat or cracked wheat.' },
      ],
    },
    hi: {
      name: 'दलिया',
      also: 'गेहूं का दलिया · Broken wheat',
      intro: [
        'हमारे अपने गेहूं को छोटे टुकड़ों में तोड़कर बना दलिया, बैंगनिया, नर्मदापुरम के परिवार के खेत से।',
        'दूध और गुड़ के साथ मीठा बनाएं, या नमकीन दलिया खिचड़ी और उपमा। हॉस्टल और मेस इसे 25 किलो की बोरी में मंगा सकते हैं।',
      ],
      usesTitle: 'किसमें काम आता है',
      uses: ['दूध वाला मीठा दलिया', 'दलिया खिचड़ी', 'दलिया उपमा', 'लापसी'],
      stepsTitle: 'हम इसे कैसे बनाते हैं',
      steps: ['हमारे परिवार के खेत का गेहूं', 'सफ़ाई और छंटाई', 'छोटे टुकड़ों में तोड़ाई', '500 ग्राम से 25 किलो तक पैकिंग'],
      storage: 'दलिया को सूखे, ढक्कन वाले डिब्बे में नमी से दूर रखें।',
      faqs: [
        { q: 'कौन-कौन से पैक मिलते हैं?', a: '500 ग्राम, 1 किलो और 5 किलो के पैक, और 25 किलो की बोरी।' },
        { q: 'क्या दलिया और ब्रोकन व्हीट एक ही हैं?', a: 'हां। दलिया गेहूं को छोटे टुकड़ों में तोड़कर बनता है। इसे ब्रोकन व्हीट या क्रैक्ड व्हीट भी कहते हैं।' },
      ],
    },
  },
];

export const productBySlug = (slug) => PRODUCT_PAGES.find((p) => p.slug === slug);
export const productById = (id) => PRODUCT_PAGES.find((p) => p.id === id);
