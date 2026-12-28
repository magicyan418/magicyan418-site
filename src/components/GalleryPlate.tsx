import type { GalleryItem } from '../types';

interface GalleryPlateProps {
  item: GalleryItem;
  className?: string;
}

const SUNLIT_PALETTES: Record<GalleryItem['motif'], [string, string, string]> = {
  horizon: ['#e9dfd0', '#c7d3c9', '#c96442'],
  window:  ['#f4ede1', '#d8e3da', '#c96442'],
  desk:    ['#efe7da', '#cbd5cc', '#b89352'],
  ripples: ['#e4ece7', '#9eb9a8', '#5f8470'],
  ridges:  ['#ede6d9', '#a9c0b2', '#5f8470'],
  prism:   ['#f5efe4', '#7fc8c8', '#c96442'],
};

export function GalleryPlate({ item, className = '' }: GalleryPlateProps) {
  if (item.imageUrl) {
    return (
      <img
        src={item.imageUrl}
        alt={item.title}
        loading="lazy"
        className={`w-full h-full object-cover ${className}`}
      />
    );
  }

  const [bg, mid, accent] = SUNLIT_PALETTES[item.motif] || ['#f2ece1', '#bdd0c4', '#c96442'];

  return (
    <svg viewBox="0 0 400 280" preserveAspectRatio="xMidYMid slice" className={`w-full h-full block ${className}`}>
      <defs>
        <linearGradient id={`sg-${item.id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={bg} />
          <stop offset="100%" stopColor={mid} />
        </linearGradient>
        <radialGradient id={`sr-${item.id}`} cx="64%" cy="34%" r="48%">
          <stop offset="0%" stopColor={accent} stopOpacity="0.42" />
          <stop offset="100%" stopColor={accent} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="400" height="280" fill={`url(#sg-${item.id})`} />
      <rect width="400" height="280" fill={`url(#sr-${item.id})`} />

      {item.motif === 'horizon' && (
        <>
          <line x1="0" y1="168" x2="400" y2="168" stroke={accent} strokeOpacity="0.55" strokeWidth="1.2" />
          <rect x="0" y="168" width="400" height="112" fill="#d9cbb7" fillOpacity="0.5" />
          <circle cx="268" cy="142" r="16" fill={accent} fillOpacity="0.82" />
          {Array.from({ length: 6 }, (_, i) => (
            <line key={i} x1={268 - (32 - i * 4)} x2={268 + (32 - i * 4)} y1={182 + i * 12} y2={182 + i * 12} stroke={accent} strokeOpacity={0.5 - i * 0.06} strokeWidth="2.5" strokeLinecap="round" />
          ))}
        </>
      )}

      {item.motif === 'window' && (
        <>
          {Array.from({ length: 7 }, (_, i) => (
            <polygon
              key={i}
              points={`${56 + i * 32},0 ${74 + i * 32},0 ${196 + i * 26},280 ${178 + i * 26},280`}
              fill="#fffdf8"
              fillOpacity={0.28 + (i % 3) * 0.14}
            />
          ))}
          <rect x="115" y="180" width="168" height="44" rx="4" fill="#c96442" fillOpacity="0.22" />
        </>
      )}

      {item.motif === 'desk' && (
        <>
          <rect x="74" y="146" width="252" height="82" rx="10" fill="#fffdf8" fillOpacity="0.72" />
          <rect x="94" y="164" width="146" height="46" rx="5" fill="#5f8470" fillOpacity="0.24" />
          <circle cx="282" cy="186" r="18" fill={accent} fillOpacity="0.72" />
          <path d="M276 160 C274 148 284 144 282 132" stroke="#1f1b18" strokeOpacity="0.25" fill="none" strokeWidth="1.5" />
          <path d="M288 162 C286 150 296 146 294 134" stroke="#1f1b18" strokeOpacity="0.18" fill="none" strokeWidth="1.5" />
        </>
      )}

      {item.motif === 'ripples' && (
        <>
          {[22, 48, 78, 112, 150].map((r, i) => (
            <ellipse key={r} cx="205" cy="144" rx={r} ry={r * 0.52} fill="none" stroke={accent} strokeOpacity={0.62 - i * 0.1} strokeWidth="1.5" />
          ))}
          <circle cx="205" cy="144" r="4" fill={accent} />
        </>
      )}

      {item.motif === 'ridges' && (
        <>
          <path d="M0,185 Q95,116 210,162 T400,128 L400,280 L0,280 Z" fill="#b4cabd" fillOpacity="0.75" />
          <path d="M0,214 Q130,148 248,190 T400,164 L400,280 L0,280 Z" fill="#7c9f8b" fillOpacity="0.72" />
          <path d="M0,242 Q150,196 310,228 T400,208 L400,280 L0,280 Z" fill="#527461" fillOpacity="0.82" />
        </>
      )}

      {item.motif === 'prism' && (
        <>
          <polygon points="200,56 266,188 134,188" fill="#fffdf8" fillOpacity="0.65" stroke="#1f1b18" strokeOpacity="0.45" strokeWidth="1.4" />
          <line x1="20" y1="128" x2="176" y2="128" stroke="#1f1b18" strokeOpacity="0.4" strokeWidth="2" />
          <line x1="224" y1="122" x2="395" y2="88" stroke="#5f8470" strokeOpacity="0.78" strokeWidth="2.8" />
          <line x1="224" y1="130" x2="395" y2="132" stroke="#b89352" strokeOpacity="0.72" strokeWidth="2.4" />
          <line x1="224" y1="138" x2="395" y2="176" stroke="#c96442" strokeOpacity="0.82" strokeWidth="2.8" />
        </>
      )}
    </svg>
  );
}
