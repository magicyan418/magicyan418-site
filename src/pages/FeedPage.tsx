import { useEffect, useState } from 'react';
import { Sparkles, Terminal } from 'lucide-react';
import { FEED_ITEMS } from '../data/site';

const TAGS = ['全部', '折腾', '灵感', '读书', '碎片'] as const;
const STORAGE_KEY = 'magicyan418-feed-likes';

export function FeedPage() {
  const [tag, setTag] = useState<(typeof TAGS)[number]>('全部');
  const [liked, setLiked] = useState<Record<string, boolean>>({});

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) setLiked(JSON.parse(saved));
    } catch {
      // ignore
    }
  }, []);

  const toggleLike = (id: string) => {
    setLiked((prev) => {
      const next = { ...prev, [id]: !prev[id] };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const list = tag === '全部' ? FEED_ITEMS : FEED_ITEMS.filter((f) => f.tag === tag);

  return (
    <section className="max-w-2xl mx-auto">
      <div className="gsap-item pb-7 border-b border-[var(--line)]">
        <div className="font-mono-tech text-xs tracking-wider text-[var(--sage)] mb-2">
          FEED · 日常碎片与动态
        </div>
        <h2 className="font-serif-ed text-4xl sm:text-5xl text-[var(--ink)]">
          片刻<span className="italic text-[var(--coral)]">动态</span>
        </h2>
        <p className="text-sm text-[var(--ink-muted)] mt-2">
          随手记下不值得单独开长文的灵感、小片段与瞬间。
        </p>
        <div className="flex flex-wrap gap-2 mt-5">
          {TAGS.map((t) => (
            <button
              key={t}
              onClick={() => setTag(t)}
              className={`px-3.5 py-1 rounded-full font-mono-tech text-xs border transition cursor-pointer ${
                tag === t
                  ? 'border-[var(--sage)] bg-[var(--sage)] text-white'
                  : 'border-[var(--line)] bg-[var(--surface)] text-[var(--ink-muted)] hover:border-[var(--coral)]'
              }`}
            >
              #{t}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8 relative pl-7 border-l-2 border-dashed border-[var(--line-strong)] space-y-7">
        {list.map((item) => {
          const isLiked = !!liked[item.id];
          return (
            <article
              key={item.id}
              className="gsap-item relative paper-card rounded-2xl p-5 space-y-3"
            >
              <span className="absolute -left-[35px] top-6 w-3 h-3 rounded-full bg-[var(--bg)] border-2 border-[var(--coral)]" />
              <div className="flex flex-wrap items-center justify-between gap-2 font-mono-tech text-xs">
                <div className="flex items-center gap-2.5 text-[var(--ink-muted)]">
                  <span className="text-[var(--coral)] font-medium">{item.date}</span>
                  <span>{item.time}</span>
                  <span className="px-2 py-0.5 rounded-full bg-[var(--sage-soft)] text-[var(--sage)]">#{item.tag}</span>
                </div>
                <span className="text-[11px] text-[var(--ink-muted)]">{item.mood}</span>
              </div>

              <p className="text-[15px] text-[var(--ink-body)] leading-[1.85]">{item.content}</p>

              {item.quote && (
                <blockquote className="border-l-2 border-[var(--coral)] pl-4 py-1.5 font-serif-ed italic text-[var(--ink)] bg-[var(--coral-soft)]/60 rounded-r-lg">
                  “{item.quote}”
                </blockquote>
              )}

              {item.code && (
                <div className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#231f1c] font-mono-tech text-xs text-[#f4eee4] overflow-x-auto">
                  <Terminal className="w-3.5 h-3.5 text-[#e3977d] shrink-0" />
                  <code>{item.code}</code>
                </div>
              )}

              <div className="pt-1">
                <button
                  onClick={() => toggleLike(item.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-mono-tech text-xs border transition cursor-pointer ${
                    isLiked
                      ? 'border-[var(--coral)] bg-[var(--coral-soft)] text-[var(--coral)]'
                      : 'border-[var(--line)] text-[var(--ink-muted)] hover:text-[var(--ink)] hover:border-[var(--coral)]'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  {isLiked ? '已点亮星标 · 1' : '点亮星标'}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
