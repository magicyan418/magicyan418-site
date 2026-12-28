import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ROUTE_MAP, ROUTES } from './data/site';
import { getAllNotes } from './lib/notes';
import { soundEngine } from './lib/audio';
import type { RouteKey } from './types';
import { BootSequence } from './components/BootSequence';
import { InstrumentHud } from './components/InstrumentHud';
import { SiteHeader } from './components/SiteHeader';
import { HomePage } from './pages/HomePage';
import { ProjectsPage } from './pages/ProjectsPage';
import { NotesPage } from './pages/NotesPage';
import { GalleryPage } from './pages/GalleryPage';
import { FeedPage } from './pages/FeedPage';
import { FriendsPage } from './pages/FriendsPage';
import { AboutPage } from './pages/AboutPage';
import { SignalPage } from './pages/SignalPage';

const BOOT_KEY = 'magicyan418-bronze-boot-seen';
const MOTION_KEY = 'magicyan418-motion-paused';
const SOUND_KEY = 'magicyan418-sound-enabled';

function parseLocation(): { route: RouteKey; noteSlug: string | null } {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  if (path.startsWith('/notes/')) {
    return { route: 'notes', noteSlug: decodeURIComponent(path.slice('/notes/'.length)) };
  }
  const match = ROUTES.find((r) => r.path === path);
  return { route: match ? match.key : 'home', noteSlug: null };
}

function animateEnterByStyle(container: HTMLElement, style: string) {
  const targets = container.querySelectorAll('.gsap-item');
  if (targets.length === 0) return;

  gsap.killTweensOf(targets);
  const presets: Record<string, gsap.TweenVars> = {
    hero:          { y: 22, opacity: 0, stagger: 0.08, duration: 0.68 },
    blueprint:     { x: 24, opacity: 0, stagger: 0.07, duration: 0.58 },
    ledger:        { y: 14, opacity: 0, stagger: 0.045, duration: 0.5 },
    darkroom:      { scale: 0.96, opacity: 0, stagger: 0.06, duration: 0.6 },
    stream:        { x: -16, opacity: 0, stagger: 0.055, duration: 0.5 },
    constellation: { scale: 0.95, opacity: 0, stagger: 0.065, duration: 0.6 },
    magazine:      { y: 20, opacity: 0, stagger: 0.07, duration: 0.62 },
    console:       { scale: 0.975, opacity: 0, stagger: 0.065, duration: 0.54 },
  };
  const fv = presets[style] || presets.hero;
  gsap.fromTo(
    targets,
    { opacity: 0, x: fv.x ?? 0, y: fv.y ?? 0, scale: fv.scale ?? 1 },
    {
      opacity: 1,
      x: 0,
      y: 0,
      scale: 1,
      duration: (fv.duration as number) ?? 0.6,
      stagger: (fv.stagger as number) ?? 0.06,
      ease: 'power3.out',
      clearProps: 'transform',
    }
  );
}

