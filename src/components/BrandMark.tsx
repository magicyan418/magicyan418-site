interface BrandMarkProps {
  className?: string;
}

/**
 * magicyan418 统一品牌标识（与 public/favicon.svg 与 favicon.ico 完全一致）：
 * 暖陶土圆角徽章 + 悬浮星芒（magic & 04·18）+ 翻开的魔导书剪影（隐含 M）。
 */
export function BrandMark({ className = 'w-8 h-8' }: BrandMarkProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id="my418-bg" x1="0" y1="0" x2="64" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#D4704D" />
          <stop offset="55%" stopColor="#C96442" />
          <stop offset="100%" stopColor="#A84A2C" />
        </linearGradient>
        <linearGradient id="my418-star" x1="32" y1="10" x2="32" y2="30" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFDF5" />
          <stop offset="100%" stopColor="#F2CC7B" />
        </linearGradient>
      </defs>

      <rect width="64" height="64" rx="16" fill="url(#my418-bg)" />
      <rect
        x="2.5"
        y="2.5"
        width="59"
        height="59"
        rx="13.5"
        stroke="#F6E3BC"
        strokeOpacity="0.34"
        strokeWidth="1.2"
      />

      <path
        d="M32 10.5 L34.8 18.2 L42.5 21 L34.8 23.8 L32 31.5 L29.2 23.8 L21.5 21 L29.2 18.2 Z"
        fill="url(#my418-star)"
      />
      <circle cx="46.5" cy="14.5" r="1.7" fill="#FBE6B2" fillOpacity="0.92" />
      <circle cx="17.5" cy="16" r="1.2" fill="#FFFDF5" fillOpacity="0.72" />

      <path
        d="M12.5 31.5 C19.5 29.2 26.2 31.4 31.1 35.8 L31.1 50.8 C25.6 46.8 19.3 45.2 12.5 46.9 Z"
        fill="#FBF6EC"
      />
      <path
        d="M51.5 31.5 C44.5 29.2 37.8 31.4 32.9 35.8 L32.9 50.8 C38.4 46.8 44.7 45.2 51.5 46.9 Z"
        fill="#F3E8D4"
      />
      <path d="M32 35.4 L32 53.5" stroke="#F2CC7B" strokeWidth="2" strokeLinecap="round" />
      <path
        d="M16 51.6 C21.2 49.4 26.4 50.2 30.2 52.6 M48 51.6 C42.8 49.4 37.6 50.2 33.8 52.6"
        stroke="#F6E3BC"
        strokeOpacity="0.65"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </svg>
  );
}
