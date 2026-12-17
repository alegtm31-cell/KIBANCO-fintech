import React from 'react';

export type KibancoLogoVariant = 'mark' | 'wordmark' | 'lockup';
export type KibancoLogoTheme = 'dark' | 'light' | 'mono-white' | 'mono-navy';

export interface KibancoLogoProps {
  /** 'mark' = solo isotipo K, 'wordmark' = solo texto "Kibanco", 'lockup' = ambos */
  variant?: KibancoLogoVariant;
  /** Tema de color según el fondo donde se renderiza */
  theme?: KibancoLogoTheme;
  /** Tamaño base en píxeles (aplica al alto del isotipo; el wordmark escala proporcionalmente) */
  size?: number;
  /** Envuelve el isotipo en un contenedor redondeado con el fondo de marca (#30476B en dark, #F4F7FB en light) */
  badge?: boolean;
  className?: string;
}

interface ThemeTokens {
  pillar: string;
  arm: string;
  armAccent: string | null;
  wordmark: string;
  badgeBg: string;
  badgeBorder?: string;
}

const THEME_TOKENS: Record<KibancoLogoTheme, ThemeTokens> = {
  dark: {
    pillar: '#FFFFFF',
    arm: '#C0B296',
    armAccent: '#C7D5EB',
    wordmark: '#FFFFFF',
    badgeBg: '#30476B',
  },
  light: {
    pillar: '#30476B',
    arm: '#6B5830',
    armAccent: '#788BAB',
    wordmark: '#162235',
    badgeBg: '#F4F7FB',
    badgeBorder: '#DCE4F0',
  },
  'mono-white': {
    pillar: '#FFFFFF',
    arm: '#FFFFFF',
    armAccent: null,
    wordmark: '#FFFFFF',
    badgeBg: '#30476B',
  },
  'mono-navy': {
    pillar: '#30476B',
    arm: '#30476B',
    armAccent: null,
    wordmark: '#30476B',
    badgeBg: '#F4F7FB',
    badgeBorder: '#DCE4F0',
  },
};

export const KibancoLogo: React.FC<KibancoLogoProps> = ({
  variant = 'lockup',
  theme = 'light',
  size = 32,
  badge = false,
  className = '',
}) => {
  const tokens = THEME_TOKENS[theme];
  const wordmarkFontSize = Math.round(size * 0.62);
  const gapPx = Math.max(6, Math.round(size * 0.28));

  const renderMark = () => (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden={variant === 'lockup'}
      role={variant === 'mark' ? 'img' : undefined}
      aria-label={variant === 'mark' ? 'Kibanco' : undefined}
      className="shrink-0"
    >
      {badge && (
        <rect
          x={tokens.badgeBorder ? 0.75 : 0}
          y={tokens.badgeBorder ? 0.75 : 0}
          width={tokens.badgeBorder ? 62.5 : 64}
          height={tokens.badgeBorder ? 62.5 : 64}
          rx="16"
          fill={tokens.badgeBg}
          stroke={tokens.badgeBorder}
          strokeWidth={tokens.badgeBorder ? 1.5 : 0}
        />
      )}

      {/* Columna izquierda arquitectónica dividida por corte diagonal (45°) */}
      <path d="M12 10H23V27L12 38V10Z" fill={tokens.pillar} />
      <path d="M12 43L23 32V54H12V43Z" fill={tokens.pillar} />

      {/* Brazo derecho continuo en un solo trazado cerrado (cero huecos en el vértice) */}
      <path
        d="M26 32L41 10H52L36 32L52 54H41L26 32Z"
        fill={tokens.arm}
      />

      {/* Borde fino azul hielo superpuesto al ras del brazo superior */}
      {tokens.armAccent && (
        <path
          d="M26 32L41 10H43.5L27.5 34.2L26 32Z"
          fill={tokens.armAccent}
        />
      )}
    </svg>
  );

  const renderWordmark = () => (
    <span
      style={{
        fontSize: `${wordmarkFontSize}px`,
        color: tokens.wordmark,
      }}
      className="font-serif font-semibold tracking-[-0.025em] leading-none select-none"
    >
      Kibanco
    </span>
  );

  if (variant === 'mark') {
    return (
      <span className={`inline-flex items-center justify-center ${className}`}>
        {renderMark()}
      </span>
    );
  }

  if (variant === 'wordmark') {
    return (
      <span className={`inline-flex items-center ${className}`}>
        {renderWordmark()}
      </span>
    );
  }

  return (
    <span
      style={{ gap: `${gapPx}px` }}
      className={`inline-flex items-center ${className}`}
    >
      {renderMark()}
      {renderWordmark()}
    </span>
  );
};
