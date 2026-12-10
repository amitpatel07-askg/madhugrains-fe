// Shop data for the product cards, pack pictures and the order list.
// The long product text (intro, steps, FAQs) stays in src/seo/productPages.js; this file adds what a shop card needs.
//
// Wording rules (FSSAI Advertising & Claims Regulations 2018): no organic, pure, fresh, natural, premium, best,
// authentic, traditional or chemical-free; no health or nutrition claims; no ratings, reviews, "best seller" or
// discounts we cannot back up.
import { PRODUCT_PAGES } from '../seo/productPages';

// ── PRICES ──────────────────────────────────────────────────────────────────────────────────────────────
// Fill in the selling price (₹) for each pack when it is decided, e.g. '5 Kg Pack': 260.
// Leave a pack at null and its card shows "Ask today's rate" instead of a price.
// mrp is optional: set it only if the printed MRP is higher than the selling price (it is then shown struck through).
export const PRICES = {
  atta: { '1 Kg Pack': null, '5 Kg Pack': null, '10 Kg Pack': null, '25 Kg Bulk': null },
  rice: { '1 Kg Pack': null, '5 Kg Pack': null, '10 Kg Pack': null, '25 Kg Bulk': null },
  'gram-dal': { '500g Pack': null, '1 Kg Pack': null, '5 Kg Pack': null, '25 Kg Bulk': null },
  besan: { '500g Pack': null, '1 Kg Pack': null, '5 Kg Pack': null, '25 Kg Bulk': null },
  daliya: { '500g Pack': null, '1 Kg Pack': null, '5 Kg Pack': null, '25 Kg Bulk': null },
};
export const MRP = {};
// ────────────────────────────────────────────────────────────────────────────────────────────────────────

// Per-product look and short shop text. tone = label colour on the pack, tint = card background.
const SHOP = {
  atta: {
    category: 'flour',
    tone: '#7A4A12',
    tint: '#F4E6CF',
    grain: 'flour',
    tag: { en: 'Our signature', hi: 'हमारी पहचान' },
    line: { en: 'Stone chakki · Bran included', hi: 'पत्थर की चक्की · चोकर समेत' },
    packLine: { en: 'Stone chakki', hi: 'पत्थर की चक्की' },
    origin: { en: 'Wheat from our farm in Bainganiya', hi: 'बैंगनिया के हमारे खेत का गेहूं' },
    video: '/videos/grinding.mp4',
  },
  rice: {
    category: 'rice',
    tone: '#2E5B2E',
    tint: '#E9EFDD',
    grain: 'rice',
    tag: { en: 'From our farm', hi: 'हमारे खेत से' },
    line: { en: 'Long grain · Cleaned & sorted', hi: 'लंबा दाना · साफ़ और छंटा' },
    packLine: { en: 'Long grain', hi: 'लंबा दाना' },
    origin: { en: 'Grown on our farm in Bainganiya', hi: 'बैंगनिया के हमारे खेत में उगा' },
    video: '/videos/harvesting.mp4',
  },
  'gram-dal': {
    category: 'dal',
    tone: '#A55A06',
    tint: '#F8EBC9',
    grain: 'dal',
    tag: { en: 'For dhabas too', hi: 'ढाबों के लिए भी' },
    line: { en: 'Split chana · Cleaned & sorted', hi: 'दला हुआ चना · साफ़ और छंटी' },
    packLine: { en: 'Split chana', hi: 'दला हुआ चना' },
    origin: { en: 'Chana from farms around Bainganiya', hi: 'बैंगनिया के आसपास के खेतों का चना' },
    video: '/videos/cleaning.mp4',
  },
  besan: {
    category: 'flour',
    tone: '#8E6A07',
    tint: '#F7EDC6',
    grain: 'besan',
    tag: { en: 'Fine grind', hi: 'बारीक पिसा' },
    line: { en: 'Ground from chana dal · Smooth', hi: 'चना दाल से पिसा · मुलायम' },
    packLine: { en: 'From chana dal', hi: 'चना दाल से' },
    origin: { en: 'Chana from farms around Bainganiya', hi: 'बैंगनिया के आसपास के खेतों का चना' },
    video: '/videos/grinding.mp4',
  },
  daliya: {
    category: 'flour',
    tone: '#5B4426',
    tint: '#EFE6D6',
    grain: 'daliya',
    tag: { en: 'Our farm wheat', hi: 'हमारे खेत का गेहूं' },
    line: { en: 'Broken wheat · Cleaned & sorted', hi: 'टूटा गेहूं · साफ़ और छंटा' },
    packLine: { en: 'Broken wheat', hi: 'टूटा गेहूं' },
    origin: { en: 'Wheat from our farm in Bainganiya', hi: 'बैंगनिया के हमारे खेत का गेहूं' },
    video: '/videos/cleaning.mp4',
  },
};

export const CATEGORIES = [
  { key: 'all', en: 'All', hi: 'सब' },
  { key: 'flour', en: 'Atta, Besan & Daliya', hi: 'आटा, बेसन, दलिया' },
  { key: 'rice', en: 'Rice', hi: 'चावल' },
  { key: 'dal', en: 'Dal', hi: 'दाल' },
  { key: 'bulk', en: '25 kg bulk', hi: '25 किलो बोरी' },
];

// '5 Kg Pack' -> { en: '5 kg', hi: '5 किलो', kg: 5 }
export function packInfo(pack) {
  const m = /^(\d+)\s*(g|kg)/i.exec(pack.replace(/\s+/g, ' '));
  const n = m ? Number(m[1]) : 1;
  const grams = m && m[2].toLowerCase() === 'g';
  return {
    key: pack,
    kg: grams ? n / 1000 : n,
    bulk: /bulk/i.test(pack),
    en: grams ? `${n} g` : `${n} kg`,
    hi: grams ? `${n} ग्राम` : `${n} किलो`,
  };
}

export const SHOP_PRODUCTS = PRODUCT_PAGES.map((p) => ({ ...p, ...SHOP[p.id] }));
export const shopProduct = (id) => SHOP_PRODUCTS.find((p) => p.id === id);

export const priceOf = (id, pack) => PRICES[id]?.[pack] ?? null;
export const mrpOf = (id, pack) => MRP[id]?.[pack] ?? null;
export const rupees = (n) => `₹${Number(n).toLocaleString('en-IN')}`;

// Default pack to show on a card: the most common household size.
export const defaultPack = (p) => p.packs.find((k) => /^5\s*kg/i.test(k)) || p.packs[0];
