import { type FormEvent, useEffect, useRef, useState } from 'react';
import { Copy, Mail, Sparkles } from 'lucide-react';
import { CHANNELS, SIGNAL_FORM_ENDPOINT } from '../data/site';

interface SignalPageProps {
  motionPaused: boolean;
  onNotify: (msg: string) => void;
}

type WaveMode = 'calm' | 'harmonic' | 'pulse' | 'stardust';

const WAVE_MODES: { key: WaveMode; label: string }[] = [
  { key: 'calm', label: '柔波' },
  { key: 'harmonic', label: '谐振' },
  { key: 'pulse', label: '脉冲' },
  { key: 'stardust', label: '星尘' },
];

const STAR_KEY = 'magicyan418-signal-stars';

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  r: number;
  color: string;
}

export function SignalPage({ motionPaused, onNotify }: SignalPageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointerRef = useRef<{ x: number; y: number; active: boolean }>({ x: 0.5, y: 0.5, active: false });
  const sparksRef = useRef<Spark[]>([]);
  const pulseRef = useRef<number>(0);
  const modeRef = useRef<WaveMode>('harmonic');

  const [mode, setMode] = useState<WaveMode>('harmonic');
  const [freqLabel, setFreqLabel] = useState('418.00');
  const [starCount, setStarCount] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(STAR_KEY) || '0');
      return Number.isFinite(saved) && saved >= 0 ? saved : 0;
    } catch {
      return 0;
    }
  });
  const [name, setName] = useState('');
  const [replyTo, setReplyTo] = useState('');
  const [msg, setMsg] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    modeRef.current = mode;
  }, [mode]);

  const spawnBurst = (normX = 0.5, normY = 0.5, count = 24) => {
    const colors = ['#c96442', '#cfa962', '#5f8470', '#3e7a82', '#f2cc7b'];
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const spd = 1.2 + Math.random() * 3.4;
      sparksRef.current.push({
        x: normX,
        y: normY,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        life: 0,
        maxLife: 42 + Math.random() * 34,
        r: 1.6 + Math.random() * 2.6,
        color: colors[i % colors.length],
      });
    }
    pulseRef.current = 1;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    let t = 0;
    let lastFreqUpdate = 0;

    // Ambient subtle drifting dots for stardust mode
    const dust = Array.from({ length: 34 }, (_, i) => ({
      x: (i * 0.031 + Math.sin(i * 4.7) * 0.1 + 1) % 1,
      y: 0.15 + ((i * 0.173) % 0.7),
      phase: i * 0.85,
      size: 1 + (i % 3) * 0.7,
    }));

    const draw = (now: number) => {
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
      const midY = h * 0.5;
      const p = pointerRef.current;
      const m = modeRef.current;

      ctx.clearRect(0, 0, w, h);

      if (!motionPaused) {
        t += m === 'pulse' ? 0.055 : m === 'stardust' ? 0.026 : 0.036;
      }
      pulseRef.current *= 0.94;

      // Delicate oscilloscope grid & frequency ticks
      ctx.strokeStyle = 'rgba(130, 108, 86, 0.09)';
      ctx.lineWidth = 1;
      const cols = 12;
      for (let i = 1; i < cols; i++) {
        const gx = (w / cols) * i;
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (const ratio of [0.25, 0.5, 0.75]) {
        ctx.beginPath();
        ctx.setLineDash(ratio === 0.5 ? [] : [4, 4]);
        ctx.strokeStyle = ratio === 0.5 ? 'rgba(31,27,24,0.14)' : 'rgba(130, 108, 86, 0.09)';
        ctx.moveTo(0, h * ratio);
        ctx.lineTo(w, h * ratio);
        ctx.stroke();
      }
      ctx.setLineDash([]);

      // Subtle vertical spectrum bars along bottom
      const barCount = 48;
      for (let i = 0; i < barCount; i++) {
        const nx = (i + 0.5) / barCount;
        const env = Math.sin(nx * Math.PI);
        const dist = p.active ? Math.abs(nx - p.x) : 1;
        const cursorBoost = p.active ? Math.exp(-dist * dist * 28) * 18 : 0;
        const waveVal = Math.abs(Math.sin(nx * 14 + t * 1.6) * Math.cos(nx * 6 - t * 0.9));
        const barH = (4 + waveVal * (m === 'pulse' ? 28 : 18) + cursorBoost + pulseRef.current * 14) * env;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(201, 100, 66, 0.22)' : 'rgba(95, 132, 112, 0.18)';
        ctx.fillRect(nx * w - 1.5, h - barH, 3, barH);
      }

      // Compute harmonic curve generator
      const buildPoints = (
        ampFactor: number,
        freq: number,
        speed: number,
        phase: number,
        extraHarmonic: number
      ) => {
        const pts: [number, number][] = [];
        for (let x = 0; x <= w; x += 4) {
          const nx = x / w;
          const env = Math.pow(Math.sin(nx * Math.PI), m === 'pulse' ? 1.5 : 0.9);
          const dx = nx - p.x;
          const influence = p.active ? Math.exp(-dx * dx * 18) : 0;
          const pull = influence * (p.y - 0.5) * h * 0.42;
          const boost = 1 + influence * 0.55 + pulseRef.current * 0.85;

          let carrier = Math.sin(x * freq + t * speed + phase);
          if (m === 'harmonic') {
            carrier += 0.38 * Math.sin(x * freq * 2.15 - t * speed * 1.4 + phase * 0.7);
          } else if (m === 'pulse') {
            const beat = Math.pow(Math.max(0, Math.sin(t * 2.2 - nx * 4.5)), 4);
            carrier = carrier * (0.45 + beat * 1.35);
          } else if (m === 'stardust') {
            carrier = 0.7 * carrier + 0.35 * Math.cos(x * freq * 1.7 + t * 0.8 + phase);
          }
          carrier += extraHarmonic * Math.sin(x * freq * 3.1 + t * speed * 2);

          const y = midY + carrier * h * ampFactor * env * boost + pull * env;
          pts.push([x, y]);
        }
        return pts;
      };

      const layers = [
        {
          pts: buildPoints(0.18, 0.015, 1.0, 0, 0.08),
          stroke: 'rgba(201, 100, 66, 0.9)',
          fill: 'rgba(201, 100, 66, 0.11)',
          width: 2.3,
        },
        {
          pts: buildPoints(0.14, 0.022, -1.25, 1.8, 0.1),
          stroke: 'rgba(95, 132, 112, 0.82)',
          fill: 'rgba(95, 132, 112, 0.08)',
          width: 1.9,
        },
        {
          pts: buildPoints(0.11, 0.031, 1.65, 3.4, 0.05),
          stroke: 'rgba(207, 169, 98, 0.88)',
          fill: 'rgba(207, 169, 98, 0.06)',
          width: 1.5,
        },
      ];

      // Draw translucent area fills first, then glowing crisp lines
      for (const layer of layers) {
        ctx.beginPath();
        ctx.moveTo(0, midY);
        for (const [x, y] of layer.pts) ctx.lineTo(x, y);
        ctx.lineTo(w, midY);
        ctx.closePath();
        ctx.fillStyle = layer.fill;
        ctx.fill();
      }
      for (const layer of layers) {
        ctx.beginPath();
        layer.pts.forEach(([x, y], idx) => (idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
        ctx.strokeStyle = layer.stroke;
        ctx.lineWidth = layer.width;
        ctx.lineJoin = 'round';
        ctx.stroke();
      }

      // Drifting glowing signal nodes along the primary curve
      if (m === 'stardust' || m === 'harmonic') {
        const list = m === 'stardust' ? dust : dust.slice(0, 12);
        for (const d of list) {
          const px = ((d.x + (motionPaused ? 0 : t * 0.015)) % 1) * w;
          const py =
            m === 'stardust'
              ? d.y * h + Math.sin(t * 1.4 + d.phase) * 8
              : layers[0].pts[Math.min(layers[0].pts.length - 1, Math.floor(px / 4))]?.[1] ?? midY;
          const alpha = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(t * 2 + d.phase));
          ctx.fillStyle = d.size > 2 ? `rgba(201, 100, 66, ${alpha})` : `rgba(207, 169, 98, ${alpha})`;
          ctx.beginPath();
          ctx.arc(px, py, d.size + pulseRef.current * 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Interactive beacon dot under cursor
      if (p.active) {
        const bx = p.x * w;
        const idx = Math.min(layers[0].pts.length - 1, Math.max(0, Math.floor(bx / 4)));
        const by = layers[0].pts[idx]?.[1] ?? midY;

        ctx.strokeStyle = 'rgba(201, 100, 66, 0.25)';
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(bx, 0);
        ctx.lineTo(bx, h);
        ctx.stroke();
        ctx.setLineDash([]);

        const grad = ctx.createRadialGradient(bx, by, 1, bx, by, 18);
        grad.addColorStop(0, 'rgba(201, 100, 66, 0.55)');
        grad.addColorStop(1, 'rgba(201, 100, 66, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(bx, by, 18, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#fffdf8';
        ctx.strokeStyle = '#c96442';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(bx, by, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      // Shockwave ring on click / star burst
      if (pulseRef.current > 0.04) {
        const cx = p.active ? p.x * w : w * 0.5;
        const cy = p.active ? p.y * h : midY;
        const rr = (1 - pulseRef.current) * Math.max(w * 0.28, 120) + 12;
        ctx.strokeStyle = `rgba(207, 169, 98, ${pulseRef.current * 0.55})`;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(cx, cy, rr, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Update & draw sparks
      sparksRef.current = sparksRef.current.filter((sp) => {
        sp.life += 1;
        if (sp.life >= sp.maxLife) return false;
        sp.x += (sp.vx / Math.max(w, 1)) * 1.1;
        sp.y += (sp.vy / Math.max(h, 1)) * 1.1;
        sp.vy += 0.03;
        const fade = 1 - sp.life / sp.maxLife;
        ctx.globalAlpha = fade;
        ctx.fillStyle = sp.color;
        ctx.beginPath();
        ctx.arc(sp.x * w, sp.y * h, sp.r * fade, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        return true;
      });

      if (now - lastFreqUpdate > 140) {
        lastFreqUpdate = now;
        const delta = p.active ? (p.x - 0.5) * 4.18 + (0.5 - p.y) * 1.2 : Math.sin(t * 0.6) * 0.18;
        setFreqLabel((418 + delta).toFixed(2));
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

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const sender = name.trim() || '匿名访客';
    const content = msg.trim();
    if (!content) {
      onNotify('先写几句话再寄出吧');
      return;
    }

    if (SIGNAL_FORM_ENDPOINT) {
      setSending(true);
      try {
        const res = await fetch(SIGNAL_FORM_ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ name: sender, email: replyTo.trim(), message: content }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        onNotify(`已收到来自 ${sender} 的小纸条，谢谢留言 ✨`);
        spawnBurst(0.5, 0.5, 28);
        setName('');
        setReplyTo('');
        setMsg('');
      } catch {
        onNotify('发送失败，请稍后重试或直接通过左侧邮箱联系');
      } finally {
        setSending(false);
      }
      return;
    }

    // 尚未配置在线表单时，直接唤起默认邮件客户端发往主邮箱 Gmail
    const subject = encodeURIComponent(`[magicyan418.site] 来自 ${sender} 的小纸条`);
    const body = encodeURIComponent(
      `${content}\n\n— ${sender}${replyTo.trim() ? ` (${replyTo.trim()})` : ''}`
    );
    window.location.href = `mailto:magicyan418@gmail.com?subject=${subject}&body=${body}`;
    onNotify('已唤起邮件客户端，也可以直接复制左侧 Gmail 联系');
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
          <p className="text-sm text-[var(--ink-muted)] mt-2">
            工作机会、项目合作、技术交流、交换友链，或者只是打个招呼、约把游戏都欢迎。
          </p>
        </div>
        <div className="font-mono-tech text-xs text-[var(--sage)] flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[var(--sage)] animate-pulse" />
          {freqLabel} MHz · 在线收信
        </div>
      </div>

      {/* Interactive Arcane Signal Console */}
      <div className="gsap-item rounded-3xl border border-[var(--line)] bg-[var(--surface)] shadow-sm p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 font-mono-tech text-xs text-[var(--ink-muted)]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[var(--ink)] font-medium">SIGNAL · {freqLabel} MHz</span>
            <div className="inline-flex rounded-full border border-[var(--line)] bg-[var(--bg)] p-0.5 ml-1">
              {WAVE_MODES.map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => {
                    setMode(m.key);
                    spawnBurst(0.5, 0.5, 16);
                  }}
                  className={`px-2.5 py-0.5 rounded-full text-[11px] transition cursor-pointer ${
                    mode === m.key
                      ? 'bg-[var(--coral)] text-white shadow-xs'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={() => {
              const next = starCount + 1;
              setStarCount(next);
              spawnBurst(pointerRef.current.active ? pointerRef.current.x : 0.5, 0.5, 28);
              try {
                localStorage.setItem(STAR_KEY, String(next));
              } catch {
                // ignore
              }
              onNotify(`04·18 星芒 · 第 ${next} 颗灵感星已点亮 ✨`);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[var(--coral)]/40 bg-[var(--coral-soft)]/70 hover:bg-[var(--coral-soft)] text-[var(--coral)] font-medium transition cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" /> 点亮一颗星 ({starCount})
          </button>
        </div>

        <canvas
          ref={canvasRef}
          onPointerMove={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            pointerRef.current = {
              x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
              y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
              active: true,
            };
          }}
          onPointerLeave={() => {
            pointerRef.current.active = false;
          }}
          onClick={(e) => {
            const rect = e.currentTarget.getBoundingClientRect();
            spawnBurst(
              Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
              Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
              24
            );
          }}
          className="w-full h-44 rounded-2xl bg-[var(--bg)] border border-[var(--line)] cursor-crosshair touch-none"
        />
        <div className="flex items-center justify-between font-mono-tech text-[10px] text-[var(--ink-muted)] px-1">
          <span>移动鼠标拨动信号波 · 点击画布发射星尘脉冲</span>
          <span>CARRIER / 04·18</span>
        </div>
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
          className="md:col-span-6 p-6 rounded-3xl border border-[var(--line)] bg-[var(--surface)] shadow-sm space-y-4 self-start"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="font-mono-tech text-xs text-[var(--coral)]">WRITE A NOTE / 留言板</div>
            <span className="font-mono-tech text-[10px] text-[var(--ink-muted)] inline-flex items-center gap-1">
              <Mail className="w-3 h-3" />
              {SIGNAL_FORM_ENDPOINT ? '在线直投已开启' : '当前走邮件唤起'}
            </span>
          </div>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="你的称呼"
            className="w-full px-4 py-2.5 rounded-xl bg-[var(--bg)] border border-[var(--line)] focus:border-[var(--coral)] outline-none text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)]"
          />
          <input
            type="email"
            value={replyTo}
            onChange={(e) => setReplyTo(e.target.value)}
            placeholder="你的邮箱（选填，方便回信）"
            className="w-full px-4 py-2.5 rounded-xl bg-[var(--bg)] border border-[var(--line)] focus:border-[var(--coral)] outline-none text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)]"
          />
          <textarea
            rows={5}
            value={msg}
            onChange={(e) => setMsg(e.target.value)}
            placeholder="想聊点什么？工作机会、项目合作、友链交换，或者约把游戏都行..."
            className="w-full px-4 py-2.5 rounded-xl bg-[var(--bg)] border border-[var(--line)] focus:border-[var(--coral)] outline-none text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] resize-none"
          />
          <button
            type="submit"
            disabled={sending}
            className="w-full py-2.5 rounded-full bg-[var(--coral)] hover:bg-[#b55636] disabled:opacity-60 text-white text-sm font-medium transition cursor-pointer shadow-xs"
          >
            {sending ? '正在寄出...' : '寄出纸条 →'}
          </button>
        </form>
      </div>
    </section>
  );
}
