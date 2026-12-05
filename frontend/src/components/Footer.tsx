"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "./Footer.css";

interface FooterProps {
  onJoinClick?: () => void;
}

const WORDMARK = "GDG NSEC";
const MARQUEE_ITEMS = ["Learn", "Build", "Share", "Grow", "Code", "Connect", "Ship"];

export default function Footer({ onJoinClick }: FooterProps) {
  const footerRef = useRef<HTMLElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const wmRef = useRef<HTMLDivElement | null>(null);
  const baseRef = useRef<HTMLSpanElement | null>(null);
  const hourRef = useRef<HTMLSpanElement | null>(null);
  const minRef = useRef<HTMLSpanElement | null>(null);
  const secRef = useRef<HTMLSpanElement | null>(null);
  const apRef = useRef<HTMLSpanElement | null>(null);
  const dateRef = useRef<HTMLSpanElement | null>(null);
  const yearRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const footer = footerRef.current;
    const track = trackRef.current;
    const wm = wmRef.current;
    const base = baseRef.current;
    if (!footer || !track || !wm || !base) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduce) {
      document.documentElement.classList.add("js");
    }

    if (yearRef.current) {
      yearRef.current.textContent = String(new Date().getFullYear());
    }

    // Build marquee clones if not already cloned
    const first = track.firstElementChild as HTMLElement | null;
    if (first) {
      while (track.children.length > 1) {
        track.lastElementChild?.remove();
      }
      const need = Math.ceil((window.innerWidth * 2) / Math.max(first.offsetWidth, 1)) + 1;
      for (let i = 0; i < need; i++) {
        track.appendChild(first.cloneNode(true));
      }
    }

    // IST Clock (Asia/Kolkata)
    const fmt = new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: true,
      weekday: "short",
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
    let lastS = "";
    const tick = () => {
      const parts: Record<string, string> = {};
      fmt.formatToParts(new Date()).forEach((x) => {
        parts[x.type] = x.value;
      });
      if (hourRef.current) hourRef.current.textContent = parts.hour ?? "--";
      if (minRef.current) minRef.current.textContent = parts.minute ?? "--";
      if (apRef.current) apRef.current.textContent = (parts.dayPeriod ?? "").toUpperCase();
      if (dateRef.current) {
        const wk = (parts.weekday ?? "").slice(0, 2).toUpperCase();
        const dy = String(Number(parts.day ?? 0) || parts.day || "");
        dateRef.current.textContent = `${wk}  ${dy}`;
      }
      if (parts.second && parts.second !== lastS) {
        lastS = parts.second;
        if (secRef.current) secRef.current.textContent = parts.second;
        if (!reduce && secRef.current) {
          gsap.fromTo(
            secRef.current,
            { y: -4, opacity: 0.25 },
            { y: 0, opacity: 1, duration: 0.3, ease: "power3.out", overwrite: true }
          );
        }
      }
    };
    tick();
    const clockTimer = window.setInterval(tick, 250);

    const fitWordmark = () => {
      const parent = wm.parentElement;
      if (!parent) return;
      const avail =
        parent.clientWidth - parseFloat(getComputedStyle(parent).paddingInline || "0") * 2;
      wm.style.fontSize = "100px";
      const wNat = base.getBoundingClientRect().width || 1;
      wm.style.fontSize = `${Math.min((100 * avail) / wNat * 0.985, 420)}px`;
    };

    if (reduce) {
      wm.style.setProperty("--r", "260px");
      fitWordmark();
      window.addEventListener("resize", fitWordmark);
      if (document.fonts?.ready) {
        document.fonts.ready.then(fitWordmark);
      }
      return () => {
        window.clearInterval(clockTimer);
        window.removeEventListener("resize", fitWordmark);
      };
    }

    gsap.registerPlugin(ScrollTrigger);

    const cleanupFns: Array<() => void> = [];
    const ctx = gsap.context(() => {
      // Staggered reveal when footer approaches viewport (never leaves items stuck hidden)
      const items = gsap.utils.toArray<HTMLElement>("[data-gf]", footer);
      let revealed = false;
      const revealItems = () => {
        if (revealed) return;
        revealed = true;
        gsap.fromTo(
          items,
          { opacity: 0, y: 20 },
          { opacity: 1, y: 0, duration: 0.75, ease: "expo.out", stagger: 0.03, overwrite: true }
        );
      };
      if (footer.getBoundingClientRect().top < window.innerHeight + 160) {
        revealItems();
      } else {
        gsap.set(items, { opacity: 0, y: 20 });
        const io = new IntersectionObserver(
          (entries) => {
            if (entries.some((e) => e.isIntersecting)) {
              revealItems();
              io.disconnect();
            }
          },
          { rootMargin: "160px 0px", threshold: 0.01 }
        );
        io.observe(footer);
        cleanupFns.push(() => io.disconnect());
      }

      // Wordmark letter reveal + spotlight
      const letters = Array.from(base.children) as HTMLElement[];
      const fx = wm.querySelectorAll(".fx, .fx2");
      gsap.set(letters, { yPercent: 110, rotate: 6 });
      gsap.set(fx, { opacity: 0 });
      gsap
        .timeline({ scrollTrigger: { trigger: wm, start: "top 92%", once: true } })
        .to(letters, { yPercent: 0, rotate: 0, duration: 1.3, ease: "expo.out", stagger: 0.07 })
        .to(fx, { opacity: 1, duration: 0.8, ease: "power2.out" }, "-=.6");

      if (wm.parentElement) {
        wm.parentElement.style.overflow = "hidden";
      }

      const state = { x: wm.offsetWidth / 2, y: wm.offsetHeight / 2, r: 0 };
      const setX = gsap.quickTo(state, "x", { duration: 0.6, ease: "power3" });
      const setY = gsap.quickTo(state, "y", { duration: 0.6, ease: "power3" });
      const setR = gsap.quickTo(state, "r", { duration: 0.7, ease: "power3" });
      const paint = () => {
        wm.style.setProperty("--mx", `${state.x}px`);
        wm.style.setProperty("--my", `${state.y}px`);
        wm.style.setProperty("--r", `${state.r}px`);
      };
      gsap.ticker.add(paint);
      cleanupFns.push(() => gsap.ticker.remove(paint));

      fitWordmark();
      if (document.fonts?.ready) {
        document.fonts.ready.then(() => {
          fitWordmark();
          ScrollTrigger.refresh();
        });
      }

      const big = () => Math.max(wm.offsetWidth * 0.2, 160);
      const fine = window.matchMedia("(hover:hover) and (pointer:fine)").matches;
      let autoTl: gsap.core.Timeline | null = null;
      const stopAuto = () => {
        if (autoTl) {
          autoTl.kill();
          autoTl = null;
        }
      };
      const startAuto = () => {
        stopAuto();
        setR(big());
        autoTl = gsap
          .timeline({ repeat: -1, yoyo: true, defaults: { ease: "sine.inOut" } })
          .fromTo(
            state,
            { x: wm.offsetWidth * 0.12, y: wm.offsetHeight * 0.35 },
            { x: wm.offsetWidth * 0.88, y: wm.offsetHeight * 0.65, duration: 4.5 }
          );
      };

      if (fine) {
        const onWmEnter = () => {
          stopAuto();
          setR(big());
        };
        const onWmMove = (e: PointerEvent) => {
          const b = wm.getBoundingClientRect();
          setX(e.clientX - b.left);
          setY(e.clientY - b.top);
        };
        const onWmLeave = () => setR(0);
        wm.addEventListener("pointerenter", onWmEnter);
        wm.addEventListener("pointermove", onWmMove);
        wm.addEventListener("pointerleave", onWmLeave);
        cleanupFns.push(() => {
          wm.removeEventListener("pointerenter", onWmEnter);
          wm.removeEventListener("pointermove", onWmMove);
          wm.removeEventListener("pointerleave", onWmLeave);
        });

        ScrollTrigger.create({
          trigger: wm,
          start: "top 80%",
          once: true,
          onEnter: () => {
            gsap
              .timeline({ delay: 1.2 })
              .to(state, { r: big() * 0.8, duration: 0.8, ease: "power2.out" })
              .to(state, { x: wm.offsetWidth * 0.85, duration: 1.6, ease: "power2.inOut" }, 0)
              .to(state, { r: 0, duration: 0.8, ease: "power2.in" }, "-=.6");
          },
        });

        letters.forEach((l) => {
          const onEnter = () => gsap.to(l, { yPercent: -6, duration: 0.5, ease: "power3.out" });
          const onLeave = () =>
            gsap.to(l, { yPercent: 0, duration: 0.9, ease: "elastic.out(1,.45)" });
          l.addEventListener("pointerenter", onEnter);
          l.addEventListener("pointerleave", onLeave);
          cleanupFns.push(() => {
            l.removeEventListener("pointerenter", onEnter);
            l.removeEventListener("pointerleave", onLeave);
          });
        });
      } else {
        ScrollTrigger.create({
          trigger: wm,
          start: "top 90%",
          end: "bottom top",
          onEnter: startAuto,
          onEnterBack: startAuto,
          onLeave: stopAuto,
          onLeaveBack: stopAuto,
        });
      }

      // Marquee
      if (first) {
        const w = first.offsetWidth || 1;
        const mq = gsap.to(track, { x: -w, duration: w / 60, ease: "none", repeat: -1 });
        ScrollTrigger.create({
          trigger: footer,
          start: "top bottom",
          end: "bottom top",
          onToggle: (s) => (s.isActive ? mq.play() : mq.pause()),
        });
        ScrollTrigger.create({
          start: 0,
          end: "max",
          onUpdate: (s) => {
            const v = Math.min(Math.abs(s.getVelocity()) / 400, 5);
            gsap.to(mq, {
              timeScale: 1 + v,
              duration: 0.3,
              overwrite: true,
              onComplete: () => {
                gsap.to(mq, { timeScale: 1, duration: 1.2 });
              },
            });
          },
        });
      }

      // Magnetic social buttons + CTA + Back to top
      if (fine) {
        gsap.utils.toArray<HTMLElement>(".gf-social a, .gf-cta, .gf-top", footer).forEach((el) => {
          const xTo = gsap.quickTo(el, "x", { duration: 0.5, ease: "power3" });
          const yTo = gsap.quickTo(el, "y", { duration: 0.5, ease: "power3" });
          const onMove = (e: PointerEvent) => {
            const b = el.getBoundingClientRect();
            xTo((e.clientX - b.left - b.width / 2) * 0.35);
            yTo((e.clientY - b.top - b.height / 2) * 0.35);
          };
          const onLeave = () => {
            xTo(0);
            yTo(0);
          };
          el.addEventListener("pointermove", onMove);
          el.addEventListener("pointerleave", onLeave);
          cleanupFns.push(() => {
            el.removeEventListener("pointermove", onMove);
            el.removeEventListener("pointerleave", onLeave);
          });
        });
      }

      // Ambient glow blobs
      gsap.utils.toArray<HTMLElement>(".gf-glow i", footer).forEach((b, i) => {
        gsap.to(b, {
          x: (i % 2 ? -1 : 1) * 80,
          y: (i - 1) * 60,
          duration: 12 + i * 3,
          ease: "sine.inOut",
          repeat: -1,
          yoyo: true,
        });
      });
      if (fine) {
        const glowEl = footer.querySelector<HTMLElement>(".gf-glow");
        if (glowEl) {
          const gx = gsap.quickTo(glowEl, "x", { duration: 1.4, ease: "power3" });
          const gy = gsap.quickTo(glowEl, "y", { duration: 1.4, ease: "power3" });
          const onFooterMove = (e: PointerEvent) => {
            const b = footer.getBoundingClientRect();
            gx((e.clientX - b.left - b.width / 2) * -0.03);
            gy((e.clientY - b.top - b.height / 2) * -0.03);
          };
          footer.addEventListener("pointermove", onFooterMove);
          cleanupFns.push(() => footer.removeEventListener("pointermove", onFooterMove));
        }
      }

      // Column link hover nudge
      gsap.utils.toArray<HTMLElement>(".gf-col a", footer).forEach((a) => {
        const onEnter = () => gsap.to(a, { x: 4, duration: 0.45, ease: "power3.out" });
        const onLeave = () => gsap.to(a, { x: 0, duration: 0.6, ease: "power3.out" });
        a.addEventListener("pointerenter", onEnter);
        a.addEventListener("pointerleave", onLeave);
        cleanupFns.push(() => {
          a.removeEventListener("pointerenter", onEnter);
          a.removeEventListener("pointerleave", onLeave);
        });
      });
    }, footerRef);

    let rt: number | undefined;
    const onResize = () => {
      fitWordmark();
      if (rt) window.clearTimeout(rt);
      rt = window.setTimeout(() => ScrollTrigger.refresh(), 200);
    };
    const onLoad = () => ScrollTrigger.refresh();
    window.addEventListener("resize", onResize);
    window.addEventListener("load", onLoad);

    return () => {
      window.clearInterval(clockTimer);
      if (rt) window.clearTimeout(rt);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("load", onLoad);
      cleanupFns.forEach((fn) => fn());
      ctx.revert();
    };
  }, []);

  const handleBackToTop = () => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  };

  const handleJoin = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (onJoinClick) {
      e.preventDefault();
      onJoinClick();
    }
  };

  return (
    <footer
      ref={footerRef}
      className="gdg-footer"
      id="footer"
      data-nav="dark"
      aria-label="Site footer"
    >
      <div className="gf-glow" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <div className="gf-grain" aria-hidden="true" />

      <div className="gf-grid">
        {/* brand */}
        <div className="gf-brand">
          <p className="gf-eyebrow" data-gf>
            <span className="gf-dots" aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </span>
            Google Developer Group · On Campus
          </p>

          <p className="gf-tagline" data-gf>
            Learn, build and <b>grow together</b> — the developer community of NSEC, Kolkata.
          </p>

          <a className="gf-mail" data-gf href="mailto:gdg.nsec@gmail.com">
            gdg.nsec@gmail.com
          </a>

          <a
            className="gf-cta"
            data-gf
            href="/login?role=participant"
            onClick={handleJoin}
          >
            Join the chapter
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </a>

          <ul className="gf-social" aria-label="Social links">
            <li data-gf>
              <a
                href="https://www.linkedin.com/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="LinkedIn"
                style={{ "--c": "#4285F4" } as React.CSSProperties}
              >
                <svg viewBox="0 0 24 24">
                  <path d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM3 9.75h4v11.5H3zM9.5 9.75h3.8v1.6h.06c.53-1 1.83-2.05 3.77-2.05 4.03 0 4.77 2.65 4.77 6.1v5.85h-4v-5.19c0-1.24-.02-2.83-1.73-2.83-1.73 0-2 1.35-2 2.74v5.28h-4z" />
                </svg>
              </a>
            </li>
            <li data-gf>
              <a
                href="https://www.instagram.com/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                style={{ "--c": "#EA4335" } as React.CSSProperties}
              >
                <svg viewBox="0 0 24 24">
                  <path d="M7.5 2h9A5.5 5.5 0 0 1 22 7.5v9a5.5 5.5 0 0 1-5.5 5.5h-9A5.5 5.5 0 0 1 2 16.5v-9A5.5 5.5 0 0 1 7.5 2zm0 2A3.5 3.5 0 0 0 4 7.5v9A3.5 3.5 0 0 0 7.5 20h9a3.5 3.5 0 0 0 3.5-3.5v-9A3.5 3.5 0 0 0 16.5 4zM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm5.25-3.25a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5z" />
                </svg>
              </a>
            </li>
            <li data-gf>
              <a
                href="https://github.com/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub"
                style={{ "--c": "#FBBC04" } as React.CSSProperties}
              >
                <svg viewBox="0 0 24 24">
                  <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.69 1.25 3.35.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.62 1.59.23 2.76.11 3.05.74.81 1.18 1.83 1.18 3.09 0 4.42-2.69 5.39-5.25 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5z" />
                </svg>
              </a>
            </li>
            <li data-gf>
              <a
                href="https://www.youtube.com/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="YouTube"
                style={{ "--c": "#34A853" } as React.CSSProperties}
              >
                <svg viewBox="0 0 24 24">
                  <path d="M22.54 6.42a2.78 2.78 0 0 0-1.95-1.96C18.88 4 12 4 12 4s-6.88 0-8.59.46A2.78 2.78 0 0 0 1.46 6.42 29 29 0 0 0 1 12a29 29 0 0 0 .46 5.58 2.78 2.78 0 0 0 1.95 1.96C5.12 20 12 20 12 20s6.88 0 8.59-.46a2.78 2.78 0 0 0 1.95-1.96A29 29 0 0 0 23 12a29 29 0 0 0-.46-5.58zM9.75 15.02V8.98L15.5 12z" />
                </svg>
              </a>
            </li>
          </ul>

          <p className="gf-loc" data-gf>
            Netaji Subhash Engineering College, Garia, Kolkata, India
          </p>

          <div className="gf-clock" data-gf role="timer" aria-label="Current time in Kolkata">
            <div className="gf-clock-top">
              <span>CASIO · NSEC</span>
              <span className="gf-live">
                <i />
                IST
              </span>
            </div>
            <div className="gf-watch-screen" aria-hidden="true">
              <div className="gf-watch-meta">
                <span className="gf-ap" ref={apRef}>
                  --
                </span>
                <span ref={dateRef}>--</span>
              </div>
              <div className="gf-time">
                <span className="gf-hm">
                  <span ref={hourRef}>--</span>
                  <span className="colon">:</span>
                  <span ref={minRef}>--</span>
                </span>
                <span className="gf-sec" ref={secRef}>
                  --
                </span>
              </div>
            </div>
            <div className="gf-clock-foot">
              <span>KOLKATA</span>
              <span>ALARM CHRONO</span>
            </div>
          </div>
        </div>

        {/* right column: links + chapter telemetry */}
        <div className="gf-right">
          <nav className="gf-nav" aria-label="Footer">
            <div className="gf-col">
              <h3 data-gf>[ Explore ]</h3>
              <ul>
                <li data-gf>
                  <a href="#top">Home</a>
                </li>
                <li data-gf>
                  <a href="#manifesto">About GDG NSEC</a>
                </li>
                <li data-gf>
                  <a href="#events">Events</a>
                </li>
                <li data-gf>
                  <a href="#team">Core team</a>
                </li>
                <li data-gf>
                  <a href="#faq">FAQs</a>
                </li>
              </ul>
            </div>
            <div className="gf-col">
              <h3 data-gf>[ Community ]</h3>
              <ul>
                <li data-gf>
                  <a href="/login?role=participant">Member dashboard</a>
                </li>
                <li data-gf>
                  <a href="/login?role=participant">
                    Leaderboard <span className="new">Live</span>
                  </a>
                </li>
                <li data-gf>
                  <a href="/login?role=core-team">Core team portal</a>
                </li>
                <li data-gf>
                  <a href="/login?role=admin">Admin console</a>
                </li>
                <li data-gf>
                  <a href="/login?role=participant" onClick={handleJoin}>
                    Become a member
                  </a>
                </li>
              </ul>
            </div>
            <div className="gf-col">
              <h3 data-gf>[ Tracks ]</h3>
              <ul>
                <li data-gf>
                  <a href="#events">Web development</a>
                </li>
                <li data-gf>
                  <a href="#events">Android &amp; Flutter</a>
                </li>
                <li data-gf>
                  <a href="#events">Cloud &amp; DevOps</a>
                </li>
                <li data-gf>
                  <a href="#events">AI / ML</a>
                </li>
                <li data-gf>
                  <a href="#events">UI / UX design</a>
                </li>
                <li data-gf>
                  <a href="#events">Competitive coding</a>
                </li>
              </ul>
            </div>
            <div className="gf-col">
              <h3 data-gf>[ Chapter ]</h3>
              <ul>
                <li data-gf>
                  <a href="#faq">FAQs</a>
                </li>
                <li data-gf>
                  <a href="mailto:gdg.nsec@gmail.com">Contact us</a>
                </li>
                <li data-gf>
                  <a href="#cta">Partner with us</a>
                </li>
                <li data-gf>
                  <a
                    href="https://developers.google.com/community/gdg"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    GDG global
                  </a>
                </li>
                <li data-gf>
                  <a
                    href="https://gdg.community.dev/gdg-on-campus-netaji-subhash-engineering-college-kolkata-india/"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    GDG community
                  </a>
                </li>
              </ul>
            </div>
          </nav>

          <div className="gf-stats-bar" data-gf aria-label="Chapter highlights">
            <div className="gf-stat" data-accent="blue">
              <b>2,400+</b>
              <span>Campus Builders</span>
            </div>
            <div className="gf-stat" data-accent="red">
              <b>48+</b>
              <span>Workshops &amp; Jams</span>
            </div>
            <div className="gf-stat" data-accent="yellow">
              <b>12+</b>
              <span>Hackathons Hosted</span>
            </div>
            <div className="gf-stat" data-accent="green">
              <b>Season &apos;26</b>
              <span>Kolkata · Active</span>
            </div>
          </div>
        </div>
      </div>

      {/* marquee */}
      <div className="gf-marquee" aria-hidden="true">
        <div className="gf-track" ref={trackRef}>
          <span>
            {MARQUEE_ITEMS.map((item) => (
              <React.Fragment key={item}>
                {item} <em />{" "}
              </React.Fragment>
            ))}
          </span>
        </div>
      </div>

      <div className="gf-bottom">
        <div className="gf-legal" data-gf>
          <p>
            © <span ref={yearRef}>2026</span> GDG on Campus NSEC. All rights reserved.
          </p>
          <p className="gf-hint">move your cursor over the logo</p>
          <nav aria-label="Legal">
            <a href="#faq">Privacy policy</a>
            <a href="#faq">Terms of use</a>
            <a href="#faq">Code of conduct</a>
            <button
              className="gf-top"
              type="button"
              aria-label="Back to top"
              onClick={handleBackToTop}
            >
              Top{" "}
              <span>
                <svg viewBox="0 0 24 24">
                  <path d="M12 19V5M5 12l7-7 7 7" />
                </svg>
              </span>
            </button>
          </nav>
        </div>

        <div className="gf-wm-wrap">
          <div className="gf-wm" ref={wmRef} aria-hidden="true">
            <span className="base" ref={baseRef}>
              {WORDMARK.split("").map((ch, idx) => (
                <span key={idx}>{ch === " " ? "\u00A0" : ch}</span>
              ))}
            </span>
            <span className="fx2">GDG NSEC</span>
            <span className="fx">GDG NSEC</span>
          </div>
          <span className="sr-only">GDG on Campus NSEC</span>
        </div>
      </div>
    </footer>
  );
}
