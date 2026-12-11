import React, { useId, useMemo } from 'react';
import { packInfo } from './catalog';
import { Bottle, DairyDefs, EN_FONT, HI_FONT, Jar, LOGO, Tin } from './dairyShapes';

// A drawn pack picture in the product's colour, showing the size the visitor picked: a pouch for 500 g–10 kg, a woven
// sack for 25 kg, and for the coming-soon dairy products a ghee jar, a 5 litre ghee tin or a milk bottle.
// Stands in for real pack photos until those exist. Drawn in the page itself, so it adds no download.

const NAMES = {
  atta: { hi: 'चक्की आटा', en: 'CHAKKI ATTA' },
  rice: { hi: 'चावल', en: 'LONG GRAIN RICE' },
  'gram-dal': { hi: 'चना दाल', en: 'CHANA DAL' },
  besan: { hi: 'बेसन', en: 'BESAN' },
  daliya: { hi: 'दलिया', en: 'DALIYA' },
};

// What shows through the pouch window.
const GRAINS = {
  flour: { base: '#E9D5B0', bits: [['#B88E55', 0.9, 0.9], ['#F7ECD6', 1.1, 1.1], ['#CFAE7A', 0.7, 0.7]], n: 70 },
  besan: { base: '#EFD07A', bits: [['#E0B94E', 0.8, 0.8], ['#F8E4A6', 1, 1]], n: 60 },
  rice: { base: '#EFEADC', bits: [['#FFFFFF', 5.2, 1.6, '#DDD5C0']], n: 26 },
  dal: { base: '#DDA531', bits: [['#F3C84A', 3.3, 2.8, '#C98F17'], ['#EDBB3A', 3, 2.6, '#C98F17']], n: 30 },
  daliya: { base: '#D6B987', bits: [['#C59D62', 2, 1.4], ['#E8D2A6', 1.8, 1.3], ['#B98F57', 1.4, 1]], n: 46 },
};

