import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, Cloud, MapPin, Tag, X } from 'lucide-react';
import { GALLERY_ITEMS, R2_GALLERY_CONFIG } from '../data/site';
import { GalleryPlate } from '../components/GalleryPlate';
import type { GalleryItem } from '../types';

export function GalleryPage() {
  const [sourceItems, setSourceItems] = useState<GalleryItem[]>(GALLERY_ITEMS);
  const [manifestLoaded, setManifestLoaded] = useState(false);
  const [series, setSeries] = useState('全部');
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [tagsExpanded, setTagsExpanded] = useState(false);
  const [activeLocation, setActiveLocation] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  // 可选：从 Cloudflare R2 的 gallery.json 动态加载相册元数据（零数据库）
  useEffect(() => {
    const manifestUrl = R2_GALLERY_CONFIG.manifestUrl;
    if (!manifestUrl) return;
    let cancelled = false;
    fetch(manifestUrl)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (cancelled) return;
        const list = Array.isArray(data) ? data : Array.isArray(data?.items) ? data.items : null;
        if (list && list.length > 0) {
          setSourceItems(list);
          setManifestLoaded(true);
        }
      })
      .catch(() => {
        // 保持本地 GALLERY_ITEMS 回退，不打扰用户阅读
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const seriesList = useMemo(() => {
    const unique = Array.from(new Set(sourceItems.map((g) => g.series).filter(Boolean)));
    return ['全部', ...unique];
  }, [sourceItems]);

  const allTags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of sourceItems) {
      for (const t of item.tags || []) {
        const clean = t.trim();
        if (clean) counts.set(clean, (counts.get(clean) || 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'zh-CN'))
      .map(([tag, count]) => ({ tag, count }));
  }, [sourceItems]);

  const allLocations = useMemo(() => {
    return Array.from(
      new Set(
        sourceItems
          .map((g) => g.location?.trim())
          .filter((loc): loc is string => !!loc && !loc.includes('占位'))
      )
    );
  }, [sourceItems]);

  const items = useMemo(() => {
    return sourceItems.filter((g) => {
      const okSeries = series === '全部' || g.series === series;
      const okTag = !activeTag || (g.tags || []).includes(activeTag);
      const okLoc = !activeLocation || g.location === activeLocation;
      return okSeries && okTag && okLoc;
    });
  }, [sourceItems, series, activeTag, activeLocation]);

  const current = activeIndex !== null ? items[activeIndex] : null;
  const r2Ready = !!(R2_GALLERY_CONFIG.publicBaseUrl || manifestLoaded);

  useEffect(() => {
    if (activeIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setActiveIndex(null);
      if (e.key === 'ArrowRight') setActiveIndex((i) => (i === null ? null : (i + 1) % items.length));
      if (e.key === 'ArrowLeft') setActiveIndex((i) => (i === null ? null : (i - 1 + items.length) % items.length));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeIndex, items.length]);

  const hasFilters = series !== '全部' || !!activeTag || !!activeLocation;

  return (
    <section>
      <div className="gsap-item flex flex-wrap items-end justify-between gap-4 pb-7 border-b border-[var(--line)]">
        <div>
          <div className="flex flex-wrap items-center gap-2 font-mono-tech text-xs tracking-wider text-[var(--sage)] mb-2">
            <span>GALLERY · 拍立得相片墙</span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--bg-soft)] text-[var(--ink-muted)] text-[11px]">
              <Cloud className="w-3 h-3" />
              {r2Ready ? 'Cloudflare R2 已接入' : 'R2 就绪 · 当前为占位图'}
            </span>
          </div>
          <h2 className="font-serif-ed text-4xl sm:text-5xl text-[var(--ink)]">
            光影与<span className="italic text-[var(--coral)]">相册</span>
          </h2>
          <p className="text-sm text-[var(--ink-muted)] mt-2">
            基于 Cloudflare R2 存储，支持静态图、GIF/WebP 动图、手机实况照片（<code className="font-mono-tech text-[var(--coral)] bg-[var(--bg-soft)] px-1 py-0.5 rounded">LIVE</code> 悬停/长按播放）与短视频，每条均可附带地点与标签。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {seriesList.map((s) => (
            <button
              key={s}
              onClick={() => {
                setSeries(s);
                setActiveIndex(null);
              }}
              className={`px-3.5 py-1.5 rounded-full text-xs border transition cursor-pointer ${
                series === s
                  ? 'border-[var(--coral)] bg-[var(--coral)] text-white'
                  : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink-muted)] hover:border-[var(--sage)]'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Location & Tag Filters (wrapped, zero horizontal scrollbar) */}
      {(allTags.length > 0 || allLocations.length > 0) && (
        <div className="gsap-item flex flex-wrap items-center gap-2 py-3.5 border-b border-[var(--line)]/60">
          {allLocations.length > 0 && (
            <>
              <span className="inline-flex items-center gap-1 text-[11px] font-mono-tech text-[var(--ink-muted)] mr-1">
                <MapPin className="w-3 h-3" /> 地点:
              </span>
              {allLocations.map((loc) => {
                const isAct = activeLocation === loc;
                return (
                  <button
                    key={loc}
                    onClick={() => {
                      setActiveLocation(isAct ? null : loc);
                      setActiveIndex(null);
                    }}
                    className={`px-2.5 py-1 rounded-full border text-[11px] font-mono-tech transition cursor-pointer ${
                      isAct
                        ? 'border-[var(--coral)] bg-[var(--coral)] text-white'
                        : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink-muted)] hover:border-[var(--coral)]'
                    }`}
                  >
                    {loc}
                  </button>
                );
              })}
              <span className="w-px h-3.5 bg-[var(--line)] mx-1" />
            </>
          )}

          {allTags.length > 0 && (
            <>
              <span className="inline-flex items-center gap-1 text-[11px] font-mono-tech text-[var(--ink-muted)] mr-1">
                <Tag className="w-3 h-3" /> 标签:
              </span>
              {activeTag && (
                <button
                  onClick={() => {
                    setActiveTag(null);
                    setActiveIndex(null);
                  }}
                  className="px-2.5 py-1 rounded-full bg-[var(--sage)] text-white text-[11px] font-mono-tech cursor-pointer"
                >
                  #{activeTag} ×
                </button>
              )}
              {(tagsExpanded ? allTags : allTags.slice(0, 10)).map(({ tag, count }) => {
                if (activeTag === tag) return null;
                return (
                  <button
                    key={tag}
                    onClick={() => {
                      setActiveTag(tag);
                      setActiveIndex(null);
                    }}
                    className="px-2.5 py-1 rounded-full border border-[var(--line)] bg-[var(--surface)]/75 text-[var(--ink-muted)] hover:border-[var(--sage)] hover:text-[var(--ink)] text-[11px] font-mono-tech transition cursor-pointer"
                  >
                    #{tag} <span className="opacity-60">{count}</span>
                  </button>
                );
              })}
              {allTags.length > 10 && (
                <button
                  onClick={() => setTagsExpanded((v) => !v)}
                  className="px-2 py-1 rounded-full text-[11px] font-mono-tech text-[var(--sage)] hover:text-[var(--coral)] hover:bg-[var(--bg-soft)] transition cursor-pointer"
                >
                  {tagsExpanded ? '收起标签 ▴' : `更多 +${allTags.length - 10} ▾`}
                </button>
              )}
            </>
          )}

          {hasFilters && (
            <button
              onClick={() => {
                setSeries('全部');
                setActiveTag(null);
                setActiveLocation(null);
                setActiveIndex(null);
              }}
              className="ml-auto text-[11px] font-mono-tech text-[var(--coral)] hover:underline cursor-pointer"
            >
              清空筛选
            </button>
          )}
        </div>
      )}

      {items.length === 0 ? (
        <div className="py-20 text-center text-sm text-[var(--ink-muted)] font-mono-tech">
          当前筛选条件下暂无照片。
        </div>
      ) : (
        <div className="mt-10 columns-1 sm:columns-2 lg:columns-3 gap-6 space-y-6">
          {items.map((item, idx) => (
            <figure
              key={item.id}
              onClick={() => setActiveIndex(idx)}
              className="gsap-item photo-print break-inside-avoid rounded-md p-3.5 pb-5 cursor-pointer group"
            >
              <div className="flex items-center justify-between font-mono-tech text-[10px] text-[var(--ink-muted)] mb-2 tracking-wider">
                <span>NO. {item.frameNo}</span>
                <span>{item.date}</span>
              </div>
              <div className="overflow-hidden rounded-xs bg-[var(--bg)]">
                <GalleryPlate
                  item={item}
                  r2BaseUrl={R2_GALLERY_CONFIG.publicBaseUrl}
                />
              </div>
              <figcaption className="mt-3.5 space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-serif-ed text-lg text-[var(--ink)]">{item.title}</span>
                  <span className="text-[11px] text-[var(--sage)] font-medium shrink-0">{item.series}</span>
                </div>

                {item.location && (
                  <div className="inline-flex items-center gap-1 font-mono-tech text-[11px] text-[var(--coral)]">
                    <MapPin className="w-3 h-3 shrink-0" />
                    <span>{item.location}</span>
                  </div>
                )}

                {item.tags && item.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {item.tags.slice(0, 4).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveTag(activeTag === t ? null : t);
                          setActiveIndex(null);
                        }}
                        className="px-1.5 py-0.5 rounded bg-[var(--bg-soft)] hover:bg-[var(--sage-soft)] font-mono-tech text-[10px] text-[var(--ink-muted)] hover:text-[var(--sage)] transition cursor-pointer"
                      >
                        #{t}
                      </button>
                    ))}
                  </div>
                )}

                <div className="font-mono-tech text-[10px] text-[var(--ink-muted)]">
                  {item.camera} · {item.exif}
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      )}

      {typeof document !== 'undefined' &&
        current &&
        activeIndex !== null &&
        createPortal(
          <div
            role="dialog"
            aria-label={current.title}
            className="fixed inset-0 z-[85] h-dvh max-h-dvh overflow-hidden bg-[#f6f1e8]/96 backdrop-blur-md flex flex-col justify-between p-5 sm:p-8"
          >
            <div className="flex items-center justify-between font-mono-tech text-xs text-[var(--ink-muted)] shrink-0">
              <span>
                <span className="text-[var(--coral)]">NO. {current.frameNo}</span> · {activeIndex + 1} / {items.length}
              </span>
              <button
                onClick={() => setActiveIndex(null)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[var(--surface)] border border-[var(--line-strong)] hover:border-[var(--coral)] text-[var(--ink)] cursor-pointer shadow-xs"
              >
                关闭 (ESC) <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex-1 flex items-center justify-center my-4 relative min-h-0">
              <button
                onClick={() => setActiveIndex((activeIndex - 1 + items.length) % items.length)}
                aria-label="上一张"
                className="absolute left-0 sm:left-4 z-10 p-2.5 rounded-full bg-[var(--surface)] border border-[var(--line-strong)] hover:border-[var(--coral)] text-[var(--ink)] shadow-sm cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>

              <div className="inline-flex items-center justify-center bg-[var(--surface)] p-2.5 sm:p-3 rounded-lg border border-[var(--line)] shadow-xl overflow-hidden max-w-[92vw] max-h-[70dvh]">
                <GalleryPlate
                  item={current}
                  r2BaseUrl={R2_GALLERY_CONFIG.publicBaseUrl}
                  inLightbox
                />
              </div>

              <button
                onClick={() => setActiveIndex((activeIndex + 1) % items.length)}
                aria-label="下一张"
                className="absolute right-0 sm:right-4 z-10 p-2.5 rounded-full bg-[var(--surface)] border border-[var(--line-strong)] hover:border-[var(--coral)] text-[var(--ink)] shadow-sm cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            <div className="max-w-3xl w-full mx-auto text-center space-y-2 shrink-0">
              <h3 className="font-serif-ed text-xl sm:text-2xl text-[var(--ink)]">{current.title}</h3>
              <p className="text-sm text-[var(--ink-body)]">{current.caption}</p>
              <div className="flex flex-wrap items-center justify-center gap-2 font-mono-tech text-xs text-[var(--ink-muted)] pt-0.5">
                {current.location && (
                  <span className="inline-flex items-center gap-1 text-[var(--coral)]">
                    <MapPin className="w-3.5 h-3.5" /> {current.location}
                  </span>
                )}
                <span>·</span>
                <span>{current.date}</span>
                <span>·</span>
                <span>{current.camera} · {current.exif}</span>
              </div>
              {current.tags && current.tags.length > 0 && (
                <div className="flex flex-wrap items-center justify-center gap-1.5 pt-1">
                  {current.tags.map((t) => (
                    <span
                      key={t}
                      className="px-2 py-0.5 rounded-full bg-[var(--bg-soft)] font-mono-tech text-[11px] text-[var(--sage)]"
                    >
                      #{t}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
