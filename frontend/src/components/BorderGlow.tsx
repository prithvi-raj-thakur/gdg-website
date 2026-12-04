'use client';

import {
  useRef,
  useCallback,
  useState,
  useEffect,
  useSyncExternalStore,
  type CSSProperties,
  type FocusEvent,
  type PointerEvent,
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

const DEFAULT_COLORS = ['#2a62f0', '#7ea4ff', '#38bdf8'];
const DEFAULT_GLOW_COLOR = '222 92 66';

function parseHSL(hslStr: string): { h: number; s: number; l: number } {
  const match = hslStr.match(/([\d.]+)\s*([\d.]+)%?\s*([\d.]+)%?/);
  if (!match) return { h: 222, s: 92, l: 66 };
  return { h: parseFloat(match[1]), s: parseFloat(match[2]), l: parseFloat(match[3]) };
}

function buildBoxShadow(glowColor: string, intensity: number): string {
  const { h, s, l } = parseHSL(glowColor);
  const base = `${h}deg ${s}% ${l}%`;
  const layers: [number, number, number, number, number, boolean][] = [
    [0, 0, 0, 1, 95, true],
    [0, 0, 1, 0, 55, true],
    [0, 0, 3, 0, 45, true],
    [0, 0, 6, 0, 34, true],
    [0, 0, 15, 0, 24, true],
    [0, 0, 24, 2, 16, true],
    [0, 0, 44, 2, 8, true],
    [0, 0, 1, 0, 52, false],
    [0, 0, 3, 0, 42, false],
    [0, 0, 6, 0, 32, false],
    [0, 0, 14, 0, 24, false],
    [0, 0, 24, 2, 15, false],
    [0, 0, 44, 2, 8, false],
  ];
  return layers
    .map(([x, y, blur, spread, alpha, inset]) => {
      const a = Math.min(alpha * intensity, 100);
      return `${inset ? 'inset ' : ''}${x}px ${y}px ${blur}px ${spread}px hsl(${base} / ${a}%)`;
    })
    .join(', ');
}

function easeOutCubic(x: number) {
  return 1 - Math.pow(1 - x, 3);
}

function easeInCubic(x: number) {
  return x * x * x;
}

interface AnimateOpts {
  start?: number;
  end?: number;
  duration?: number;
  delay?: number;
  ease?: (t: number) => number;
  onUpdate: (v: number) => void;
  onEnd?: () => void;
}

function animateValue({
  start = 0,
  end = 100,
  duration = 1000,
  delay = 0,
  ease = easeOutCubic,
  onUpdate,
  onEnd,
}: AnimateOpts) {
  const t0 = performance.now() + delay;
  let frame = 0;
  let cancelled = false;
  function tick() {
    if (cancelled) return;
    const elapsed = Math.max(0, performance.now() - t0);
    const t = Math.min(elapsed / duration, 1);
    onUpdate(start + (end - start) * ease(t));
    if (t < 1) {
      frame = requestAnimationFrame(tick);
    } else if (onEnd) {
      onEnd();
    }
  }
  const timer = setTimeout(() => {
    if (!cancelled) frame = requestAnimationFrame(tick);
  }, delay);
  return () => {
    cancelled = true;
    clearTimeout(timer);
    cancelAnimationFrame(frame);
  };
}

const GRADIENT_POSITIONS = ['80% 55%', '69% 34%', '8% 6%', '41% 38%', '86% 85%', '82% 18%', '51% 4%'];
const COLOR_MAP = [0, 1, 2, 0, 1, 2, 1];

function buildMeshGradients(colors: string[]): string[] {
  const palette = colors.length > 0 ? colors : DEFAULT_COLORS;
  const gradients: string[] = [];
  for (let i = 0; i < 7; i++) {
    const c = palette[Math.min(COLOR_MAP[i], palette.length - 1)];
    gradients.push(`radial-gradient(at ${GRADIENT_POSITIONS[i]}, ${c} 0px, transparent 50%)`);
  }
  gradients.push(`linear-gradient(${palette[0]} 0 100%)`);
  return gradients;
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
  edgeSensitivity = 25,
  glowColor = DEFAULT_GLOW_COLOR,
  backgroundColor = 'var(--surface, #0e0f15)',
  borderColor,
  boxShadow,
  borderRadius = 16,
  glowRadius = 32,
  glowIntensity = 0.85,
  coneSpread = 28,
  animated = false,
  colors = DEFAULT_COLORS,
  fillOpacity = 0.35,
  glowOnFocus = true,
  overflow = 'visible',
  theme = 'auto',
}) => {
  const cardRef = useRef<HTMLDivElement>(null);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [cursorAngle, setCursorAngle] = useState(45);
  const [edgeProximity, setEdgeProximity] = useState(0);
  const [sweepActive, setSweepActive] = useState(false);

  const docTheme = useSyncExternalStore(subscribeThemeAttr, readDocumentTheme, () => 'dark');

  const getCenterOfElement = useCallback((el: HTMLElement) => {
    const { width, height } = el.getBoundingClientRect();
    return [width / 2, height / 2];
  }, []);

  const getEdgeProximity = useCallback(
    (el: HTMLElement, x: number, y: number) => {
      const [cx, cy] = getCenterOfElement(el);
      if (cx === 0 || cy === 0) return 0;
      const dx = x - cx;
      const dy = y - cy;
      let kx = Infinity;
      let ky = Infinity;
      if (dx !== 0) kx = cx / Math.abs(dx);
      if (dy !== 0) ky = cy / Math.abs(dy);
      return Math.min(Math.max(1 / Math.min(kx, ky), 0), 1);
    },
    [getCenterOfElement]
  );

  const getCursorAngle = useCallback(
    (el: HTMLElement, x: number, y: number) => {
      const [cx, cy] = getCenterOfElement(el);
      const dx = x - cx;
      const dy = y - cy;
      if (dx === 0 && dy === 0) return 0;
      const radians = Math.atan2(dy, dx);
      let degrees = radians * (180 / Math.PI) + 90;
      if (degrees < 0) degrees += 360;
      return degrees;
    },
    [getCenterOfElement]
  );

  const handlePointerMove = useCallback(
    (e: PointerEvent<HTMLDivElement>) => {
      const card = cardRef.current;
      if (!card) return;
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      setEdgeProximity(getEdgeProximity(card, x, y));
      setCursorAngle(getCursorAngle(card, x, y));
    },
    [getEdgeProximity, getCursorAngle]
  );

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

  useEffect(() => {
    if (!animated) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    const angleStart = 110;
    const angleEnd = 465;
    let animations: Array<() => void> = [];

    const rafId = requestAnimationFrame(() => {
      setSweepActive(true);
      setCursorAngle(angleStart);

      animations = [
        animateValue({ duration: 500, onUpdate: (v) => setEdgeProximity(v / 100) }),
        animateValue({
          ease: easeInCubic,
          duration: 1500,
          end: 50,
          onUpdate: (v) => {
            setCursorAngle((angleEnd - angleStart) * (v / 100) + angleStart);
          },
        }),
        animateValue({
          ease: easeOutCubic,
          delay: 1500,
          duration: 2250,
          start: 50,
          end: 100,
          onUpdate: (v) => {
            setCursorAngle((angleEnd - angleStart) * (v / 100) + angleStart);
          },
        }),
        animateValue({
          ease: easeInCubic,
          delay: 2500,
          duration: 1500,
          start: 100,
          end: 0,
          onUpdate: (v) => setEdgeProximity(v / 100),
          onEnd: () => setSweepActive(false),
        }),
      ];
    });

    return () => {
      cancelAnimationFrame(rafId);
      animations.forEach((cancel) => cancel());
      setSweepActive(false);
    };
  }, [animated]);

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
  const colorSensitivity = edgeSensitivity + 18;
  const isVisible = isHovered || sweepActive || focusActive;

  const hoverBorderOpacity =
    isHovered || sweepActive
      ? Math.max(0, (edgeProximity * 100 - colorSensitivity) / Math.max(1, 100 - colorSensitivity))
      : 0;
  const hoverGlowOpacity =
    isHovered || sweepActive
      ? Math.max(0, (edgeProximity * 100 - edgeSensitivity) / Math.max(1, 100 - edgeSensitivity))
      : 0;

  const borderOpacity = Math.max(hoverBorderOpacity, focusActive ? 0.85 : 0);
  const glowOpacity = Math.max(hoverGlowOpacity, focusActive ? 0.45 : 0);

  const meshGradients = buildMeshGradients(colors);
  const borderBg = meshGradients.map((g) => `${g} border-box`);
  const fillBg = meshGradients.map((g) => `${g} padding-box`);
  const effectiveAngle = focusActive && !isHovered && !sweepActive ? 22 : cursorAngle;
  const angleDeg = `${effectiveAngle.toFixed(3)}deg`;

  const resolvedBorderColor =
    borderColor ?? (lightSurface ? 'rgba(15, 23, 42, 0.11)' : 'rgba(255, 255, 255, 0.11)');

  const resolvedBoxShadow =
    boxShadow ??
    (lightSurface
      ? '0 1px 2px rgba(15, 23, 42, 0.04), 0 8px 24px rgba(37, 99, 235, 0.05)'
      : 'rgba(0, 0, 0, 0.14) 0 1px 2px, rgba(0, 0, 0, 0.16) 0 8px 24px');

  const layerBase: CSSProperties = {
    position: 'absolute',
    inset: 0,
    borderRadius: 'inherit',
    zIndex: -1,
    pointerEvents: 'none',
  };

  return (
    <div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerEnter={() => setIsHovered(true)}
      onPointerLeave={() => setIsHovered(false)}
      onFocusCapture={handleFocusCapture}
      onBlurCapture={handleBlurCapture}
      className={className}
      style={{
        position: 'relative',
        display: 'grid',
        isolation: 'isolate',
        minWidth: 0,
        borderWidth: '1px',
        borderStyle: 'solid',
        background: backgroundColor,
        borderColor: resolvedBorderColor,
        borderRadius: `${borderRadius}px`,
        transform: 'translate3d(0, 0, 0.01px)',
        boxShadow: resolvedBoxShadow,
        transition: 'border-color 0.2s ease, box-shadow 0.25s ease',
        ...style,
      }}
    >
      {/* mesh gradient border */}
      <div
        aria-hidden="true"
        style={{
          ...layerBase,
          border: '1px solid transparent',
          background: [
            `linear-gradient(${backgroundColor} 0 100%) padding-box`,
            'linear-gradient(rgb(255 255 255 / 0%) 0% 100%) border-box',
            ...borderBg,
          ].join(', '),
          opacity: borderOpacity,
          maskImage: `conic-gradient(from ${angleDeg} at center, black ${coneSpread}%, transparent ${coneSpread + 15}%, transparent ${100 - coneSpread - 15}%, black ${100 - coneSpread}%)`,
          WebkitMaskImage: `conic-gradient(from ${angleDeg} at center, black ${coneSpread}%, transparent ${coneSpread + 15}%, transparent ${100 - coneSpread - 15}%, black ${100 - coneSpread}%)`,
          transition: isVisible ? 'opacity 0.22s ease-out' : 'opacity 0.6s ease-in-out',
        }}
      />

      {/* mesh gradient fill near edges */}
      <div
        aria-hidden="true"
        style={
          {
            ...layerBase,
            border: '1px solid transparent',
            background: fillBg.join(', '),
            maskImage: [
              'linear-gradient(to bottom, black, black)',
              'radial-gradient(ellipse at 50% 50%, black 40%, transparent 65%)',
              'radial-gradient(ellipse at 66% 66%, black 5%, transparent 40%)',
              'radial-gradient(ellipse at 33% 33%, black 5%, transparent 40%)',
              'radial-gradient(ellipse at 66% 33%, black 5%, transparent 40%)',
              'radial-gradient(ellipse at 33% 66%, black 5%, transparent 40%)',
              `conic-gradient(from ${angleDeg} at center, transparent 5%, black 15%, black 85%, transparent 95%)`,
            ].join(', '),
            WebkitMaskImage: [
              'linear-gradient(to bottom, black, black)',
              'radial-gradient(ellipse at 50% 50%, black 40%, transparent 65%)',
              'radial-gradient(ellipse at 66% 66%, black 5%, transparent 40%)',
              'radial-gradient(ellipse at 33% 33%, black 5%, transparent 40%)',
              'radial-gradient(ellipse at 66% 33%, black 5%, transparent 40%)',
              'radial-gradient(ellipse at 33% 66%, black 5%, transparent 40%)',
              `conic-gradient(from ${angleDeg} at center, transparent 5%, black 15%, black 85%, transparent 95%)`,
            ].join(', '),
            maskComposite: 'subtract, add, add, add, add, add',
            WebkitMaskComposite: 'source-out, source-over, source-over, source-over, source-over, source-over',
            opacity: borderOpacity * fillOpacity,
            mixBlendMode: lightSurface ? 'normal' : 'soft-light',
            transition: isVisible ? 'opacity 0.22s ease-out' : 'opacity 0.6s ease-in-out',
          } as CSSProperties
        }
      />

      {/* outer halo glow */}
      <span
        aria-hidden="true"
        style={{
          position: 'absolute',
          pointerEvents: 'none',
          zIndex: 1,
          borderRadius: 'inherit',
          inset: `${-glowRadius}px`,
          maskImage: `conic-gradient(from ${angleDeg} at center, black 2.5%, transparent 10%, transparent 90%, black 97.5%)`,
          WebkitMaskImage: `conic-gradient(from ${angleDeg} at center, black 2.5%, transparent 10%, transparent 90%, black 97.5%)`,
          opacity: glowOpacity,
          mixBlendMode: lightSurface ? 'normal' : 'plus-lighter',
          transition: isVisible ? 'opacity 0.22s ease-out' : 'opacity 0.6s ease-in-out',
        }}
      >
        <span
          style={{
            position: 'absolute',
            borderRadius: 'inherit',
            inset: `${glowRadius}px`,
            boxShadow: buildBoxShadow(glowColor, lightSurface ? glowIntensity * 0.52 : glowIntensity),
          }}
        />
      </span>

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
