import { useEffect, useState } from 'react';
import { RotateCcw, Sparkles, Volume2, VolumeX } from 'lucide-react';
import type { RouteKey } from '../types';
import { ROUTES } from '../data/site';

interface SiteHeaderProps {
  route: RouteKey;
  motionPaused: boolean;
  soundEnabled: boolean;
  darkScene?: boolean;
  entered?: boolean;
  onNavigate: (route: RouteKey) => void;
  onToggleMotion: () => void;
  onToggleSound: () => void;
  onReplayBoot: () => void;
}

export function SiteHeader({
  route,
  motionPaused,
  soundEnabled,
  darkScene = false,
  entered = true,
  onNavigate,
  onToggleMotion,
  onToggleSound,
  onReplayBoot,
}: SiteHeaderProps) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-40 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        entered ? 'translate-y-0 opacity-100' : '-translate-y-6 opacity-0 pointer-events-none'
      } ${
        scrolled || route !== 'home'
          ? 'bg-[#f6f1e8]/96 backdrop-blur-lg border-b border-[var(--line)]'
          : 'bg-transparent border-b border-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto h-[72px] px-4 sm:px-8 flex items-center justify-between gap-4">
        <button
          onClick={() => onNavigate('home')}
          className="flex items-center gap-2.5 text-left shrink-0 cursor-pointer group"
        >
          <span className="w-8 h-8 rounded-xl bg-[var(--coral)] text-white flex items-center justify-center shadow-sm transition-transform duration-300 group-hover:rotate-12">
            <Sparkles className="w-4 h-4" />
          </span>
          <span
            className={`font-serif-ed text-xl tracking-tight font-medium transition-colors duration-500 ${
              darkScene ? 'text-[#f6f1e8]' : 'text-[var(--ink)]'
            }`}
          >
            magicyan<span className="text-[var(--coral)] italic">418</span>
          </span>
        </button>

        {/* Soft Claude-style rounded pill nav bar */}
        <nav
          aria-label="主导航"
          className="hidden lg:flex items-center gap-1 p-1 rounded-full bg-[#ebe3d5]/75 border border-[var(--line)] backdrop-blur-sm"
        >
          {ROUTES.map((r) => (
            <button
              key={r.key}
              onClick={() => onNavigate(r.key)}
              className={`pill-nav-link cursor-pointer ${route === r.key ? 'active' : ''}`}
            >
              {r.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={onToggleSound}
            title={soundEnabled ? '关闭音效与背景音乐' : '开启音效与背景音乐'}
            aria-pressed={soundEnabled}
            className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full border text-xs transition cursor-pointer shadow-xs ${
              soundEnabled
                ? 'bg-[var(--surface)] border-[var(--line)] text-[var(--sage)] hover:border-[var(--coral)]'
                : 'bg-[var(--surface)] border-[var(--line)] text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{soundEnabled ? '音效' : '静音'}</span>
          </button>
          <button
            onClick={onReplayBoot}
            title="重播开场动画"
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full bg-[var(--surface)] border border-[var(--line)] hover:border-[var(--coral)] text-xs text-[var(--ink-body)] hover:text-[var(--coral)] transition cursor-pointer shadow-xs"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">开场</span>
          </button>
          <button
            onClick={onToggleMotion}
            aria-pressed={motionPaused}
            className={`px-2.5 sm:px-3 py-1.5 rounded-full border text-xs font-mono-tech transition cursor-pointer ${
              motionPaused
                ? 'bg-[var(--sage-soft)] border-[var(--sage)] text-[var(--sage)]'
                : 'bg-[var(--surface)] border-[var(--line)] text-[var(--ink-muted)] hover:text-[var(--ink)]'
            }`}
          >
            {motionPaused ? '静态' : '动效'}
          </button>
        </div>
      </div>

      {/* Mobile scrollable pill strip */}
      <nav
        aria-label="移动端导航"
        className="lg:hidden border-t border-[var(--line)] bg-[#f6f1e8]/92 backdrop-blur-md px-3 py-2 flex items-center gap-1.5 overflow-x-auto whitespace-nowrap"
      >
        {ROUTES.map((r) => (
          <button
            key={r.key}
            onClick={() => onNavigate(r.key)}
            className={`pill-nav-link cursor-pointer ${route === r.key ? 'active' : ''}`}
          >
            {r.label}
          </button>
        ))}
      </nav>
    </header>
  );
}
