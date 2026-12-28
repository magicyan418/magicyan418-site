import { useMemo, useState } from 'react';
import { ArrowUpRight, ExternalLink, GitFork, Github, Star } from 'lucide-react';
import { ARCHIVE_REPOS, PROJECTS } from '../data/site';
import { ProjectArtwork } from '../components/ProjectArtwork';

const CATEGORY_ORDER = ['全部', '效率工具', 'AI 与互动', '3D 与创意'];

function hostnameOf(url?: string): string {
  if (!url) return '';
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

export function ProjectsPage() {
  const [view, setView] = useState<'gallery' | 'index'>('gallery');
  const [category, setCategory] = useState('全部');

  const liveProjects = useMemo(() => PROJECTS.filter((p) => !!p.demoUrl), []);

  const filtered = useMemo(() => {
    if (category === '全部') return liveProjects;
    return liveProjects.filter((p) => p.category === category);
  }, [category, liveProjects]);

  return (
    <section>
      <div className="gsap-item flex flex-wrap items-end justify-between gap-4 pb-7 border-b border-[var(--line)]">
        <div>
          <div className="font-mono-tech text-xs tracking-wider text-[var(--sage)] mb-2">
            DEPLOYMENTS · VERCEL 线上项目快照
          </div>
          <h2 className="font-serif-ed text-4xl sm:text-5xl text-[var(--ink)]">
            做过的一些<span className="italic text-[var(--coral)]">小东西</span>
          </h2>
          <p className="text-sm text-[var(--ink-muted)] mt-2">
            展示 {liveProjects.length} 个已上线部署的原创项目（封面为真实网页截图），点击卡片直达线上站点；其余无部署链接仓库收录在下方「更多仓库足迹」。
          </p>
        </div>

        <div className="inline-flex rounded-full border border-[var(--line)] p-1 bg-[var(--bg-soft)] text-xs font-medium">
          <button
            onClick={() => setView('gallery')}
            className={`px-3.5 py-1.5 rounded-full transition cursor-pointer ${
              view === 'gallery' ? 'bg-[var(--surface)] text-[var(--ink)] shadow-xs' : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
          >
            快照视图
          </button>
          <button
            onClick={() => setView('index')}
            className={`px-3.5 py-1.5 rounded-full transition cursor-pointer ${
              view === 'index' ? 'bg-[var(--surface)] text-[var(--ink)] shadow-xs' : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
          >
            清单视图
          </button>
        </div>
      </div>

      <div className="gsap-item flex flex-wrap items-center justify-between gap-3 py-4 border-b border-[var(--line)]">
        <div className="flex items-center gap-5 overflow-x-auto whitespace-nowrap">
          {CATEGORY_ORDER.map((c) => {
            const count = c === '全部' ? liveProjects.length : liveProjects.filter((p) => p.category === c).length;
            return (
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
                <span className="font-mono-tech text-[11px] opacity-65">{count}</span>
              </button>
            );
          })}
        </div>

        <a
          href="https://github.com/magicyan418?tab=repositories"
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1.5 font-mono-tech text-xs text-[var(--ink-muted)] hover:text-[var(--coral)] transition"
        >
          查看全部 31 个仓库 <ExternalLink className="w-3 h-3" />
        </a>
      </div>

      {view === 'index' ? (
        <div className="gsap-item mt-4">
          {filtered.map((p) => (
            <div
              key={p.id}
              className="grid grid-cols-12 gap-3 items-center py-4 border-b border-[var(--line)] hover:bg-[var(--surface)]/75 px-3 transition rounded-lg"
            >
              <span className="col-span-2 sm:col-span-1 font-mono-tech text-xs text-[var(--coral)]">{p.idx}</span>
              <a
                href={p.demoUrl}
                target="_blank"
                rel="noreferrer"
                className="col-span-10 sm:col-span-4 font-serif-ed text-xl text-[var(--ink)] hover:text-[var(--coral)] transition truncate"
              >
                {p.title}
              </a>
              <span className="hidden sm:block sm:col-span-3 font-mono-tech text-xs text-[var(--ink-muted)] truncate">
                {hostnameOf(p.demoUrl)}
              </span>
              <span className="col-span-6 sm:col-span-2 font-mono-tech text-xs text-[var(--ink-muted)] flex items-center gap-2.5">
                {typeof p.stars === 'number' && p.stars > 0 && (
                  <span className="inline-flex items-center gap-1 text-[var(--brass)]">
                    <Star className="w-3 h-3" /> {p.stars}
                  </span>
                )}
                <span>{p.category}</span>
              </span>
              <div className="col-span-6 sm:col-span-2 flex justify-end items-center gap-3 text-xs font-mono-tech">
                {p.repoUrl && (
                  <a
                    href={p.repoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[var(--ink-muted)] hover:text-[var(--ink)] transition"
                    title="源码仓库"
                  >
                    源码
                  </a>
                )}
                <a
                  href={p.demoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[var(--coral)] hover:underline"
                >
                  访问 <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((p) => (
            <article
              key={p.id}
              className="gsap-item group paper-card rounded-2xl overflow-hidden flex flex-col justify-between"
            >
              {/* Vercel-style Browser Frame Screenshot */}
              <a
                href={p.demoUrl}
                target="_blank"
                rel="noreferrer"
                className="block border-b border-[var(--line)] bg-[var(--bg)]"
              >
                <div className="flex items-center justify-between gap-2 px-3 py-2 bg-[var(--bg-soft)]/80 border-b border-[var(--line)]/70">
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="w-2 h-2 rounded-full bg-[#d9856c]/75" />
                    <span className="w-2 h-2 rounded-full bg-[#cfb27c]/85" />
                    <span className="w-2 h-2 rounded-full bg-[#7a9c87]/75" />
                  </div>
                  <span className="font-mono-tech text-[10px] text-[var(--ink-muted)] truncate">
                    {hostnameOf(p.demoUrl)}
                  </span>
                  <span className="w-2 h-2 rounded-full bg-[#5F8470] shrink-0" title="Live" />
                </div>

                <div className="relative aspect-[16/10] overflow-hidden bg-[#f2ece1]">
                  {p.previewImage ? (
                    <img
                      src={p.previewImage}
                      alt={`${p.title} 网页截图`}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover object-top transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <ProjectArtwork artType={p.artType} />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-[#1f1b18]/0 group-hover:bg-[#1f1b18]/8 transition-colors duration-300" />
                </div>
              </a>

              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-mono-tech text-[11px] text-[var(--sage)]">{p.category}</span>
                    <div className="flex items-center gap-2 font-mono-tech text-[11px] text-[var(--ink-muted)]">
                      {typeof p.stars === 'number' && p.stars > 0 && (
                        <span className="inline-flex items-center gap-0.5 text-[var(--brass)]">
                          <Star className="w-3 h-3" /> {p.stars}
                        </span>
                      )}
                      {typeof p.forks === 'number' && p.forks > 0 && (
                        <span className="inline-flex items-center gap-0.5">
                          <GitFork className="w-3 h-3" /> {p.forks}
                        </span>
                      )}
                      <span>{p.year}</span>
                    </div>
                  </div>
                  <a
                    href={p.demoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-serif-ed text-xl text-[var(--ink)] group-hover:text-[var(--coral)] transition leading-snug block"
                  >
                    {p.title}
                  </a>
                  <p className="text-xs text-[var(--ink-body)] mt-1.5 leading-relaxed line-clamp-2">
                    {p.subtitle}
                  </p>
                </div>

                <div className="pt-3 border-t border-[var(--line)] flex items-center justify-between gap-3">
                  {p.repoUrl ? (
                    <a
                      href={p.repoUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 font-mono-tech text-[11px] text-[var(--ink-muted)] hover:text-[var(--ink)] transition"
                    >
                      <Github className="w-3.5 h-3.5" /> 源码
                    </a>
                  ) : (
                    <span />
                  )}
                  <a
                    href={p.demoUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[var(--coral)] hover:translate-x-0.5 transition"
                  >
                    访问站点 <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Archive / No-Live-URL & Early Repositories */}
      <div className="gsap-item mt-16 pt-8 border-t border-[var(--line)]">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-6">
          <div>
            <div className="font-mono-tech text-xs tracking-wider text-[var(--ink-muted)]">
              ARCHIVE · 暂无在线部署与早期开源关注
            </div>
            <h3 className="font-serif-ed text-2xl text-[var(--ink)] mt-1">更多仓库足迹</h3>
          </div>
          <a
            href="https://github.com/magicyan418"
            target="_blank"
            rel="noreferrer"
            className="text-xs font-mono-tech text-[var(--coral)] hover:underline"
          >
            github.com/magicyan418 ↗
          </a>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {ARCHIVE_REPOS.map((repo) => (
            <a
              key={repo.name}
              href={repo.url}
              target="_blank"
              rel="noreferrer"
              className="group p-4 rounded-2xl border border-[var(--line)] bg-[var(--surface)]/70 hover:border-[var(--coral)] transition flex flex-col justify-between gap-3"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-tech text-sm text-[var(--ink)] group-hover:text-[var(--coral)] transition truncate">
                    {repo.name}
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 text-[var(--ink-muted)] shrink-0 opacity-60 group-hover:opacity-100" />
                </div>
                <p className="text-xs text-[var(--ink-muted)] mt-1.5 leading-relaxed">{repo.desc}</p>
              </div>
              <div className="flex items-center gap-3 font-mono-tech text-[11px] text-[var(--sage)]">
                <span>{repo.lang}</span>
                <span className="text-[var(--ink-muted)]">{repo.year}</span>
              </div>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
