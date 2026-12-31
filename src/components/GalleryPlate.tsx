import { useEffect, useRef, useState } from 'react';
import { CircleDot, Play, Volume2, VolumeX } from 'lucide-react';
import type { GalleryItem } from '../types';

interface GalleryPlateProps {
  item: GalleryItem;
  r2BaseUrl?: string;
  inLightbox?: boolean;
  className?: string;
}

const SUNLIT_PALETTES: Record<NonNullable<GalleryItem['motif']>, [string, string, string]> = {
  horizon: ['#e9dfd0', '#c7d3c9', '#c96442'],
  window:  ['#f4ede1', '#d8e3da', '#c96442'],
  desk:    ['#efe7da', '#cbd5cc', '#b89352'],
  ripples: ['#e4ece7', '#9eb9a8', '#5f8470'],
  ridges:  ['#ede6d9', '#a9c0b2', '#5f8470'],
  prism:   ['#f5efe4', '#7fc8c8', '#c96442'],
};

function joinR2Url(key?: string, r2PublicBaseUrl?: string): string | undefined {
  if (!key || !r2PublicBaseUrl) return undefined;
  return `${r2PublicBaseUrl.replace(/\/+$/, '')}/${key.replace(/^\/+/, '')}`;
}

export function resolveGalleryImageUrl(
  item: GalleryItem,
  r2PublicBaseUrl?: string,
  useThumb = false
): string | undefined {
  if (useThumb && item.thumbKey && r2PublicBaseUrl) {
    return joinR2Url(item.thumbKey, r2PublicBaseUrl);
  }
  if (item.imageUrl) return item.imageUrl;
  return joinR2Url(item.r2Key, r2PublicBaseUrl);
}

export function resolveGalleryLiveVideoUrl(item: GalleryItem, r2PublicBaseUrl?: string): string | undefined {
  if (item.liveVideoUrl) return item.liveVideoUrl;
  return joinR2Url(item.liveVideoKey, r2PublicBaseUrl);
}

export function resolveGalleryVideoUrl(item: GalleryItem, r2PublicBaseUrl?: string): string | undefined {
  if (item.videoUrl) return item.videoUrl;
  return joinR2Url(item.videoKey, r2PublicBaseUrl);
}

export function getGalleryMediaKind(item: GalleryItem, r2PublicBaseUrl?: string): 'image' | 'live' | 'video' {
  if (item.mediaType === 'video' || resolveGalleryVideoUrl(item, r2PublicBaseUrl)) return 'video';
  if (item.mediaType === 'live' || resolveGalleryLiveVideoUrl(item, r2PublicBaseUrl)) return 'live';
  return 'image';
}

