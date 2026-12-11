import React from 'react';

// Drawn packs for the coming-soon dairy products, in the same 320 × 370 space as the grain pouch in PackShot:
// a glass jar for 500 ml and 1 litre ghee, a 5 litre tin, and a glass bottle for milk.
// Cow ghee is drawn golden and buffalo ghee whiter, as they look in real life.

export const HI_FONT = "'Nirmala UI', 'Noto Sans Devanagari', 'Mangal', 'Kohinoor Devanagari', sans-serif";
export const EN_FONT = "'Inter', 'Segoe UI', Arial, sans-serif";
export const LOGO = '/images/logo.webp';

const GHEE = {
  cow: { top: '#F8DD86', mid: '#EFC24C', low: '#D99C27', dots: ['#FCEBA9', '#D49A2C'] },
  buffalo: { top: '#FEFAEC', mid: '#F6EED3', low: '#E6DAB2', dots: ['#FFFFFA', '#DCCFA2'] },
};
const MILK = {
  cow: { top: '#FFFDF4', low: '#F5E9C9' },
  buffalo: { top: '#FFFFFF', low: '#ECF0EF' },
};

export function DairyDefs({ uid, p }) {
  const g = GHEE[p.fill] || GHEE.cow;
  const m = MILK[p.fill] || MILK.cow;
  return (
    <>
      <linearGradient id={`${uid}-gold`} x1="0" x2="1">
        <stop offset="0" stopColor="#7E5A0E" />
        <stop offset="0.15" stopColor="#C9A031" />
        <stop offset="0.33" stopColor="#F3DE8E" />
        <stop offset="0.55" stopColor="#D4AE40" />
        <stop offset="0.8" stopColor="#A57E1C" />
        <stop offset="1" stopColor="#6E4F0C" />
      </linearGradient>
      <linearGradient id={`${uid}-ghee`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={g.top} />
        <stop offset="0.45" stopColor={g.mid} />
        <stop offset="1" stopColor={g.low} />
      </linearGradient>
      <pattern id={`${uid}-gran`} width="14" height="12" patternUnits="userSpaceOnUse">
        <circle cx="3" cy="3" r="1.6" fill={g.dots[0]} />
        <circle cx="10" cy="5" r="1.2" fill={g.dots[1]} opacity="0.7" />
        <circle cx="6" cy="9.5" r="1.4" fill={g.dots[0]} opacity="0.8" />
        <circle cx="12.5" cy="11" r="1" fill={g.dots[1]} opacity="0.6" />
      </pattern>
      <linearGradient id={`${uid}-milk`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={m.top} />
        <stop offset="1" stopColor={m.low} />
      </linearGradient>
      <linearGradient id={`${uid}-glassh`} x1="0" x2="1">
        <stop offset="0" stopColor="#fff" stopOpacity="0.5" />
        <stop offset="0.07" stopColor="#fff" stopOpacity="0.1" />
        <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
        <stop offset="0.9" stopColor="#fff" stopOpacity="0.08" />
        <stop offset="1" stopColor="#fff" stopOpacity="0.4" />
      </linearGradient>
      <linearGradient id={`${uid}-tin`} x1="0" x2="1">
        <stop offset="0" stopColor="#8F969D" />
        <stop offset="0.12" stopColor="#C9CFD4" />
        <stop offset="0.3" stopColor="#F3F5F7" />
        <stop offset="0.55" stopColor="#D5DADE" />
        <stop offset="0.82" stopColor="#B5BCC2" />
        <stop offset="1" stopColor="#899097" />
      </linearGradient>
      <linearGradient id={`${uid}-tintop`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#F6F8F9" />
        <stop offset="1" stopColor="#BCC3C8" />
      </linearGradient>
      <linearGradient id={`${uid}-sheen`} x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#fff" stopOpacity="0.35" />
        <stop offset="0.4" stopColor="#fff" stopOpacity="0" />
        <stop offset="1" stopColor="#000" stopOpacity="0.06" />
      </linearGradient>
      <pattern id={`${uid}-knurl`} width="4" height="40" patternUnits="userSpaceOnUse">
        <rect width="1.6" height="40" fill="#000" opacity="0.18" />
      </pattern>
      <pattern id={`${uid}-pleat`} width="5" height="30" patternUnits="userSpaceOnUse">
        <rect width="1.2" height="30" fill="#000" opacity="0.16" />
      </pattern>
    </>
  );
}

function Badge({ x, y, info }) {
  const text = info.badge;
  return (
    <g transform={`rotate(-10 ${x} ${y})`}>
      <circle cx={x} cy={y} r="24" fill="#C29200" />
      <circle cx={x} cy={y} r="20" fill="none" stroke="#FFF3C4" strokeOpacity="0.7" strokeWidth="1" />
      <text x={x} y={y + 5} textAnchor="middle" fontFamily={EN_FONT} fontWeight="800" fontSize={text.length > 4 ? 11.5 : 16} fill="#fff">
        {text}
      </text>
    </g>
  );
}

const Paper = ({ uid, d }) => <path d={d} fill="#000" filter={`url(#${uid}-paper)`} opacity="0.5" />;
const ADDRESS = 'MADHU GRAINS · BAINGANIYA, MP';

// ── Glass jar (ghee 500 ml / 1 litre) ──
const JAR = 'M96 112 H224 C226 120 230 122 238 126 Q250 132 250 150 V316 Q250 344 222 344 H98 Q70 344 70 316 V150 Q70 132 82 126 C90 122 94 120 96 112 Z';
const JAR_GHEE = 'M86 138 H234 Q245 142 245 154 V316 Q245 339 222 339 H98 Q75 339 75 316 V154 Q75 142 86 138 Z';
const JAR_LABEL = 'M70 172 Q160 180 250 172 V300 Q160 308 70 300 Z';
const JAR_BAND = 'M70 222 Q160 229 250 222 V268 Q160 275 70 268 Z';

export function Jar({ uid, p, info }) {
  return (
    <g>
      <path d={JAR_GHEE} fill={`url(#${uid}-ghee)`} />
      <path d={JAR_GHEE} fill={`url(#${uid}-gran)`} opacity="0.75" />
      <ellipse cx="160" cy="140" rx="78" ry="3.5" fill="#fff" opacity="0.4" />
      <path d={JAR} fill={`url(#${uid}-glassh)`} />
      <path d={JAR} fill="none" stroke="#6B5A3A" strokeOpacity="0.35" strokeWidth="1.4" />

      <path d={JAR_LABEL} fill={`url(#${uid}-kraft)`} />
      <Paper uid={uid} d={JAR_LABEL} />
      <image href={LOGO} x="136" y="179" width="48" height="41" />
      <path d={JAR_BAND} fill={p.tone} />
      <path d="M70 225.5 Q160 232.5 250 225.5" stroke="#E7C46A" strokeOpacity="0.8" fill="none" />
      <path d="M70 264.5 Q160 271.5 250 264.5" stroke="#E7C46A" strokeOpacity="0.8" fill="none" />
      <text x="160" y="252" textAnchor="middle" fontFamily={HI_FONT} fontWeight="700" fontSize="24" fill="#FFF8E7">
        {p.hi.name}
      </text>
      <text x="160" y="265" textAnchor="middle" fontFamily={EN_FONT} fontWeight="600" fontSize="7.6" letterSpacing="2.2" fill="#FFF8E7" opacity="0.9">
        {p.en.name.toUpperCase()}
      </text>
      <text x="160" y="289" textAnchor="middle" fontFamily={HI_FONT} fontWeight="600" fontSize="10.5" fill={p.tone}>
        {p.line.hi}
      </text>
      <text x="160" y="300" textAnchor="middle" fontFamily={EN_FONT} fontWeight="600" fontSize="5.6" letterSpacing="1.4" fill={p.tone} opacity="0.8">
        {ADDRESS}
      </text>

      <rect x="79" y="152" width="7" height="150" rx="3.5" fill="#fff" opacity="0.42" />
      <rect x="235" y="160" width="3" height="120" rx="1.5" fill="#fff" opacity="0.3" />
      <path d={JAR} fill={`url(#${uid}-shade)`} />

      {/* screw lid */}
      <rect x="84" y="100" width="152" height="14" rx="3" fill={`url(#${uid}-gold)`} />
      <rect x="84" y="100" width="152" height="14" rx="3" fill="#000" opacity="0.14" />
      <rect x="86" y="62" width="148" height="44" rx="9" fill={`url(#${uid}-gold)`} />
      <rect x="88" y="68" width="144" height="34" fill={`url(#${uid}-knurl)`} />
      <rect x="92" y="64" width="136" height="3" rx="1.5" fill="#fff" opacity="0.5" />

      <Badge x={236} y={304} info={info} />
    </g>
  );
}

// ── Square tin (ghee 5 litre) ──
export function Tin({ uid, p, info }) {
  const handle = 'M100 108 C100 60 220 60 220 108';
  return (
    <g>
      <path d={handle} fill="none" stroke="#7D848B" strokeWidth="3.4" />
      <path d={handle} fill="none" stroke="#fff" strokeOpacity="0.4" strokeWidth="1" transform="translate(-0.8 -1)" />
      <rect x="136" y="62" width="48" height="13" rx="6.5" fill="#2E2A26" />
      <rect x="141" y="64.5" width="38" height="3" rx="1.5" fill="#fff" opacity="0.25" />

      <path d="M76 100 H244 L258 118 H62 Z" fill={`url(#${uid}-tintop)`} />
      <rect x="94" y="101" width="12" height="11" rx="2" fill="#9AA1A7" />
      <rect x="214" y="101" width="12" height="11" rx="2" fill="#9AA1A7" />
      <ellipse cx="200" cy="107" rx="13" ry="4" fill="#8F969C" />
      <rect x="190" y="93" width="20" height="14" rx="2.5" fill={p.tone} />
      <ellipse cx="200" cy="93.5" rx="9" ry="2.6" fill="#fff" opacity="0.35" />

      <rect x="62" y="116" width="196" height="230" rx="5" fill={`url(#${uid}-tin)`} />
      <rect x="60" y="113" width="200" height="8" rx="3" fill={`url(#${uid}-tin)`} />
      <rect x="60" y="113" width="200" height="8" rx="3" fill="#000" opacity="0.1" />
      <rect x="60" y="340" width="200" height="8" rx="3" fill={`url(#${uid}-tin)`} />
      <rect x="60" y="340" width="200" height="8" rx="3" fill="#000" opacity="0.16" />
      <path d="M64 128.5 H256" stroke="#fff" strokeOpacity="0.55" />
      <path d="M64 130.5 H256" stroke="#000" strokeOpacity="0.12" />
      <path d="M64 330.5 H256" stroke="#fff" strokeOpacity="0.55" />
      <path d="M64 332.5 H256" stroke="#000" strokeOpacity="0.12" />

      {/* printed label */}
      <rect x="76" y="138" width="168" height="186" rx="4" fill="#FFF8E7" />
      <path d="M76 164 V142 Q76 138 80 138 H240 Q244 138 244 142 V164 Z" fill={p.tone} />
      <text x="160" y="155" textAnchor="middle" fontFamily={EN_FONT} fontWeight="700" fontSize="7" letterSpacing="1.6" fill="#FFF8E7">
        {ADDRESS}
      </text>
      <image href={LOGO} x="134" y="170" width="52" height="44" />
      <text x="160" y="246" textAnchor="middle" fontFamily={HI_FONT} fontWeight="700" fontSize="28" fill={p.tone}>
        {p.hi.name}
      </text>
      <text x="160" y="262" textAnchor="middle" fontFamily={EN_FONT} fontWeight="700" fontSize="9" letterSpacing="2.4" fill={p.tone}>
        {p.en.name.toUpperCase()}
      </text>
      <rect x="100" y="272" width="120" height="1.6" fill={p.tone} />
      <rect x="100" y="276" width="120" height="0.8" fill={p.tone} />
      <text x="160" y="303" textAnchor="middle" fontFamily={HI_FONT} fontWeight="800" fontSize="26" fill={p.tone}>
        {info.hi}
      </text>
      <text x="160" y="317" textAnchor="middle" fontFamily={EN_FONT} fontWeight="700" fontSize="7.5" letterSpacing="2.2" fill={p.tone}>
        {`${info.en.toUpperCase()} TIN`}
      </text>
      <rect x="76" y="138" width="168" height="186" rx="4" fill={`url(#${uid}-sheen)`} />
      <rect x="62" y="116" width="196" height="230" rx="5" fill={`url(#${uid}-shade)`} opacity="0.6" />
    </g>
  );
}

// ── Glass bottle (milk 500 ml / 1 litre) ──
const BOTTLE = 'M134 72 H186 V100 C186 124 238 136 238 176 V318 Q238 344 212 344 H108 Q82 344 82 318 V176 C82 136 134 124 134 100 Z';
const BOTTLE_MILK = 'M138.5 90 H181.5 V102 C181.5 128 233 140 233 178 V318 Q233 339 212 339 H108 Q87 339 87 318 V178 C87 140 138.5 128 138.5 102 Z';
const BOTTLE_LABEL = 'M82 204 Q160 211 238 204 V300 Q160 307 82 300 Z';
const BOTTLE_BAND = 'M82 246 Q160 252 238 246 V284 Q160 290 82 284 Z';

export function Bottle({ uid, p, info }) {
  return (
    <g>
      <path d={BOTTLE_MILK} fill={`url(#${uid}-milk)`} />
      <path d={BOTTLE_MILK} fill={`url(#${uid}-shade)`} opacity="0.55" />
      <path d={BOTTLE} fill={`url(#${uid}-glassh)`} />
      <path d={BOTTLE} fill="none" stroke="#7D8F9C" strokeOpacity="0.55" strokeWidth="1.4" />
      <rect x="130" y="68" width="60" height="9" rx="4" fill="#EEF3F5" stroke="#7D8F9C" strokeOpacity="0.5" />

      {/* cap */}
      <rect x="128" y="46" width="64" height="26" rx="5" fill={p.tone} />
      <rect x="128" y="46" width="64" height="26" rx="5" fill={`url(#${uid}-pleat)`} />
      <rect x="132" y="49" width="56" height="4" rx="2" fill="#fff" opacity="0.35" />

      <path d={BOTTLE_LABEL} fill={`url(#${uid}-kraft)`} />
      <Paper uid={uid} d={BOTTLE_LABEL} />
      <image href={LOGO} x="140" y="210" width="40" height="34" />
      <path d={BOTTLE_BAND} fill={p.tone} />
      <text x="160" y="270" textAnchor="middle" fontFamily={HI_FONT} fontWeight="700" fontSize="19" fill="#FFF8E7">
        {p.hi.name}
      </text>
      <text x="160" y="281.5" textAnchor="middle" fontFamily={EN_FONT} fontWeight="600" fontSize="6.6" letterSpacing="2" fill="#FFF8E7" opacity="0.9">
        {p.en.name.toUpperCase()}
      </text>
      <text x="160" y="298" textAnchor="middle" fontFamily={EN_FONT} fontWeight="600" fontSize="5" letterSpacing="1.2" fill={p.tone} opacity="0.85">
        {ADDRESS}
      </text>

      <rect x="91" y="182" width="7" height="128" rx="3.5" fill="#fff" opacity="0.55" />
      <rect x="141" y="80" width="4" height="26" rx="2" fill="#fff" opacity="0.6" />
      <path d={BOTTLE} fill={`url(#${uid}-shade)`} opacity="0.7" />

      <Badge x={228} y={310} info={info} />
    </g>
  );
}
