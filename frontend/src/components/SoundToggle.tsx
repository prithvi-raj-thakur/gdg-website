"use client";

import React, { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import gsap from "gsap";

export default function SoundToggle({ disabled = false }: { disabled?: boolean }) {
  const pathname = usePathname();
  const isLandingPage = pathname === "/";
  const isActive = isLandingPage && !disabled;
  const [playing, setPlaying] = useState(false);
  const isPlaying = isActive && playing;
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const barsRef = useRef<Array<HTMLSpanElement | null>>([]);
  const tweensRef = useRef<gsap.core.Tween[]>([]);

  useEffect(() => {
    if (!isActive) return;

    const audio = new Audio("/bg-sound.mp3");
    audio.loop = true;
    audio.volume = 0;
    audio.preload = "auto";
    audioRef.current = audio;

    const onEnded = () => {
      // Fallback guard in addition to audio.loop = true
      audio.currentTime = 0;
      void audio.play();
    };
    const onPageHide = () => {
      gsap.killTweensOf(audio);
      audio.pause();
      setPlaying(false);
    };
    audio.addEventListener("ended", onEnded);
    window.addEventListener("pagehide", onPageHide);

    return () => {
      audio.removeEventListener("ended", onEnded);
      window.removeEventListener("pagehide", onPageHide);
      gsap.killTweensOf(audio);
      tweensRef.current.forEach((t) => t.kill());
      tweensRef.current = [];
      audio.pause();
      audioRef.current = null;
    };
  }, [isActive]);

  useEffect(() => {
    const bars = barsRef.current.filter((b): b is HTMLSpanElement => Boolean(b));
    if (!bars.length) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    tweensRef.current.forEach((t) => t.kill());
    tweensRef.current = [];

    if (isPlaying && !reduce) {
      const targets = [
        { min: 0.35, max: 1, dur: 0.42 },
        { min: 0.25, max: 0.92, dur: 0.34 },
        { min: 0.4, max: 1, dur: 0.48 },
        { min: 0.28, max: 0.86, dur: 0.38 },
      ];
      bars.forEach((bar, idx) => {
        const cfg = targets[idx % targets.length];
        gsap.set(bar, { scaleY: cfg.min, transformOrigin: "50% 100%" });
        const tw = gsap.to(bar, {
          scaleY: cfg.max,
          duration: cfg.dur,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
          delay: idx * 0.08,
        });
        tweensRef.current.push(tw);
      });
    } else {
      const idleHeights = [0.35, 0.55, 0.4, 0.3];
      bars.forEach((bar, idx) => {
        gsap.to(bar, {
          scaleY: idleHeights[idx % idleHeights.length],
          duration: 0.35,
          ease: "power2.out",
          transformOrigin: "50% 100%",
        });
      });
    }
  }, [isPlaying]);

  const toggleSound = async () => {
    if (!isActive) return;
    const audio = audioRef.current;
    const btn = btnRef.current;
    if (!audio) return;

    if (btn && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      gsap.fromTo(
        btn,
        { scale: 0.9 },
        { scale: 1, duration: 0.4, ease: "back.out(2)" }
      );
    }

    if (isPlaying) {
      gsap.killTweensOf(audio);
      gsap.to(audio, {
        volume: 0,
        duration: 0.35,
        ease: "power2.out",
        onComplete: () => {
          audio.pause();
        },
      });
      setPlaying(false);
    } else {
      try {
        gsap.killTweensOf(audio);
        audio.volume = 0;
        await audio.play();
        gsap.to(audio, { volume: 0.55, duration: 0.6, ease: "power2.out" });
        setPlaying(true);
      } catch {
        setPlaying(false);
      }
    }
  };

  if (!isActive) return null;

  return (
    <button
      ref={btnRef}
      type="button"
      className={`sound-btn${isPlaying ? " on" : ""}`}
      aria-label={isPlaying ? "Mute background sound" : "Play background sound"}
      aria-pressed={isPlaying}
      title={isPlaying ? "Mute sound" : "Play sound"}
      onClick={() => void toggleSound()}
    >
      <span className="sb-bars" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            ref={(el) => {
              barsRef.current[i] = el;
            }}
            className="sb"
          />
        ))}
      </span>
    </button>
  );
}
