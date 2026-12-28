import { useEffect, useState } from 'react';

interface InstrumentHudProps {
  showReadProgress: boolean;
}

export function InstrumentHud({ showReadProgress }: InstrumentHudProps) {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!showReadProgress) {
      setProgress(0);
      return;
    }
    const onScroll = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      setProgress(Math.min(1, window.scrollY / max));
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [showReadProgress]);

  return (
    <>
      <div className="studio-backdrop" aria-hidden="true" />

      {/* Top reading progress bar (only when reading an article) */}
      <div
        className={`fixed top-0 left-0 right-0 h-[3px] z-50 pointer-events-none transition-opacity duration-300 ${
          showReadProgress ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div
          className="h-full origin-left"
          style={{
            transform: `scaleX(${progress})`,
            background: 'linear-gradient(90deg, var(--sage), var(--coral))',
          }}
        />
      </div>

      {/* Subtle top page transition line */}
      <div id="transition-rule" aria-hidden="true" />
    </>
  );
}
