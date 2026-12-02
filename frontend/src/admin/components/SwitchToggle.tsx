"use client";

import React, { useLayoutEffect, useRef } from "react";
import gsap from "gsap";

interface SwitchToggleProps {
  checked: boolean;
  label: string;
  swKey: string;
  onToggle: () => void;
}

export function SwitchToggle({ checked, label, swKey, onToggle }: SwitchToggleProps) {
  const knobRef = useRef<HTMLElement>(null);
  const firstRef = useRef(true);

  useLayoutEffect(() => {
    const k = knobRef.current;
    if (!k) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    gsap.to(k, {
      x: checked ? 18 : 0,
      duration: !firstRef.current && !reduce ? 0.5 : 0,
      ease: "back.out(1.8)",
    });
    firstRef.current = false;
  }, [checked]);

  return (
    <button
      type="button"
      className="sw"
      role="switch"
      aria-checked={checked}
      data-sw={swKey}
      aria-label={label}
      onClick={onToggle}
    >
      <i ref={knobRef} />
    </button>
  );
}
