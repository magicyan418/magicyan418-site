interface ProjectArtworkProps {
  artType: 'layers' | 'wave' | 'orbit' | 'grid';
}

export function ProjectArtwork({ artType }: ProjectArtworkProps) {
  if (artType === 'layers') {
    return (
      <svg viewBox="0 0 320 144" className="w-full h-36 sm:h-40">
        <g className="float-slow">
          <polygon points="160,18 258,50 160,82 62,50" fill="rgba(95,132,112,0.12)" stroke="#5f8470" strokeWidth="1.2" />
          <polygon points="160,40 258,72 160,104 62,72" fill="rgba(201,100,66,0.10)" stroke="#c96442" strokeWidth="1.2" strokeDasharray="4 3" />
          <polygon points="160,62 258,94 160,126 62,94" fill="rgba(184,147,82,0.08)" stroke="#b89352" strokeWidth="1.1" opacity="0.85" />
          <circle cx="160" cy="50" r="3.5" fill="#1f1b18" />
          <line x1="160" y1="50" x2="160" y2="94" stroke="#c96442" strokeWidth="1" strokeDasharray="2 3" />
        </g>
      </svg>
    );
  }

  if (artType === 'wave') {
    return (
      <svg viewBox="0 0 320 144" className="w-full h-36 sm:h-40">
        {Array.from({ length: 28 }, (_, i) => {
          const h = 18 + Math.abs(Math.sin(i * 0.45)) * 80;
          const delay = `${(i * 0.08).toFixed(2)}s`;
          const col = i % 5 === 0 ? '#c96442' : '#5f8470';
          return (
            <rect
              key={i}
              className="wave-bar"
              x={20 + i * 10}
              y={116 - h}
              width={4.5}
              height={h}
              rx={2.2}
              fill={col}
              opacity={0.42 + (i % 4) * 0.16}
              style={{ animationDelay: delay }}
            />
          );
        })}
        <text x="20" y="135" fill="#7b7065" fontSize="11" fontFamily="monospace">20 Hz</text>
        <text x="255" y="135" fill="#7b7065" fontSize="11" fontFamily="monospace">20 kHz</text>
      </svg>
    );
  }

  if (artType === 'orbit') {
    return (
      <svg viewBox="0 0 320 144" className="w-full h-36 sm:h-40">
        <ellipse cx="160" cy="72" rx="92" ry="34" fill="none" stroke="rgba(95,132,112,0.5)" strokeWidth="1.2" />
        <ellipse cx="160" cy="72" rx="64" ry="44" transform="rotate(-22 160 72)" fill="none" stroke="rgba(201,100,66,0.55)" strokeWidth="1.2" strokeDasharray="4 4" />
        <rect x="139" y="54" width="42" height="36" rx="8" fill="#fffdf9" stroke="#d3c6b4" strokeWidth="1.2" />
        <text x="148" y="76" fill="#c96442" fontSize="12" fontWeight="600" fontFamily="monospace">418</text>
        <circle cx="242" cy="58" r="4.5" fill="#5f8470" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 320 144" className="w-full h-36 sm:h-40">
      {Array.from({ length: 40 }, (_, idx) => {
        const r = Math.floor(idx / 10);
        const c = idx % 10;
        const op = 0.14 + ((r * 3 + c * 7) % 10) * 0.065;
        const col = (r + c) % 7 === 0 ? '#c96442' : '#5f8470';
        return (
          <rect
            key={idx}
            x={26 + c * 27}
            y={24 + r * 24}
            width={18}
            height={16}
            rx={3}
            fill={col}
            fillOpacity={op}
            stroke={col}
            strokeOpacity={0.28}
          />
        );
      })}
    </svg>
  );
}
