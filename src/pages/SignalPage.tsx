import { type FormEvent, useEffect, useRef, useState } from 'react';
import { Copy, Sparkles } from 'lucide-react';
import { CHANNELS } from '../data/site';

interface SignalPageProps {
  motionPaused: boolean;
  onNotify: (msg: string) => void;
}

export function SignalPage({ motionPaused, onNotify }: SignalPageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [teaCount, setTeaCount] = useState(0);
  const [name, setName] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let t = 0;
    const draw = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.round(rect.width * dpr);
      const targetH = Math.round(rect.height * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const w = rect.width;
      const h = rect.height;
      ctx.clearRect(0, 0, w, h);

      if (!motionPaused) t += 0.032;

      ctx.strokeStyle = 'rgba(31,27,24,0.1)';
      ctx.beginPath();
      ctx.moveTo(0, h / 2);
      ctx.lineTo(w, h / 2);
      ctx.stroke();

      const waves = [
        { amp: h * 0.28, freq: 0.018, speed: 1, col: 'rgba(201,100,66,0.85)' },
        { amp: h * 0.16, freq: 0.029, speed: -1.4, col: 'rgba(95,132,112,0.75)' },
      ];
      for (const wv of waves) {
        ctx.beginPath();
        for (let x = 0; x <= w; x += 3) {
          const env = Math.sin((x / w) * Math.PI);
          const y = h / 2 + Math.sin(x * wv.freq + t * wv.speed) * wv.amp * env;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.strokeStyle = wv.col;
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [motionPaused]);

  const copyChannel = (val: string, label: string) => {
    navigator.clipboard?.writeText(val).catch(() => {});
    onNotify(`已复制 ${label}: ${val}`);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onNotify(`收到来自 ${name.trim() || '匿名访客'} 的留言！（前端演示，可接入 Formspree / Resend）`);
    setName('');
    setMsg('');
  };

  return (
    <section className="max-w-5xl mx-auto space-y-8">
      <div className="gsap-item flex flex-wrap items-end justify-between gap-4 pb-7 border-b border-[var(--line)]">
        <div>
          <div className="font-mono-tech text-xs tracking-wider text-[var(--sage)] mb-2">
            SIGNAL · 联系与留言板
          </div>
          <h2 className="font-serif-ed text-4xl sm:text-5xl text-[var(--ink)]">
            给我写一封<span className="italic text-[var(--coral)]">小纸条</span>
          </h2>
        </div>
        <div className="font-mono-tech text-xs text-[var(--sage)] flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[var(--sage)]" />
          418.00 MHz · 在线收信
        </div>
      </div>

      <div className="gsap-item rounded-3xl border border-[var(--line)] bg-[var(--surface)] shadow-sm p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 font-mono-tech text-xs text-[var(--ink-muted)]">
          <span>WARM CARRIER WAVE · 04·18</span>
          <button
            onClick={() => {
              const next = teaCount + 1;
              setTeaCount(next);
              onNotify(`04·18 星芒 · 第 ${next} 颗灵感星已点亮 ✨`);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[var(--coral)]/40 bg-[var(--coral-soft)]/70 hover:bg-[var(--coral-soft)] text-[var(--coral)] font-medium transition cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" /> 点亮一颗星 ({teaCount})
          </button>
        </div>
        <canvas
          ref={canvasRef}
          className="w-full h-36 rounded-2xl bg-[var(--bg)] border border-[var(--line)]"
        />
      </div>

      <div className="gsap-item grid md:grid-cols-12 gap-8">
        <div className="md:col-span-6 space-y-3">
          <div className="font-mono-tech text-xs text-[var(--coral)] mb-3">CHANNELS / 点击复制</div>
          {CHANNELS.map((ch) => (
            <button
              key={ch.k}
              onClick={() => copyChannel(ch.v, ch.k)}
              className="paper-card w-full text-left p-4 rounded-2xl flex items-center justify-between gap-3 cursor-pointer"
            >
              <div className="min-w-0">
                <div className="font-mono-tech text-xs text-[var(--ink-muted)]">
                  {ch.k} · {ch.note}
                </div>
                <div className="font-mono-tech text-sm text-[var(--ink)] mt-1 truncate">{ch.display}</div>
              </div>
              <span className="inline-flex items-center gap-1 font-mono-tech text-xs text-[var(--sage)] shrink-0">
                <Copy className="w-3 h-3" /> COPY
              </span>
            </button>
          ))}
        </div>

        <form
          onSubmit={handleSubmit}
          className="md:col-span-6 p-6 rounded-3xl border border-[var(--line)] bg-[var(--surface)] shadow-sm space-y-4"
        >
          <div className="font-mono-tech text-xs text-[var(--coral)]">WRITE A NOTE / 留言板</div>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="你的称呼"
            className="w-full px-4 py-2.5 rounded-xl bg-[var(--bg)] border border-[var(--line)] focus:border-[var(--coral)] outline-none text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)]"
          />
          <textarea
            rows={4}
            value={msg}
            onChange={(e) => setMsg(e.target.value)}
            placeholder="想聊点什么？项目、友链交换，或者仅仅打个招呼..."
            className="w-full px-4 py-2.5 rounded-xl bg-[var(--bg)] border border-[var(--line)] focus:border-[var(--coral)] outline-none text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] resize-none"
          />
          <button
            type="submit"
            className="w-full py-2.5 rounded-full bg-[var(--coral)] hover:bg-[#b55636] text-white text-sm font-medium transition cursor-pointer shadow-xs"
          >
            寄出纸条 →
          </button>
        </form>
      </div>
    </section>
  );
}