export function GalleryPlate({
  item,
  r2BaseUrl,
  inLightbox = false,
  className = '',
}: GalleryPlateProps) {
  const imageSrc = resolveGalleryImageUrl(item, r2BaseUrl, !inLightbox);
  const liveVideoSrc = resolveGalleryLiveVideoUrl(item, r2BaseUrl);
  const videoSrc = resolveGalleryVideoUrl(item, r2BaseUrl);
  const kind = getGalleryMediaKind(item, r2BaseUrl);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [livePlaying, setLivePlaying] = useState(false);
  const [muted, setMuted] = useState(true);

  useEffect(() => {
    setLivePlaying(false);
    setMuted(true);
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
    }
  }, [item.id, inLightbox]);

  const startLive = () => {
    const v = videoRef.current;
    if (!v) return;
    setLivePlaying(true);
    v.currentTime = 0;
    v.play().catch(() => {
      setLivePlaying(false);
    });
  };

  const stopLive = () => {
    const v = videoRef.current;
    setLivePlaying(false);
    if (v) {
      v.pause();
      v.currentTime = 0;
    }
  };

  // Standalone short video
  if (kind === 'video' && videoSrc) {
    if (inLightbox) {
      return (
        <video
          src={videoSrc}
          poster={imageSrc}
          controls
          playsInline
          autoPlay
          className={`w-full h-full object-contain bg-[#1b1714] ${className}`}
        />
      );
    }
    return (
      <div className="relative w-full h-full overflow-hidden bg-[#1b1714]">
        {imageSrc ? (
          <img
            src={imageSrc}
            alt={item.title}
            loading="lazy"
            decoding="async"
            className={`w-full h-full object-cover ${className}`}
          />
        ) : (
          <video
            src={videoSrc}
            muted
            playsInline
            preload="metadata"
            className={`w-full h-full object-cover ${className}`}
          />
        )}
        <span className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#1f1b18]/65 backdrop-blur-sm text-[#f6f1e8] font-mono-tech text-[10px] tracking-wider">
          <Play className="w-2.5 h-2.5 fill-current" /> VIDEO
        </span>
      </div>
    );
  }

  // Phone Live Photo (static image + companion short video on hover / long-press / toggle)
  if (kind === 'live' && imageSrc && liveVideoSrc) {
    return (
      <div
        className="relative w-full h-full overflow-hidden select-none"
        onPointerEnter={(e) => {
          if (!inLightbox && e.pointerType === 'mouse') startLive();
        }}
        onPointerLeave={(e) => {
          if (!inLightbox && e.pointerType === 'mouse') stopLive();
        }}
        onPointerDown={(e) => {
          if (!inLightbox && e.pointerType !== 'mouse') startLive();
        }}
        onPointerUp={(e) => {
          if (!inLightbox && e.pointerType !== 'mouse') stopLive();
        }}
        onPointerCancel={() => {
          if (!inLightbox) stopLive();
        }}
      >
        <img
          src={imageSrc}
          alt={item.title}
          loading={inLightbox ? 'eager' : 'lazy'}
          decoding="async"
          className={
            inLightbox
              ? `max-w-full max-h-[68dvh] w-auto h-auto object-contain block ${className}`
              : `w-full h-auto block object-cover ${className}`
          }
        />

        <video
          ref={videoRef}
          src={liveVideoSrc}
          poster={imageSrc}
          muted={muted}
          playsInline
          loop={inLightbox}
          preload="metadata"
          onEnded={() => {
            if (!inLightbox) setLivePlaying(false);
          }}
          className={`absolute inset-0 w-full h-full object-contain transition-opacity duration-300 ${
            livePlaying ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        />

        {/* Tactile frosted LIVE pill */}
        <button
          type="button"
          onClick={(e) => {
            if (!inLightbox) return;
            e.stopPropagation();
            if (livePlaying) stopLive();
            else startLive();
          }}
          title={inLightbox ? '点击播放/停止实况' : '悬停或长按播放实况'}
          className={`absolute top-2.5 left-2.5 z-10 inline-flex items-center gap-1 px-2 py-0.5 rounded-full backdrop-blur-md font-mono-tech text-[10px] tracking-wider transition ${
            inLightbox ? 'cursor-pointer' : 'pointer-events-none'
          } ${
            livePlaying
              ? 'bg-[var(--coral)]/90 text-white shadow-sm'
              : 'bg-[#fbf8f3]/82 text-[#1f1b18] border border-[#1f1b18]/12'
          }`}
        >
          <CircleDot className={`w-3 h-3 ${livePlaying ? 'animate-pulse' : ''}`} />
          {livePlaying ? 'LIVE · 播放中' : 'LIVE'}
        </button>

        {/* Optional mute toggle inside lightbox */}
        {inLightbox && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setMuted((m) => !m);
            }}
            title={muted ? '开启实况声音' : '静音'}
            className="absolute top-2.5 right-2.5 z-10 p-1.5 rounded-full bg-[#fbf8f3]/82 backdrop-blur-md border border-[#1f1b18]/12 text-[#1f1b18] hover:border-[var(--coral)] transition cursor-pointer"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
        )}
      </div>
    );
  }

  // Standard image (JPG / PNG / WebP / GIF / animated WebP)
  if (imageSrc) {
    return (
      <img
        src={imageSrc}
        alt={item.title}
        loading={inLightbox ? 'eager' : 'lazy'}
        decoding="async"
        className={
          inLightbox
            ? `max-w-full max-h-[68dvh] w-auto h-auto object-contain block ${className}`
            : `w-full h-auto block ${className}`
        }
      />
    );
  }

  const [bg, mid, accent] = SUNLIT_PALETTES[item.motif || 'horizon'] || ['#f2ece1', '#bdd0c4', '#c96442'];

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
