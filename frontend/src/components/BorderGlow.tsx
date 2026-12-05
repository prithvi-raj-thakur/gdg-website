'use client';

import {
  useCallback,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type FocusEvent,
  type ReactNode,
} from 'react';

export interface BorderGlowProps {
  children?: ReactNode;
  className?: string;
  contentClassName?: string;
  style?: CSSProperties;
  contentStyle?: CSSProperties;
  edgeSensitivity?: number;
  glowColor?: string;
  backgroundColor?: string;
  borderColor?: string;
  boxShadow?: string;
  borderRadius?: number;
  glowRadius?: number;
  glowIntensity?: number;
  coneSpread?: number;
  animated?: boolean;
  colors?: string[];
  fillOpacity?: number;
  glowOnFocus?: boolean;
  overflow?: 'visible' | 'hidden' | 'auto';
  theme?: 'auto' | 'light' | 'dark';
}

function isLightHexColor(color: string): boolean | null {
  const trimmed = color.trim();
  if (!trimmed.startsWith('#')) return null;
  const value = trimmed.slice(1);
  if (!/^[\da-f]{3}([\da-f]{3})?$/i.test(value)) return null;
  const hex = value.length === 3 ? value.split('').map((c) => c + c).join('') : value;
  const red = parseInt(hex.slice(0, 2), 16);
  const green = parseInt(hex.slice(2, 4), 16);
  const blue = parseInt(hex.slice(4, 6), 16);
  return red * 0.2126 + green * 0.7152 + blue * 0.0722 > 180;
}

function subscribeThemeAttr(onChange: () => void): () => void {
  if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') {
    return () => {};
  }
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });
  return () => observer.disconnect();
}

function readDocumentTheme(): string {
  if (typeof document === 'undefined') return 'dark';
  return document.documentElement.getAttribute('data-theme') || 'dark';
}

const BorderGlow: React.FC<BorderGlowProps> = ({
  children,
  className = '',
  contentClassName = '',
  style,
  contentStyle,
  backgroundColor = 'var(--surface, #0e0f15)',
  borderColor,
  boxShadow,
  borderRadius = 16,
  glowOnFocus = true,
  overflow = 'visible',
  theme = 'auto',
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);

  const docTheme = useSyncExternalStore(subscribeThemeAttr, readDocumentTheme, () => 'dark');

  const handleFocusCapture = useCallback(() => {
    if (glowOnFocus) {
      setIsFocused(true);
    }
  }, [glowOnFocus]);

  const handleBlurCapture = useCallback((e: FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      setIsFocused(false);
    }
  }, []);

  const explicitLight = isLightHexColor(backgroundColor);
  const lightSurface =
    theme === 'light'
      ? true
      : theme === 'dark'
        ? false
        : explicitLight !== null
          ? explicitLight
          : docTheme === 'light';

  const focusActive = glowOnFocus && isFocused;

  const resolvedBorderColor =
    borderColor ??
    (lightSurface
      ? focusActive
        ? 'rgba(15, 23, 42, 0.28)'
        : isHovered
          ? 'rgba(15, 23, 42, 0.16)'
          : 'rgba(15, 23, 42, 0.09)'
      : focusActive
        ? 'rgba(255, 255, 255, 0.28)'
        : isHovered
          ? 'rgba(255, 255, 255, 0.18)'
          : 'rgba(255, 255, 255, 0.10)');

  const resolvedBoxShadow =
    boxShadow ??
    (lightSurface
      ? focusActive
        ? 'inset 0 1px 0 rgba(255, 255, 255, 0.95), 0 0 0 3px rgba(15, 23, 42, 0.06), 0 10px 24px -4px rgba(15, 23, 42, 0.08)'
        : isHovered
          ? 'inset 0 1px 0 rgba(255, 255, 255, 0.95), 0 2px 4px rgba(15, 23, 42, 0.05), 0 12px 28px -6px rgba(15, 23, 42, 0.09)'
          : 'inset 0 1px 0 rgba(255, 255, 255, 0.9), 0 1px 2px rgba(15, 23, 42, 0.04), 0 8px 24px -4px rgba(15, 23, 42, 0.06)'
      : focusActive
        ? 'inset 0 1px 0 rgba(255, 255, 255, 0.1), 0 0 0 3px rgba(255, 255, 255, 0.08), 0 12px 28px -6px rgba(0, 0, 0, 0.42)'
        : isHovered
          ? 'inset 0 1px 0 rgba(255, 255, 255, 0.1), 0 2px 4px rgba(0, 0, 0, 0.32), 0 16px 34px -8px rgba(0, 0, 0, 0.46)'
          : 'inset 0 1px 0 rgba(255, 255, 255, 0.06), 0 1px 2px rgba(0, 0, 0, 0.28), 0 10px 28px -6px rgba(0, 0, 0, 0.36)');

  return (
    <div
      onPointerEnter={() => setIsHovered(true)}
      onPointerLeave={() => setIsHovered(false)}
      onFocusCapture={handleFocusCapture}
      onBlurCapture={handleBlurCapture}
      className={className}
      style={{
        position: 'relative',
        display: 'grid',
        minWidth: 0,
        borderWidth: '1px',
        borderStyle: 'solid',
        background: backgroundColor,
        borderColor: resolvedBorderColor,
        borderRadius: `${borderRadius}px`,
        boxShadow: resolvedBoxShadow,
        transition:
          'border-color 0.22s cubic-bezier(0.22, 1, 0.36, 1), box-shadow 0.28s cubic-bezier(0.22, 1, 0.36, 1)',
        ...style,
      }}
    >
      <div
        className={contentClassName}
        style={{
          display: 'flex',
          flexDirection: 'column',
          position: 'relative',
          minWidth: 0,
          overflow,
          zIndex: 1,
          ...contentStyle,
        }}
      >
        {children}
      </div>
    </div>
  );
};

export default BorderGlow;