// Small fixed pseudo-random sequence, so every render draws the same grains.
function seq(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function GrainPattern({ id, kind }) {
  const g = GRAINS[kind] || GRAINS.flour;
  const items = useMemo(() => {
    const r = seq(kind.length * 977 + 13);
    return Array.from({ length: g.n }, (_, i) => {
      const [fill, rx, ry, stroke] = g.bits[i % g.bits.length];
      return { x: r() * 60, y: r() * 40, a: r() * 180, fill, rx: rx * (0.8 + r() * 0.4), ry: ry * (0.8 + r() * 0.4), stroke };
    });
  }, [kind, g]);
  return (
    <pattern id={id} width="60" height="40" patternUnits="userSpaceOnUse">
      <rect width="60" height="40" fill={g.base} />
      {items.map((b, i) => (
        <ellipse
          key={i}
          cx={b.x}
          cy={b.y}
          rx={b.rx}
          ry={b.ry}
          fill={b.fill}
          stroke={b.stroke || 'none'}
          strokeWidth={b.stroke ? 0.5 : 0}
          transform={`rotate(${b.a.toFixed(0)} ${b.x.toFixed(1)} ${b.y.toFixed(1)})`}
        />
      ))}
    </pattern>
  );
}


const POUCH = 'M66 34 H254 C258 120 262 220 262 300 Q262 334 230 338 H90 Q58 334 58 300 C58 220 62 120 66 34 Z';
const SACK = 'M60 56 Q58 40 76 42 L244 42 Q262 40 260 56 C264 150 268 250 268 318 Q268 346 242 348 L78 348 Q52 346 52 318 C52 250 56 150 60 56 Z';

function Pouch({ uid, p, info }) {
  const name = NAMES[p.id] || { hi: p.hi.name, en: p.en.name.toUpperCase() };
  const hiSize = name.hi.length > 6 ? 28 : 34;
  return (
    <g>
      <path d={POUCH} fill={`url(#${uid}-kraft)`} />
      <path d={POUCH} fill="#000" filter={`url(#${uid}-paper)`} opacity="0.5" clipPath={`url(#${uid}-clip)`} />
      <g clipPath={`url(#${uid}-clip)`}>
        {/* heat seal and zip */}
        <rect x="50" y="34" width="220" height="22" fill="#fff" opacity="0.13" />
        <rect x="50" y="34" width="220" height="22" fill={`url(#${uid}-crimp)`} />
        <path d="M60 66 H262" stroke="#5a3d1f" strokeOpacity="0.28" strokeWidth="1.6" />
        <path d="M60 68.5 H262" stroke="#fff" strokeOpacity="0.25" strokeWidth="1" />
        <path d="M70 318 Q160 334 250 318" stroke="#5a3d1f" strokeOpacity="0.22" strokeWidth="1.4" fill="none" />
      </g>
      <path d="M254 58 l7 4 -7 4" fill="none" stroke="#5a3d1f" strokeOpacity="0.35" strokeWidth="1.2" />

      {/* label */}
      <image href={LOGO} x="124" y="78" width="72" height="63" />
      <rect x="70" y="150" width="180" height="66" fill={p.tone} />
      <rect x="70" y="153" width="180" height="1" fill="#E7C46A" opacity="0.8" />
      <rect x="70" y="212" width="180" height="1" fill="#E7C46A" opacity="0.8" />
      <text x="160" y={hiSize > 30 ? 188 : 186} textAnchor="middle" fontFamily={HI_FONT} fontWeight="700" fontSize={hiSize} fill="#FFF8E7">
        {name.hi}
      </text>
      <text x="160" y="206" textAnchor="middle" fontFamily={EN_FONT} fontWeight="600" fontSize="9.5" letterSpacing="2.4" fill="#FFF8E7" opacity="0.88">
        {name.en}
      </text>

      {/* window showing the grain */}
      <rect x="100" y="228" width="120" height="54" rx="27" fill={`url(#${uid}-grain)`} />
      <rect x="100" y="228" width="120" height="54" rx="27" fill={`url(#${uid}-glass)`} />
      <rect x="100" y="228" width="120" height="54" rx="27" fill="none" stroke="#3b2a17" strokeOpacity="0.25" strokeWidth="1.2" />

      <text x="160" y="301" textAnchor="middle" fontFamily={HI_FONT} fontWeight="600" fontSize="11" fill={p.tone}>
        {p.packLine.hi}
      </text>
      <text x="160" y="318" textAnchor="middle" fontFamily={EN_FONT} fontWeight="600" fontSize="6.4" letterSpacing="1.6" fill={p.tone} opacity="0.8">
        MADHU GRAINS · BAINGANIYA, MP
      </text>

      {/* weight badge */}
      <g transform="rotate(-10 236 258)">
        <circle cx="236" cy="258" r="25" fill="#C29200" />
        <circle cx="236" cy="258" r="21" fill="none" stroke="#FFF3C4" strokeOpacity="0.7" strokeWidth="1" />
        <text x="236" y="263" textAnchor="middle" fontFamily={EN_FONT} fontWeight="800" fontSize={info.kg < 1 ? 12 : 14} fill="#fff">
          {info.en}
        </text>
      </g>
      <path d={POUCH} fill={`url(#${uid}-shade)`} />
    </g>
  );
}

function Sack({ uid, p, info }) {
  const name = NAMES[p.id] || { hi: p.hi.name, en: p.en.name.toUpperCase() };
  const hiSize = name.hi.length > 6 ? 34 : 42;
  return (
    <g>
      <path d={SACK} fill="#F2EEE3" />
      <g clipPath={`url(#${uid}-sclip)`}>
        <rect x="40" y="30" width="240" height="330" fill={`url(#${uid}-weave)`} />
        <path d="M54 60 H266" stroke="#B5AC97" strokeWidth="1.4" strokeDasharray="5 3" />
        <path d="M54 64 H266" stroke="#B5AC97" strokeWidth="1" strokeOpacity="0.6" />
        {/* print */}
        <g opacity="0.92">
          <image href={LOGO} x="124" y="80" width="72" height="63" />
          <text x="160" y="196" textAnchor="middle" fontFamily={HI_FONT} fontWeight="700" fontSize={hiSize} fill={p.tone}>
            {name.hi}
          </text>
          <text x="160" y="218" textAnchor="middle" fontFamily={EN_FONT} fontWeight="700" fontSize="10.5" letterSpacing="2.6" fill={p.tone}>
            {name.en}
          </text>
          <rect x="92" y="232" width="136" height="2" fill={p.tone} />
          <rect x="92" y="237" width="136" height="1" fill={p.tone} />
          <text x="160" y="282" textAnchor="middle" fontFamily={HI_FONT} fontWeight="800" fontSize="34" fill={p.tone}>
            25 किलो
          </text>
          <text x="160" y="302" textAnchor="middle" fontFamily={EN_FONT} fontWeight="700" fontSize="9" letterSpacing="2.4" fill={p.tone}>
            25 KG · BULK
          </text>
          <text x="160" y="326" textAnchor="middle" fontFamily={EN_FONT} fontWeight="600" fontSize="6.4" letterSpacing="1.6" fill={p.tone} opacity="0.8">
            MADHU GRAINS · BAINGANIYA, MP
          </text>
        </g>
        <rect x="40" y="30" width="240" height="330" fill={`url(#${uid}-weave)`} opacity="0.6" />
      </g>
      <path d={SACK} fill={`url(#${uid}-shade)`} />
      <path d="M60 56 Q56 46 66 42" stroke="#C9C1AD" strokeWidth="2" fill="none" />
      <path d="M260 56 Q264 46 254 42" stroke="#C9C1AD" strokeWidth="2" fill="none" />
    </g>
  );
}

// How big each shape is drawn for a given size, and how wide its shadow is.
function shapeFor(product, info) {
  if (product.kind === 'ghee') {
    if (info.litres >= 5) return { shape: 'tin', scale: 1, shadow: 106 };
    return { shape: 'jar', scale: info.litres < 1 ? 0.8 : 0.92, shadow: 92 };
  }
  if (product.kind === 'milk') return { shape: 'bottle', scale: info.litres < 1 ? 0.8 : 0.94, shadow: 80 };
  if (info.bulk) return { shape: 'sack', scale: 1, shadow: 118 };
  // Bigger packs are drawn a little bigger, so changing the weight visibly changes the pack.
  return { shape: 'pouch', scale: Math.min(1, 0.8 + Math.log10(info.kg * 10 + 1) * 0.1), shadow: 104 };
}

const SHAPES = { pouch: Pouch, sack: Sack, jar: Jar, tin: Tin, bottle: Bottle };

const PackShot = ({ product, pack, className = '', title }) => {
  const uid = `pk${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const info = packInfo(pack || product.packs[0]);
  const { shape, scale, shadow } = shapeFor(product, info);
  const Shape = SHAPES[shape];
  return (
    <svg
      className={`packshot ${className}`}
      viewBox="24 22 272 344"
      role="img"
      aria-label={title || `${product.en.name} ${info.en} pack`}
    >
      <defs>
        <linearGradient id={`${uid}-kraft`} x1="0" x2="1">
          <stop offset="0" stopColor="#A98258" />
          <stop offset="0.16" stopColor="#C8A177" />
          <stop offset="0.36" stopColor="#DDBC93" />
          <stop offset="0.62" stopColor="#C9A175" />
          <stop offset="1" stopColor="#9A7350" />
        </linearGradient>
        <linearGradient id={`${uid}-shade`} x1="0" x2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0.22" />
          <stop offset="0.12" stopColor="#000" stopOpacity="0.02" />
          <stop offset="0.32" stopColor="#fff" stopOpacity="0.16" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.86" stopColor="#000" stopOpacity="0.04" />
          <stop offset="1" stopColor="#000" stopOpacity="0.24" />
        </linearGradient>
        <linearGradient id={`${uid}-glass`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.45" />
          <stop offset="0.35" stopColor="#fff" stopOpacity="0.05" />
          <stop offset="1" stopColor="#000" stopOpacity="0.12" />
        </linearGradient>
        <pattern id={`${uid}-crimp`} width="3" height="22" patternUnits="userSpaceOnUse">
          <rect width="1" height="22" fill="#5a3d1f" opacity="0.14" />
        </pattern>
        <pattern id={`${uid}-weave`} width="4" height="4" patternUnits="userSpaceOnUse">
          <rect width="4" height="2" fill="#8C8370" opacity="0.07" />
          <rect width="2" height="4" fill="#fff" opacity="0.16" />
        </pattern>
        {product.kind ? <DairyDefs uid={uid} p={product} /> : <GrainPattern id={`${uid}-grain`} kind={product.grain || 'flour'} />}
        <filter id={`${uid}-paper`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="7" result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0.22 0" />
        </filter>
        <filter id={`${uid}-blur`} x="-20%" y="-200%" width="140%" height="500%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
        <clipPath id={`${uid}-clip`}>
          <path d={POUCH} />
        </clipPath>
        <clipPath id={`${uid}-sclip`}>
          <path d={SACK} />
        </clipPath>
      </defs>

      <ellipse cx="160" cy="352" rx={shadow * scale} ry="11" fill="#2b1d0e" opacity="0.28" filter={`url(#${uid}-blur)`} />
      <g className="packshot-body" key={shape} style={{ transform: `scale(${scale})` }}>
        <Shape uid={uid} p={product} info={info} />
      </g>
    </svg>
  );
};

export default PackShot;
