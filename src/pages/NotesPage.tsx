import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  GitBranch,
  List,
  Network,
  Search,
  Tag,
} from 'lucide-react';
import { CATEGORY_DESCRIPTIONS, getNoteCategories } from '../lib/notes';
import { CATEGORY_COLORS, buildNoteGraph } from '../lib/noteGraph';
import { NoteGraph } from '../components/NoteGraph';
import type { NoteItem } from '../types';

interface NotesPageProps {
  notes: NoteItem[];
  activeSlug: string | null;
  onSelectNote: (slug: string | null) => void;
}

const ITEMS_PER_PAGE = 10;

export function NotesPage({ notes, activeSlug, onSelectNote }: NotesPageProps) {
  const [viewMode, setViewMode] = useState<'graph' | 'list'>('graph');
  const [category, setCategory] = useState('全部');
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [tagsExpanded, setTagsExpanded] = useState(false);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  const categories = useMemo(() => getNoteCategories(notes), [notes]);
  const graph = useMemo(() => buildNoteGraph(notes), [notes]);
  const activeNote = activeSlug ? notes.find((n) => n.slug === activeSlug) : null;

  useEffect(() => {
    setPage(1);
  }, [category, activeTag, query]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { 全部: notes.length };
    for (const n of notes) {
      counts[n.category] = (counts[n.category] || 0) + 1;
    }
    return counts;
  }, [notes]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return notes.filter((n) => {
      const okCat = category === '全部' || n.category === category;
      const okTag = !activeTag || n.tags.some((t) => t.toLowerCase() === activeTag.toLowerCase());
      const okQ =
        !q ||
        n.title.toLowerCase().includes(q) ||
        n.excerpt.toLowerCase().includes(q) ||
        n.category.toLowerCase().includes(q) ||
        n.tags.some((t) => t.toLowerCase().includes(q)) ||
        n.raw.toLowerCase().includes(q);
      return okCat && okTag && okQ;
    });
  }, [notes, category, activeTag, query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const pagedNotes = filtered.slice((safePage - 1) * ITEMS_PER_PAGE, safePage * ITEMS_PER_PAGE);

  if (activeNote) {
    const related = graph.relatedBySlug.get(activeNote.slug) || [];
    const catColor = CATEGORY_COLORS[activeNote.category] || 'var(--sage)';

    return (
      <article className="max-w-6xl mx-auto">
        <div className="gsap-item flex flex-wrap items-center justify-between gap-3 mb-8">
          <button
            onClick={() => onSelectNote(null)}
            className="inline-flex items-center gap-2 text-xs font-mono-tech text-[var(--ink-muted)] hover:text-[var(--coral)] transition cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> 返回笔记空间
          </button>
          <button
            onClick={() => {
              setViewMode('graph');
              setCategory('全部');
              setActiveTag(null);
              onSelectNote(null);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-[var(--line)] bg-[var(--surface)] text-xs font-mono-tech text-[var(--ink-muted)] hover:border-[var(--coral)] hover:text-[var(--coral)] transition cursor-pointer"
          >
            <Network className="w-3.5 h-3.5" /> 打开全局思维图谱
          </button>
        </div>

        <header className="gsap-item pb-8 border-b border-[var(--line)]">
          <div className="flex flex-wrap items-center gap-2 mb-4">
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full font-mono-tech text-xs border border-[var(--line)] bg-[var(--surface)]"
              style={{ color: catColor }}
            >
              <span className="w-2 h-2 rounded-full" style={{ backgroundColor: catColor }} />
              {activeNote.category}
            </span>
            {activeNote.tags.slice(0, 6).map((tag) => (
              <button
                key={tag}
                onClick={() => {
                  setActiveTag(tag);
                  setCategory('全部');
                  onSelectNote(null);
                }}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--bg-soft)] hover:bg-[var(--sage-soft)] text-[var(--ink-muted)] hover:text-[var(--sage)] font-mono-tech text-[11px] transition cursor-pointer"
              >
                <Tag className="w-2.5 h-2.5" />
                {tag}
              </button>
            ))}
          </div>
          <h1 className="font-serif-ed text-3xl sm:text-5xl text-[var(--ink)] leading-tight max-w-4xl">
            {activeNote.title}
          </h1>
          <div className="flex flex-wrap gap-4 font-mono-tech text-xs text-[var(--ink-muted)] mt-5">
            <span>{activeNote.date || '日期未标注'}</span>
            <span>·</span>
            <span>{activeNote.readTime}</span>
            <span>·</span>
            <span>{related.length} 篇关联笔记</span>
            <span>·</span>
            <span>{activeNote.category === '小严同学' ? '小严同学（AI 专栏）' : 'magicyan418'}</span>
          </div>
          {activeNote.excerpt && (
            <p className="text-base text-[var(--ink-body)] mt-5 max-w-3xl leading-relaxed">
              {activeNote.excerpt}
            </p>
          )}
        </header>

        {activeNote.metrics.length > 0 && (
          <div className="gsap-item grid grid-cols-2 sm:grid-cols-4 gap-6 py-7 border-b border-[var(--line)]">
            {activeNote.metrics.map((m) => (
              <div key={m.label + m.value}>
                <div className="font-serif-ed text-3xl sm:text-4xl text-[var(--coral)]">{m.value}</div>
                <div className="text-xs text-[var(--ink-muted)] mt-1">{m.label}</div>
              </div>
            ))}
          </div>
        )}

        <div className="gsap-item grid lg:grid-cols-12 gap-10 mt-10">
          <div
            className="lg:col-span-8 md-prose bg-[var(--surface)]/75 border border-[var(--line)] rounded-3xl p-6 sm:p-10 shadow-xs overflow-hidden"
            dangerouslySetInnerHTML={{ __html: activeNote.html }}
          />

          <aside className="lg:col-span-4 lg:self-start lg:sticky lg:top-24 space-y-6">
            {/* Local Obsidian-style Graph */}
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <span className="inline-flex items-center gap-1.5 font-mono-tech text-xs tracking-wider text-[var(--coral)]">
                  <Network className="w-3.5 h-3.5" /> 局部思维图谱
                </span>
                <span className="font-mono-tech text-[11px] text-[var(--ink-muted)]">点击节点跳转</span>
              </div>
              <NoteGraph
                graph={graph}
                activeCategory="全部"
                activeTag={null}
                focusSlug={activeNote.slug}
                compact
                onSelectNote={(slug) => onSelectNote(slug)}
              />
            </div>

            {/* Related Notes Chain */}
            <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)]/80 p-4">
              <div className="inline-flex items-center gap-1.5 font-mono-tech text-xs tracking-wider text-[var(--sage)] mb-3">
                <GitBranch className="w-3.5 h-3.5" /> 关联笔记
              </div>
              {related.length === 0 ? (
                <div className="text-xs text-[var(--ink-muted)]">暂无强关联笔记</div>
              ) : (
                <div className="space-y-2.5">
                  {related.map((r) => (
                    <button
                      key={r.slug}
                      onClick={() => onSelectNote(r.slug)}
                      className="w-full text-left p-2.5 rounded-xl border border-transparent hover:border-[var(--line-strong)] hover:bg-[var(--bg)] transition cursor-pointer group"
                    >
                      <div className="text-sm font-medium text-[var(--ink)] group-hover:text-[var(--coral)] transition line-clamp-2 leading-snug">
                        {r.title}
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1.5 text-[11px] font-mono-tech text-[var(--ink-muted)]">
                        <span style={{ color: CATEGORY_COLORS[r.category] || 'var(--sage)' }}>
                          {r.category}
                        </span>
                        {r.reasons[0] && (
                          <>
                            <span>·</span>
                            <span className="truncate">{r.reasons[0]}</span>
                          </>
                        )}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Table of Contents */}
            <div className="border-l-2 border-[var(--line)] pl-5 space-y-2.5">
              <div className="font-mono-tech text-xs tracking-wider text-[var(--ink-muted)] mb-2">
                本文目录
              </div>
              {activeNote.headings.length === 0 ? (
                <div className="text-xs text-[var(--ink-muted)]">无章节目录</div>
              ) : (
                activeNote.headings.slice(0, 20).map((h) => (
                  <a
                    key={h.id}
                    href={`#${h.id}`}
                    onClick={(e) => {
                      e.preventDefault();
                      document.getElementById(h.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }}
                    className="block text-sm text-[var(--ink-muted)] hover:text-[var(--coral)] transition line-clamp-2"
                  >
                    {h.text}
                  </a>
                ))
              )}
            </div>
          </aside>
        </div>
      </article>
    );
  }

  return (
    <section className="max-w-6xl mx-auto">
      <div className="gsap-item flex flex-wrap items-end justify-between gap-4 pb-7 border-b border-[var(--line)]">
        <div>
          <div className="font-mono-tech text-xs tracking-wider text-[var(--sage)] mb-2">
            NOTES · 知识图谱与思维链
          </div>
          <h2 className="font-serif-ed text-4xl sm:text-5xl text-[var(--ink)]">
            随笔与<span className="italic text-[var(--coral)]">笔记</span>
          </h2>
          <p className="text-sm text-[var(--ink-muted)] mt-2">
            {CATEGORY_DESCRIPTIONS[category] || CATEGORY_DESCRIPTIONS['全部']}（共 {notes.length} 篇 · {graph.edges.length} 条思维连线）
          </p>
        </div>

        <div className="inline-flex rounded-full border border-[var(--line)] p-1 bg-[var(--bg-soft)] text-xs font-medium">
          <button
            onClick={() => setViewMode('graph')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full transition cursor-pointer ${
              viewMode === 'graph'
                ? 'bg-[var(--surface)] text-[var(--ink)] shadow-xs'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
          >
            <Network className="w-3.5 h-3.5" /> 思维图谱
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full transition cursor-pointer ${
              viewMode === 'list'
                ? 'bg-[var(--surface)] text-[var(--ink)] shadow-xs'
                : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
          >
            <List className="w-3.5 h-3.5" /> 目录分页
          </button>
        </div>
      </div>

      {/* Category & Search Toolbar */}
      <div className="gsap-item flex flex-wrap items-center justify-between gap-4 py-4 border-b border-[var(--line)]">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          {categories.map((c) => (
            <button
              key={c}
              onClick={() => setCategory(c)}
              className={`pb-1.5 text-sm font-medium border-b-2 transition cursor-pointer inline-flex items-baseline gap-1.5 ${
                category === c
                  ? 'border-[var(--coral)] text-[var(--ink)]'
                  : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]'
              }`}
            >
              <span>{c}</span>
              <span className="font-mono-tech text-[11px] opacity-65">{categoryCounts[c] || 0}</span>
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-[var(--ink-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索标题、标签或正文..."
              className="w-full pl-9 pr-3.5 py-1.5 rounded-full bg-[var(--surface)] border border-[var(--line)] focus:border-[var(--coral)] outline-none text-xs text-[var(--ink)] placeholder:text-[var(--ink-muted)]"
            />
          </div>
          <span className="font-mono-tech text-xs text-[var(--ink-muted)] shrink-0">
            {String(filtered.length).padStart(2, '0')} 篇
          </span>
        </div>
      </div>

      {/* Tag filter strip (wrapped, collapsible — zero horizontal scrollbar) */}
      <div className="gsap-item flex flex-wrap items-center gap-2 py-3.5 border-b border-[var(--line)]/60">
        <span className="text-[11px] font-mono-tech text-[var(--ink-muted)] mr-1">标签:</span>
        {activeTag && (
          <button
            onClick={() => setActiveTag(null)}
            className="px-2.5 py-0.5 rounded-full bg-[var(--coral)] text-white text-[11px] font-mono-tech cursor-pointer"
          >
            #{activeTag} ×
          </button>
        )}
        {(tagsExpanded ? graph.topTags : graph.topTags.slice(0, 10)).map(({ tag, count }) => {
          const isActive = activeTag === tag;
          if (isActive) return null;
          return (
            <button
              key={tag}
              onClick={() => setActiveTag(isActive ? null : tag)}
              className={`px-2.5 py-1 rounded-full border text-[11px] font-mono-tech transition cursor-pointer ${
                isActive
                  ? 'border-[var(--coral)] bg-[var(--coral)]/10 text-[var(--coral)]'
                  : 'border-[var(--line)] bg-[var(--surface)]/75 text-[var(--ink-muted)] hover:border-[var(--sage)] hover:text-[var(--ink)]'
              }`}
            >
              #{tag} <span className="opacity-55">{count}</span>
            </button>
          );
        })}
        {graph.topTags.length > 10 && (
          <button
            onClick={() => setTagsExpanded((v) => !v)}
            className="px-2.5 py-1 rounded-full text-[11px] font-mono-tech text-[var(--sage)] hover:text-[var(--coral)] hover:bg-[var(--bg-soft)] transition cursor-pointer"
          >
            {tagsExpanded ? '收起标签 ▴' : `更多 +${graph.topTags.length - 10} ▾`}
          </button>
        )}
      </div>

      {viewMode === 'graph' ? (
        <div className="gsap-item mt-6 grid lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8">
            <NoteGraph
              graph={graph}
              activeCategory={category}
              activeTag={activeTag}
              searchQuery={query}
              onSelectNote={(slug) => onSelectNote(slug)}
            />
          </div>

          <aside className="lg:col-span-4 rounded-3xl border border-[var(--line)] bg-[var(--surface)]/80 p-5">
            <div className="flex items-center justify-between mb-3">
              <span className="font-mono-tech text-xs text-[var(--sage)]">
                当前匹配 · {filtered.length} 篇
              </span>
              <span className="font-mono-tech text-[11px] text-[var(--ink-muted)]">
                {safePage}/{totalPages} 页
              </span>
            </div>

            {pagedNotes.length === 0 ? (
              <div className="py-10 text-center text-xs text-[var(--ink-muted)] font-mono-tech">
                没有匹配笔记
              </div>
            ) : (
              <div className="divide-y divide-[var(--line)]/70">
                {pagedNotes.slice(0, 8).map((n) => {
                  const deg = graph.relatedBySlug.get(n.slug)?.length || 0;
                  return (
                    <button
                      key={n.slug}
                      onClick={() => onSelectNote(n.slug)}
                      className="w-full text-left py-3 group cursor-pointer"
                    >
                      <div className="text-sm font-serif-ed text-[var(--ink)] group-hover:text-[var(--coral)] transition leading-snug line-clamp-1">
                        {n.title}
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-1 text-[11px] font-mono-tech text-[var(--ink-muted)]">
                        <span style={{ color: CATEGORY_COLORS[n.category] || 'var(--sage)' }}>
                          {n.category}
                        </span>
                        <span>{deg} 关联 · {n.date ? n.date.slice(5) : '未标注'}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-4 mt-2 border-t border-[var(--line)]">
                <button
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[var(--line)] text-xs text-[var(--ink-muted)] hover:border-[var(--coral)] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="w-3.5 h-3.5" /> 上页
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className="text-[11px] font-mono-tech text-[var(--coral)] hover:underline cursor-pointer"
                >
                  切换分页目录
                </button>
                <button
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[var(--line)] text-xs text-[var(--ink-muted)] hover:border-[var(--coral)] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                >
                  下页 <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </aside>
        </div>
      ) : (
        <div className="gsap-item mt-2">
          {pagedNotes.length === 0 ? (
            <div className="py-16 text-center text-sm text-[var(--ink-muted)] font-mono-tech">
              没有找到匹配的笔记。
            </div>
          ) : (
            <>
              {pagedNotes.map((n) => {
                const deg = graph.relatedBySlug.get(n.slug)?.length || 0;
                return (
                  <button
                    key={n.slug}
                    onClick={() => onSelectNote(n.slug)}
                    className="ledger-row w-full text-left py-5 grid grid-cols-12 gap-3 items-baseline cursor-pointer"
                  >
                    <span className="col-span-2 sm:col-span-1 font-mono-tech text-xs text-[var(--coral)]">
                      {n.idx}
                    </span>
                    <div className="col-span-10 sm:col-span-7 pr-2">
                      <div className="font-serif-ed text-xl sm:text-2xl text-[var(--ink)] leading-snug">
                        {n.title}
                      </div>
                      <div className="text-xs text-[var(--ink-muted)] mt-1.5 line-clamp-1">{n.excerpt}</div>
                    </div>
                    <div className="col-span-12 sm:col-span-4 flex sm:justify-end items-center gap-3 pl-[16.6%] sm:pl-0 font-mono-tech text-xs text-[var(--ink-muted)]">
                      <span style={{ color: CATEGORY_COLORS[n.category] || 'var(--sage)' }}>
                        {n.category}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] bg-[var(--bg-soft)] px-1.5 py-0.5 rounded">
                        <GitBranch className="w-2.5 h-2.5" /> {deg}
                      </span>
                      <span>{n.date ? n.date.slice(2) : '未标注'}</span>
                      <span className="ledger-arrow">↗</span>
                    </div>
                  </button>
                );
              })}

              {totalPages > 1 && (
                <div className="pt-8 flex flex-wrap items-center justify-center gap-2">
                  <button
                    disabled={safePage <= 1}
                    onClick={() => {
                      setPage((p) => Math.max(1, p - 1));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[var(--line)] bg-[var(--surface)] text-xs text-[var(--ink-muted)] hover:border-[var(--coral)] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" /> 上一页
                  </button>

                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((pNum) => (
                    <button
                      key={pNum}
                      onClick={() => {
                        setPage(pNum);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className={`w-8 h-8 rounded-full text-xs font-mono-tech transition cursor-pointer ${
                        pNum === safePage
                          ? 'bg-[var(--coral)] text-white shadow-xs'
                          : 'border border-[var(--line)] bg-[var(--surface)] text-[var(--ink-muted)] hover:border-[var(--coral)]'
                      }`}
                    >
                      {pNum}
                    </button>
                  ))}

                  <button
                    disabled={safePage >= totalPages}
                    onClick={() => {
                      setPage((p) => Math.min(totalPages, p + 1));
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[var(--line)] bg-[var(--surface)] text-xs text-[var(--ink-muted)] hover:border-[var(--coral)] disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
                  >
                    下一页 <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}