export default function App() {
  const notes = useMemo(() => getAllNotes(), []);
  const initial = useMemo(() => parseLocation(), []);

  const [route, setRoute] = useState<RouteKey>(initial.route);
  const [noteSlug, setNoteSlug] = useState<string | null>(initial.noteSlug);
  const [warmDusk, setWarmDusk] = useState(false);
  const [motionPaused, setMotionPaused] = useState<boolean>(() => {
    try {
      return localStorage.getItem(MOTION_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SOUND_KEY) !== '0';
    } catch {
      return true;
    }
  });
  const [bootActive, setBootActive] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    if (new URLSearchParams(window.location.search).has('boot')) return true;
    try {
      return sessionStorage.getItem(BOOT_KEY) !== '1';
    } catch {
      return true;
    }
  });
  const [toast, setToast] = useState<string | null>(null);

  const mainRef = useRef<HTMLElement | null>(null);
  const transitioningRef = useRef(false);
  const toastTimerRef = useRef<number | null>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2400);
  }, []);

  const toggleMotion = useCallback(() => {
    setMotionPaused((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(MOTION_KEY, next ? '1' : '0');
      } catch {
        // ignore
      }
      notify(next ? '已切换至静态模式' : '已开启动效');
      return next;
    });
  }, [notify]);

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SOUND_KEY, next ? '1' : '0');
      } catch {
        // ignore
      }
      soundEngine.setEnabled(next);
      if (next) soundEngine.unlock();
      notify(next ? '已开启音效与背景音乐 ♪' : '已静音');
      return next;
    });
  }, [notify]);

  // Sync Web Audio BGM with homepage & motion state + unlock on first user interaction
  useEffect(() => {
    soundEngine.setEnabled(soundEnabled);
    soundEngine.setBgmWanted(!motionPaused && route === 'home');
  }, [soundEnabled, motionPaused, route]);

  useEffect(() => {
    const unlockOnce = () => {
      soundEngine.unlock();
    };
    window.addEventListener('pointerdown', unlockOnce, { once: true });
    window.addEventListener('keydown', unlockOnce, { once: true });
    return () => {
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
  }, []);

  const navigate = useCallback(
    (target: RouteKey, nextNoteSlug: string | null = null, pushHistory = true) => {
      if (transitioningRef.current) return;
      if (target === route && nextNoteSlug === noteSlug) return;
      soundEngine.playNavigate();

      const main = mainRef.current;
      const rule = document.getElementById('transition-rule');

      const nextPath =
        target === 'notes' && nextNoteSlug
          ? `/notes/${encodeURIComponent(nextNoteSlug)}`
          : ROUTE_MAP[target].path;

      if (pushHistory && window.location.pathname !== nextPath) {
        window.history.pushState({ route: target, noteSlug: nextNoteSlug }, '', nextPath);
      }

      if (motionPaused || !main) {
        setRoute(target);
        setNoteSlug(nextNoteSlug);
        window.scrollTo({ top: 0, behavior: 'auto' });
        return;
      }

      transitioningRef.current = true;
      const tl = gsap.timeline();
      if (rule) {
        tl.set(rule, { transformOrigin: 'left center', opacity: 1, scaleX: 0 }, 0);
        tl.to(rule, { scaleX: 1, duration: 0.24, ease: 'power3.inOut' }, 0);
      }
      tl.to(main, { opacity: 0, y: -12, duration: 0.22, ease: 'power2.in' }, 0);

      tl.add(() => {
        setRoute(target);
        setNoteSlug(nextNoteSlug);
        window.scrollTo({ top: 0, behavior: 'auto' });

        requestAnimationFrame(() => {
          gsap.set(main, { opacity: 1, y: 0 });
          animateEnterByStyle(main, ROUTE_MAP[target].enterStyle);
          if (rule) {
            gsap.set(rule, { transformOrigin: 'right center' });
            gsap.to(rule, { scaleX: 0, opacity: 0, duration: 0.42, ease: 'power3.out' });
          }
          transitioningRef.current = false;
        });
      });
    },
    [motionPaused, noteSlug, route]
  );

  const handleSelectNote = useCallback((slug: string | null) => {
    navigate('notes', slug, true);
  }, [navigate]);

  useEffect(() => {
    const onPop = () => {
      const parsed = parseLocation();
      navigate(parsed.route, parsed.noteSlug, false);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [navigate]);

  const handleBootComplete = useCallback(() => {
    try {
      sessionStorage.setItem(BOOT_KEY, '1');
    } catch {
      // ignore
    }
    setBootActive(false);
    if (mainRef.current && !motionPaused) {
      animateEnterByStyle(mainRef.current, ROUTE_MAP[route].enterStyle);
    }
  }, [motionPaused, route]);

  useEffect(() => {
    if (!bootActive && mainRef.current && !motionPaused) {
      animateEnterByStyle(mainRef.current, ROUTE_MAP[route].enterStyle);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className={`min-h-screen relative flex flex-col ${motionPaused ? 'motion-paused' : ''}`}>
      <InstrumentHud showReadProgress={route === 'notes' && !!noteSlug} />

      <SiteHeader
        route={route}
        motionPaused={motionPaused}
        soundEnabled={soundEnabled}
        darkScene={route === 'home' && warmDusk}
        entered={!bootActive}
        onNavigate={(r) => navigate(r, null)}
        onToggleMotion={toggleMotion}
        onToggleSound={toggleSound}
        onReplayBoot={() => {
          soundEngine.unlock();
          window.scrollTo({ top: 0, behavior: 'auto' });
          setBootActive(true);
        }}
      />

      <main
        ref={mainRef}
        className={
          route === 'home'
            ? 'relative z-10 flex-1 w-full min-h-dvh'
            : 'relative z-10 flex-1 w-full max-w-7xl mx-auto px-4 sm:px-8 pt-[130px] lg:pt-[98px] pb-16'
        }
      >
        {route === 'home' && (
          <HomePage
            motionPaused={motionPaused}
            warmDusk={warmDusk}
            entered={!bootActive}
            onToggleWarmDusk={() => {
              setWarmDusk((prev) => {
                const next = !prev;
                soundEngine.playModeToggle(next);
                notify(next ? '已切换至「烛光夜读」氛围' : '已切换至「晨光羊皮纸」氛围');
                return next;
              });
            }}
            onNavigate={(r) => navigate(r, null)}
            onNotify={notify}
          />
        )}
        {route === 'projects' && <ProjectsPage />}
        {route === 'notes' && (
          <NotesPage notes={notes} activeSlug={noteSlug} onSelectNote={handleSelectNote} />
        )}
        {route === 'gallery' && <GalleryPage />}
        {route === 'feed' && <FeedPage />}
        {route === 'friends' && <FriendsPage onNotify={notify} />}
        {route === 'about' && <AboutPage onNotify={notify} />}
        {route === 'signal' && <SignalPage motionPaused={motionPaused} onNotify={notify} />}
      </main>

      {/* Clean Editorial Footer (hidden on pure 3D homepage) */}
      {route !== 'home' && (
        <footer className="relative z-10 border-t border-[var(--line)] py-7 px-4 sm:px-8">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--ink-muted)]">
            <span className="font-serif-ed text-sm text-[var(--ink)]">
              magicyan<span className="text-[var(--coral)] italic">418</span>
              <span className="text-[var(--sage)]">.</span>
            </span>
            <span className="font-mono-tech">Magic, Possibilities &amp; 04·18 · © 2026</span>
          </div>
        </footer>
      )}

      {/* Soft Toast */}
      <div
        className={`fixed bottom-8 left-1/2 -translate-x-1/2 z-[95] px-4 py-2 rounded-full border border-[var(--line-strong)] bg-[var(--surface)] text-xs text-[var(--ink)] shadow-lg transition-all duration-300 pointer-events-none ${
          toast ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'
        }`}
      >
        {toast}
      </div>

      <BootSequence
        active={bootActive}
        motionPaused={motionPaused}
        onComplete={handleBootComplete}
      />
    </div>
  );
}
