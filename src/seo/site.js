// Business facts used by search engines (page tags and schema.org data). Keep them true and in one place.
// Wording rules (FSSAI Advertising & Claims Regulations 2018, Organic Foods Regulations 2017): do not describe the
// products as organic, pure, fresh, natural, premium, best, chemical-free or healthy, and make no nutrition claims.

export const SITE_URL = 'https://madhugrains.com';
export const SITE_NAME = 'Madhu Grains';
export const DEFAULT_IMAGE = '/images/og-image.jpg';

export const BUSINESS = {
  name: 'Madhu Grains',
  alternateName: 'मधु ग्रेन्स',
  phone: '+91-7489254540',
  phoneDisplay: '+91 74892 54540',
  email: 'amitpatelgurjar07@gmail.com',
  address: {
    village: 'Bainganiya',
    tehsil: 'Sohagpur',
    district: 'Narmadapuram',
    state: 'Madhya Pradesh',
    pin: '461771',
    country: 'IN',
  },
  // From the Google Maps plus code on the contact page (Q7QR+W63).
  geo: { lat: 22.7898, lng: 78.2906 },
  foundingYear: '2026',
  instagram: 'https://www.instagram.com/madhugrains/',
  // Towns near the farm that searches like "atta near me" come from.
  nearbyTowns: ['Pipariya', 'Sohagpur', 'Narmadapuram', 'Itarsi', 'Bankhedi', 'Gadarwara', 'Bhopal'],
};

// Pages pass their canonical form: no trailing slash, except folders such as the blog list ("/blog/").
export const fullUrl = (path = '/') => SITE_URL + path;
export const fullImage = (src = DEFAULT_IMAGE) => (src.startsWith('http') ? src : SITE_URL + src);

const postalAddress = () => ({
  '@type': 'PostalAddress',
  streetAddress: `Village ${BUSINESS.address.village}, Tehsil ${BUSINESS.address.tehsil}`,
  addressLocality: BUSINESS.address.village,
  addressRegion: BUSINESS.address.state,
  postalCode: BUSINESS.address.pin,
  addressCountry: BUSINESS.address.country,
});

export const ORG_ID = `${SITE_URL}/#organization`;

export const organizationSchema = () => ({
  '@context': 'https://schema.org',
  '@type': 'Organization',
  '@id': ORG_ID,
  name: BUSINESS.name,
  alternateName: BUSINESS.alternateName,
  url: SITE_URL,
  logo: fullImage('/images/logo.png'),
  foundingDate: BUSINESS.foundingYear,
  email: BUSINESS.email,
  telephone: BUSINESS.phone,
  address: postalAddress(),
  sameAs: [BUSINESS.instagram],
  contactPoint: [
    {
      '@type': 'ContactPoint',
      telephone: BUSINESS.phone,
      contactType: 'sales',
      areaServed: 'IN',
      availableLanguage: ['Hindi', 'English'],
    },
  ],
});

export const localBusinessSchema = () => ({
  '@context': 'https://schema.org',
  '@type': ['LocalBusiness', 'Store'],
  '@id': `${SITE_URL}/#business`,
  name: BUSINESS.name,
  alternateName: BUSINESS.alternateName,
  description:
    'Family farm business in Bainganiya, Narmadapuram (MP) selling stone chakki atta, long grain rice, chana dal, besan and daliya in 1 kg to 25 kg packs, for homes and for wholesale buyers.',
  url: SITE_URL,
  image: fullImage(DEFAULT_IMAGE),
  logo: fullImage('/images/logo.png'),
  telephone: BUSINESS.phone,
  email: BUSINESS.email,
  address: postalAddress(),
  geo: { '@type': 'GeoCoordinates', latitude: BUSINESS.geo.lat, longitude: BUSINESS.geo.lng },
  hasMap: 'https://maps.google.com/?q=Q7QR+W63,+Bainganiya,+Madhya+Pradesh+461771',
  areaServed: [
    { '@type': 'State', name: 'Madhya Pradesh' },
    ...BUSINESS.nearbyTowns.map((name) => ({ '@type': 'City', name })),
  ],
  parentOrganization: { '@id': ORG_ID },
  sameAs: [BUSINESS.instagram],
});

export const websiteSchema = () => ({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  '@id': `${SITE_URL}/#website`,
  url: SITE_URL,
  name: SITE_NAME,
  inLanguage: ['en-IN', 'hi-IN'],
  publisher: { '@id': ORG_ID },
});

export const breadcrumbSchema = (items) => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: items.map((it, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: it.name,
    item: fullUrl(it.path),
  })),
});

export const faqSchema = (faqs) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqs.map((f) => ({
    '@type': 'Question',
    name: f.q,
    acceptedAnswer: { '@type': 'Answer', text: f.a },
  })),
});
