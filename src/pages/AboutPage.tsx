import { useState } from 'react';
import { ExternalLink, FileText, Github } from 'lucide-react';
import { AVATAR_URL, CAPABILITIES, RESUME_URL, TIMELINE } from '../data/site';

interface AboutPageProps {
  onNotify: (msg: string) => void;
}

export function AboutPage({ onNotify }: AboutPageProps) {
  const [activeCap, setActiveCap] = useState(CAPABILITIES[0].id);
  const cap = CAPABILITIES.find((c) => c.id === activeCap) || CAPABILITIES[0];

  const cx = 130;
  const cy = 120;
  const r = 74;
  const capNodes = CAPABILITIES.map((c) => {
    const rad = (c.angle * Math.PI) / 180;
    return { ...c, x: cx + Math.cos(rad) * r, y: cy + Math.sin(rad) * r };
  });
  const polyPoints = capNodes.map((n) => `${n.x.toFixed(1)},${n.y.toFixed(1)}`).join(' ');

  return (
    <section className="grid lg:grid-cols-12 gap-12 items-start">
      <div className="lg:col-span-5 lg:sticky lg:top-28 gsap-item space-y-6">
        <div className="font-mono-tech text-xs tracking-wider text-[var(--sage)]">
          ABOUT · 关于我
        </div>

        <div className="relative p-7 rounded-3xl border border-[var(--line)] bg-[var(--surface)] shadow-sm space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div className="w-[72px] h-[72px] rounded-full overflow-hidden ring-2 ring-[#F2CC7B]/80 ring-offset-2 ring-offset-[var(--surface)] bg-[#FFCC00] shadow-sm shrink-0">
              <img
                src={AVATAR_URL}
                alt="magicyan418 头像"
                className="w-full h-full object-cover scale-[1.06]"
              />
            </div>
            <button
              onClick={() => onNotify('04·18 · 慢节奏探索，保持好奇，无限进步 ✨')}
              title="点击印章"
              className="seal-418 px-3 py-1.5 rounded-lg font-mono-tech text-xs tracking-widest cursor-pointer leading-tight"
            >
              04·18
              <br />
              YAN
            </button>
          </div>
          <div>
            <h2 className="font-serif-ed text-4xl text-[var(--ink)]">
              magicyan<span className="italic text-[var(--coral)]">418</span>
            </h2>
            <p className="text-sm text-[var(--ink-muted)] mt-1">AI 应用开发工程师 · 3年+ · 前端与桌面客户端</p>
            <p className="font-serif-ed italic text-sm text-[var(--coral)] mt-2">
              “慢节奏探索，保持好奇，无限进步。”
            </p>
          </div>
          <p className="text-sm text-[var(--ink-body)] leading-relaxed">
            平时有点宅，爱听音乐，打打三角洲行动、王者荣耀，也在英雄联盟里坚持康复训练中。希望自己越来越好、拥有更多爱好。代码里长期做 React / TypeScript / Next.js 与 LLM、RAG、Agent 落地，也喜欢折腾桌面端和 3D 交互——<span className="text-[var(--ink)] font-medium">magic</span> 是魔法与无限可能，<span className="text-[var(--ink)] font-medium">yan</span> 是我的姓氏，<span className="text-[var(--ink)] font-medium">418</span> 是生日。
          </p>
          <div className="flex flex-wrap gap-1.5">
            {['有点宅', '听音乐', '三角洲行动', '王者荣耀', 'LOL 康复训练中', '无限进步'].map((tag) => (
              <span
                key={tag}
                className="px-2.5 py-0.5 rounded-full bg-[var(--bg-soft)] border border-[var(--line)] font-mono-tech text-[11px] text-[var(--ink-body)]"
              >
                {tag}
              </span>
            ))}
          </div>
          <div className="flex flex-wrap gap-2.5 pt-1">
            <a
              href={RESUME_URL}
              target="_blank"
              rel="noreferrer"
              className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-[var(--coral)] hover:bg-[#b55636] text-white text-xs font-medium transition shadow-xs"
            >
              <FileText className="w-3.5 h-3.5" />
              查看在线简历
              <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href="https://github.com/magicyan418"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full border border-[var(--line-strong)] hover:border-[var(--sage)] bg-[var(--bg)] text-[var(--ink)] text-xs font-medium transition"
            >
              <Github className="w-3.5 h-3.5" />
              GitHub
            </a>
          </div>
          <div className="pt-4 border-t border-[var(--line)] grid grid-cols-2 gap-4 font-mono-tech text-xs">
            <div>
              <div className="text-[var(--ink-muted)]">LOCATION</div>
              <div className="text-[var(--ink)] mt-0.5 font-medium">四川 · 成都</div>
            </div>
            <div>
              <div className="text-[var(--ink-muted)]">STATUS</div>
              <div className="text-[var(--sage)] mt-0.5 font-medium">慢节奏探索 · 找机会中</div>
            </div>
          </div>
        </div>
      </div>

      <div className="lg:col-span-7 space-y-12">
        <div className="gsap-item">
          <h3 className="font-serif-ed text-2xl text-[var(--ink)] mb-6">
            轨迹 / <span className="italic text-[var(--coral)]">Timeline</span>
          </h3>
          <div className="border-l-2 border-[var(--line-strong)] ml-2 space-y-8 pl-7">
            {TIMELINE.map((t, i) => (
              <div key={t.year} className="relative">
                <span
                  className={`absolute -left-[34px] top-1.5 w-3 h-3 rounded-full ${
                    i === 0
                      ? 'bg-[var(--coral)] ring-4 ring-[var(--coral-soft)]'
                      : 'bg-[var(--surface)] border-2 border-[var(--sage)]'
                  }`}
                />
                <div className="font-mono-tech text-xs text-[var(--coral)] font-medium">{t.year}</div>
                <div className="font-serif-ed text-xl text-[var(--ink)] mt-0.5">{t.title}</div>
                <div className="text-sm text-[var(--ink-body)] mt-1">{t.desc}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="gsap-item pt-8 border-t border-[var(--line)]">
          <div className="flex items-center justify-between mb-5">
            <h3 className="font-serif-ed text-2xl text-[var(--ink)]">
              关注维度 / <span className="italic text-[var(--sage)]">Interests</span>
            </h3>
            <span className="font-mono-tech text-xs text-[var(--ink-muted)]">悬停 / 点击</span>
          </div>
          <div className="grid sm:grid-cols-12 gap-6 items-center">
            <div className="sm:col-span-5 flex justify-center">
              <svg viewBox="0 0 260 240" className="w-56 h-52">
                <circle cx={cx} cy={cy} r={r} fill="none" stroke="#d9cfc0" strokeDasharray="3 3" />
                <circle cx={cx} cy={cy} r={r * 0.5} fill="none" stroke="#e6ddd0" />
                <polygon
                  points={polyPoints}
                  fill="rgba(95,132,112,0.12)"
                  stroke="#5f8470"
                  strokeWidth="1.2"
                />
                {capNodes.map((n) => {
                  const active = n.id === activeCap;
                  return (
                    <g key={n.id} onClick={() => setActiveCap(n.id)} className="cursor-pointer">
                      <line
                        x1={cx}
                        y1={cy}
                        x2={n.x}
                        y2={n.y}
                        stroke={active ? '#c96442' : '#d9cfc0'}
                        strokeWidth={active ? 1.8 : 1}
                      />
                      <circle cx={n.x} cy={n.y} r={active ? 7.5 : 4.5} fill={active ? '#c96442' : '#5f8470'} />
                    </g>
                  );
                })}
                <circle cx={cx} cy={cy} r="3.5" fill="#1f1b18" />
              </svg>
            </div>
            <div className="sm:col-span-7 space-y-2">
              {CAPABILITIES.map((c) => {
                const active = c.id === activeCap;
                return (
                  <button
                    key={c.id}
                    onClick={() => setActiveCap(c.id)}
                    onMouseEnter={() => setActiveCap(c.id)}
                    className={`w-full text-left py-2.5 px-3 rounded-lg border-b border-[var(--line)] flex items-center justify-between gap-2 transition cursor-pointer ${
                      active ? 'bg-[var(--coral-soft)]/70 border-b-[var(--coral)]' : 'hover:bg-[var(--bg-soft)]/60'
                    }`}
                  >
                    <span className={`text-sm font-medium ${active ? 'text-[var(--ink)]' : 'text-[var(--ink-muted)]'}`}>
                      {c.label}
                    </span>
                    <span className={`font-mono-tech text-xs ${active ? 'text-[var(--coral)]' : 'text-[var(--ink-muted)]'}`}>
                      {c.tag}
                    </span>
                  </button>
                );
              })}
              <p className="pt-3 text-xs text-[var(--sage)] leading-relaxed">{cap.note}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
