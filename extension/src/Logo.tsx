import React from 'react';

interface LogoIconProps {
  size?: number;
  className?: string;
}

/**
 * XIFTY logo mark — a bold white X on the Instagram gradient rounded square.
 * Fully scalable SVG, works from 16 px favicon to any large size.
 */
export const LogoIcon: React.FC<LogoIconProps> = ({ size = 32, className = '' }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 100 100"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-label="XIFTY"
  >
    <defs>
      <linearGradient id="xifty-ig" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%"   stopColor="#405DE6" />
        <stop offset="33%"  stopColor="#833AB4" />
        <stop offset="66%"  stopColor="#C13584" />
        <stop offset="100%" stopColor="#FD1D1D" />
      </linearGradient>
    </defs>

    {/* Rounded square background */}
    <rect width="100" height="100" rx="22" fill="url(#xifty-ig)" />

    {/* X mark — two thick rounded bars rotated ±45° around center (50, 50) */}
    <rect x="43.5" y="19" width="13" height="62" rx="6.5" fill="white" transform="rotate(45 50 50)" />
    <rect x="43.5" y="19" width="13" height="62" rx="6.5" fill="white" transform="rotate(-45 50 50)" />
  </svg>
);

/**
 * Full horizontal lockup: icon mark + "XIFTY" wordmark.
 */
export const LogoLockup: React.FC<{ iconSize?: number; className?: string }> = ({
  iconSize = 32,
  className = '',
}) => (
  <div className={`flex items-center gap-2.5 ${className}`}>
    <LogoIcon size={iconSize} />
    <span
      style={{
        fontSize: iconSize * 0.56,
        fontWeight: 900,
        letterSpacing: '0.14em',
        background: 'linear-gradient(135deg, #405DE6, #833AB4, #C13584, #FD1D1D)',
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        backgroundClip: 'text',
        lineHeight: 1,
      }}
    >
      XIFTY
    </span>
  </div>
);
