import { useState } from 'react';
import { Copy, ExternalLink } from 'lucide-react';
import { FRIENDS, SITE_SWAP_INFO } from '../data/site';

interface FriendsPageProps {
  onNotify: (msg: string) => void;
}

export function FriendsPage({ onNotify }: FriendsPageProps) {
  const [activeId, setActiveId] = useState(FRIENDS[0].id);
  const active = FRIENDS.find((f) => f.id === activeId) || FRIENDS[0];

  const cx = 200;
  const cy = 190;
  const maxR = 148;

  const paletteColor = (idx: number) => (idx % 3 === 0 ? '#c96442' : idx % 3 === 1 ? '#5f8470' : '#b89352');

  const nodes = FRIENDS.map((f, idx) => {
    const rad = (f.angle * Math.PI) / 180;
    const dist = f.orbit * maxR;
    return { ...f, drawColor: paletteColor(idx), x: cx + Math.cos(rad) * dist, y: cy + Math.sin(rad) * dist };
  });

  const copySwap = () => {
    const text = `名称: ${SITE_SWAP_INFO.name}\n链接: ${SITE_SWAP_INFO.url}\n简介: ${SITE_SWAP_INFO.desc}\n头像: ${SITE_SWAP_INFO.avatar}`;
    navigator.clipboard?.writeText(text).catch(() => {});
    onNotify('已复制 magicyan418 的友链信息');
  };

  return (
    <section className="max-w-6xl mx-auto space-y-12">
      <div className="gsap-item pb-7 border-b border-[var(--line)]">
        <div className="font-mono-tech text-xs tracking-wider text-[var(--sage)] mb-2">
          FRIENDS · 邻近书桌与友链
        </div>
        <h2 className="font-serif-ed text-4xl sm:text-5xl text-[var(--ink)]">
          朋友们的小站<span className="italic text-[var(--coral)]">星图</span>
        </h2>
        <p className="text-sm text-[var(--ink-muted)] mt-2">
          悬停或点击轨道节点点亮连线，欢迎热爱写代码、摄影与写作的朋友交换链接。
        </p>
      </div>

      <div className="gsap-item grid lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 flex justify-center">
          <div className="w-full max-w-[430px] rounded-3xl border border-[var(--line)] bg-[var(--surface)] shadow-sm p-4">
            <svg viewBox="0 0 400 380" className="w-full h-auto">
              {[0.44, 0.68, 0.92].map((r) => (
                <circle
                  key={r}
                  cx={cx}
                  cy={cy}
                  r={r * maxR}
                  fill="none"
                  stroke="#d9cfc0"
                  strokeDasharray="4 5"
                />
              ))}

              {nodes.map((n) => {
                const isAct = n.id === activeId;
                return (
                  <line
                    key={`l-${n.id}`}
                    x1={cx}
                    y1={cy}
                    x2={n.x}
                    y2={n.y}
                    stroke={isAct ? n.drawColor : '#e3dacb'}
                    strokeWidth={isAct ? 2 : 1}
                    className="transition-all duration-300"
                  />
                );
              })}

              <circle cx={cx} cy={cy} r="25" fill="#fffdf9" stroke="#c96442" strokeWidth="1.8" />
              <text x={cx} y={cy + 4} textAnchor="middle" fill="#1f1b18" fontSize="11" fontWeight="600" fontFamily="monospace">
                418
              </text>

              {nodes.map((n) => {
                const isAct = n.id === activeId;
                return (
                  <g
                    key={n.id}
                    onMouseEnter={() => setActiveId(n.id)}
                    onClick={() => setActiveId(n.id)}
                    className="cursor-pointer"
                  >
                    {isAct && <circle cx={n.x} cy={n.y} r="25" fill={n.drawColor} fillOpacity="0.14" />}
                    <circle
                      cx={n.x}
                      cy={n.y}
                      r={isAct ? 17 : 13}
                      fill="#fffdf9"
                      stroke={n.drawColor}
                      strokeWidth={isAct ? 2.2 : 1.4}
                    />
                    <text
                      x={n.x}
                      y={n.y + 4}
                      textAnchor="middle"
                      fill="#1f1b18"
                      fontSize="11"
                      fontWeight="500"
                      fontFamily="monospace"
                    >
                      {n.initial}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        <div className="lg:col-span-5 space-y-5">
          <div className="p-6 rounded-3xl border border-[var(--line)] bg-[var(--surface)] shadow-sm space-y-4">
            <div className="flex items-center justify-between font-mono-tech text-xs">
              <span className="px-2.5 py-0.5 rounded-full bg-[var(--sage-soft)] text-[var(--sage)]">{active.tag}</span>
              <span className="text-[var(--ink-muted)]">ORBIT {Math.round(active.orbit * 100)} AU</span>
            </div>
            <div>
              <h3 className="font-serif-ed text-3xl text-[var(--ink)]">{active.name}</h3>
              <div className="font-mono-tech text-xs text-[var(--coral)] mt-1">{active.handle}</div>
            </div>
            <p className="text-sm text-[var(--ink-body)] leading-relaxed">{active.desc}</p>
            <a
              href={active.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--coral)] hover:bg-[#b55636] text-white text-xs font-medium transition"
            >
              前往拜访 <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          <div className="p-5 rounded-2xl border border-dashed border-[var(--coral)]/45 bg-[var(--coral-soft)]/50 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-mono-tech text-xs font-medium text-[var(--coral)]">交换友链 / 本站信息</span>
              <button
                onClick={copySwap}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--coral)] text-[11px] text-[var(--ink)] cursor-pointer"
              >
                <Copy className="w-3 h-3" /> 一键复制
              </button>
            </div>
            <div className="font-mono-tech text-xs text-[var(--ink-body)] space-y-1">
              <div>name: <span className="text-[var(--ink)]">{SITE_SWAP_INFO.name}</span></div>
              <div>url: <span className="text-[var(--coral)]">{SITE_SWAP_INFO.url}</span></div>
              <div>desc: <span>{SITE_SWAP_INFO.desc}</span></div>
            </div>
          </div>
        </div>
      </div>

      <div className="gsap-item pt-8 border-t border-[var(--line)] grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {nodes.map((f) => (
          <a
            key={f.id}
            href={f.url}
            target="_blank"
            rel="noreferrer"
            onMouseEnter={() => setActiveId(f.id)}
            className="paper-card p-4 rounded-2xl flex items-start gap-3.5"
          >
            <span
              className="w-10 h-10 rounded-full flex items-center justify-center font-mono-tech text-xs border-2 shrink-0 bg-[var(--bg)] font-medium"
              style={{ borderColor: f.drawColor, color: f.drawColor }}
            >
              {f.initial}
            </span>
            <div className="min-w-0">
              <div className="font-serif-ed text-lg text-[var(--ink)] truncate">{f.name}</div>
              <div className="font-mono-tech text-[11px] text-[var(--ink-muted)] truncate">{f.handle}</div>
              <p className="text-xs text-[var(--ink-body)] mt-1 line-clamp-2">{f.desc}</p>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}
