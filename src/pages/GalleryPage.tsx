import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { GALLERY_ITEMS } from '../data/site';
import { GalleryPlate } from '../components/GalleryPlate';

const SERIES = ['全部', '光影', '城市', '桌面', '自然'] as const;

export function GalleryPage() {
  const [series, setSeries] = useState<(typeof SERIES)[number]>('全部');
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const items = series === '全部' ? GALLERY_ITEMS : GALLERY_ITEMS.filter((g) => g.series === series);
  const current = activeIndex !== null ? items[activeIndex] : null;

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

  return (
    <section>
      <div className="gsap-item flex flex-wrap items-end justify-between gap-4 pb-8 border-b border-[var(--line)]">
        <div>
          <div className="font-mono-tech text-xs tracking-wider text-[var(--sage)] mb-2">
            GALLERY · 拍立得相片墙
          </div>
          <h2 className="font-serif-ed text-4xl sm:text-5xl text-[var(--ink)]">
            光影与<span className="italic text-[var(--coral)]">相册</span>
          </h2>
          <p className="text-sm text-[var(--ink-muted)] mt-2">
            暖纸白边拍立得错落布局，在 <code className="font-mono-tech text-[var(--coral)] bg-[var(--bg-soft)] px-1.5 py-0.5 rounded">src/data/site.ts</code> 填入 <code className="font-mono-tech text-[var(--coral)] bg-[var(--bg-soft)] px-1.5 py-0.5 rounded">imageUrl</code> 即可换上你的真实照片。
          </p>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto whitespace-nowrap">
          {SERIES.map((s) => (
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
            <div
              className={`overflow-hidden rounded-xs ${
                item.aspect === 'tall' ? 'aspect-[4/5]' : item.aspect === 'wide' ? 'aspect-[16/10]' : 'aspect-square'
              }`}
            >
              <GalleryPlate
                item={item}
                className="transition-transform duration-700 group-hover:scale-105"
              />
            </div>
            <figcaption className="mt-3.5 space-y-1">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-serif-ed text-lg text-[var(--ink)]">{item.title}</span>
                <span className="text-[11px] text-[var(--sage)] font-medium shrink-0">{item.series}</span>
              </div>
              <div className="font-mono-tech text-[10px] text-[var(--ink-muted)]">
                {item.camera} · {item.exif}
              </div>
            </figcaption>
          </figure>
        ))}
      </div>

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

              <div className="w-full max-w-3xl max-h-full aspect-[16/10] bg-[var(--surface)] p-3 rounded-lg border border-[var(--line)] shadow-xl overflow-hidden">
                <GalleryPlate item={current} />
              </div>

              <button
                onClick={() => setActiveIndex((activeIndex + 1) % items.length)}
                aria-label="下一张"
                className="absolute right-0 sm:right-4 z-10 p-2.5 rounded-full bg-[var(--surface)] border border-[var(--line-strong)] hover:border-[var(--coral)] text-[var(--ink)] shadow-sm cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            <div className="max-w-3xl w-full mx-auto text-center space-y-1 shrink-0">
              <h3 className="font-serif-ed text-xl sm:text-2xl text-[var(--ink)]">{current.title}</h3>
              <p className="text-sm text-[var(--ink-body)]">{current.caption}</p>
              <div className="font-mono-tech text-xs text-[var(--ink-muted)] pt-1">
                {current.location} · {current.camera} · {current.exif}
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
