"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const HEAT_COLS = 22;
const HEAT_ROWS = 7;
let heatSeed = 11;
const heatRnd = () => ((heatSeed = (heatSeed * 9301 + 49297) % 233280) / 233280);
const HEAT_CELLS: { level: string; d: string }[] = [];
for (let c = 0; c < HEAT_COLS; c++) {
  for (let r = 0; r < HEAT_ROWS; r++) {
    const w = Math.min(1, (c / HEAT_COLS) * 1.15 + 0.1);
    const v = heatRnd();
    const level = String(v < 0.42 ? 0 : v < 0.42 + 0.2 * (1 - w) ? 1 : v < 0.82 ? 2 : v < 0.95 ? 3 : 4);
    const d = Math.hypot(c - 14, (r - 3) * 1.6).toFixed(1);
    HEAT_CELLS.push({ level, d });
  }
}

export default function Bento() {
  const rootRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    if (gsap && ScrollTrigger) {
      gsap.registerPlugin(ScrollTrigger);
    }

    const root = rootRef.current;
    if (!root) return;

    const $ = (id: string) => document.getElementById(id);
    const RM = window.matchMedia("(prefers-reduced-motion:reduce)").matches;

    // Track all intervals and timeouts for cleanup
    const intervals: NodeJS.Timeout[] = [];
    const timeouts: NodeJS.Timeout[] = [];
    const observers: (IntersectionObserver | ResizeObserver)[] = [];
    const triggers: ScrollTrigger[] = [];

    /* ---------- glossy icons ---------- */
    let uid = 0;
    const GL: Record<string, string> = {
      user: '<circle cx="100" cy="84" r="19"/><path d="M64 140c4-24 22-32 36-32s32 8 36 32"/>',
      link: '<path d="M86 114a20 20 0 0 1 0-28l10-10a20 20 0 0 1 28 28l-6 6M114 86a20 20 0 0 1 0 28l-10 10a20 20 0 0 1-28-28l6-6"/>',
      cal: '<rect x="64" y="70" width="72" height="66" rx="12"/><path d="M64 92h72M86 60v14M114 60v14M86 116l10 10 20-22"/>',
      eye: '<path d="M54 100s18-32 46-32 46 32 46 32-18 32-46 32-46-32-46-32z"/><circle cx="100" cy="100" r="12"/>',
      merge: '<circle cx="78" cy="68" r="11"/><circle cx="78" cy="132" r="11"/><circle cx="126" cy="132" r="11"/><path d="M78 79v42M126 121v-18a22 22 0 0 0-22-22H92"/>',
      code: '<path d="M84 80 62 100l22 20M116 80l22 20-22 20M107 68 93 132"/>',
      bolt: '<path d="M110 62 76 108h24l-8 32 36-48h-26z"/>',
      term: '<path d="M72 82l26 18-26 18M106 124h30"/>',
      mic: '<rect x="88" y="60" width="24" height="46" rx="12"/><path d="M72 98a28 28 0 0 0 56 0M100 126v16M86 142h28"/>',
    };
    const HEX: Record<string, string> = {
      code: "#4285F4",
      bolt: "#EA4335",
      term: "#34A853",
      mic: "#FBBC04",
    };

    function icon(kind: string, hex?: string, txt?: string) {
      const i = "g" + uid++;
      const color = hex || "#4285F4";
      const g =
        kind === "txt"
          ? `<text x="100" y="102" text-anchor="middle" dominant-baseline="central" font-family="Inter,sans-serif" font-weight="700" font-size="${(txt && txt.length > 2) ? 50 : 62}" fill="#fff" stroke="none" letter-spacing="-2">${txt || ""}</text>`
          : GL[kind] || "";
      return `<svg viewBox="0 0 200 200" aria-hidden="true"><defs>
      <linearGradient id="${i}r" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".22" stop-color="${color}"/><stop offset="1" stop-color="${color}" stop-opacity=".4"/></linearGradient>
      <linearGradient id="${i}f" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2A3344"/><stop offset=".5" stop-color="#0B0E14"/><stop offset="1" stop-color="#04060A"/></linearGradient>
      <radialGradient id="${i}h" cx="22%" cy="18%" r="75%"><stop offset="0" stop-color="${color}" stop-opacity=".6"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>
      <filter id="${i}b" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3.5"/></filter></defs>
      <rect x="14" y="14" width="172" height="172" rx="46" fill="url(#${i}r)"/>
      <rect x="32" y="32" width="136" height="136" rx="32" fill="url(#${i}f)"/>
      <rect x="32" y="32" width="136" height="136" rx="32" fill="url(#${i}h)"/>
      <path d="M44 122V76a32 32 0 0 1 32-32h46" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="3" stroke-linecap="round"/>
      <g fill="none" stroke="${color}" stroke-width="18" stroke-linecap="round" stroke-linejoin="round" opacity=".55" filter="url(#${i}b)">${g}</g>
      <g fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round" stroke-linejoin="round">${g}</g></svg>`;
    }

    root.querySelectorAll<HTMLElement>("[data-icon]").forEach((el) => {
      const k = el.dataset.icon || "";
      el.innerHTML = icon(k, HEX[k]);
    });

    /* ---------- headline split ---------- */
    root.querySelectorAll<HTMLElement>("[data-split]").forEach((h) => {
      h.setAttribute("aria-label", (h.textContent || "").replace(/\s+/g, " ").trim());
      let idx = 0;
      const walk = (n: Node) =>
        [...n.childNodes].forEach((c) => {
          if (c.nodeType === 3) {
            const f = document.createDocumentFragment();
            (c.textContent || "").split(/(\s+)/).forEach((t) => {
              if (!t) return;
              if (/^\s+$/.test(t)) {
                f.appendChild(document.createTextNode(" "));
                return;
              }
              const w = document.createElement("span");
              w.className = "w";
              w.setAttribute("aria-hidden", "true");
              w.textContent = t;
              w.style.transitionDelay = (idx++ * 0.07).toFixed(2) + "s";
              f.appendChild(w);
            });
            c.replaceWith(f);
          } else if (c.nodeType === 1) {
            walk(c);
          }
        });
      walk(h);
    });

    /* ---------- reveal ---------- */
    const targets = [...root.querySelectorAll("[data-rv],[data-split]")];
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver(
        (es) =>
          es.forEach((e) => {
            if (e.isIntersecting) {
              e.target.classList.add("in");
              io.unobserve(e.target);
            }
          }),
        { threshold: 0.14, rootMargin: "0px 0px -4% 0px" }
      );
      targets.forEach((t) => io.observe(t));
      observers.push(io);
    } else {
      targets.forEach((t) => t.classList.add("in"));
    }

    /* ---------- showcase ---------- */
    const scenes = [0, 1, 2, 3].map((i) => $("s" + i));
    const thumbs = [...root.querySelectorAll<HTMLElement>(".thumb")];
    const show = $("show");
    const dock = $("dock");
    const pill = $("pill");
    const stage = $("bentoStage") || $("stage");
    const DUR = 8;
    const RGBS = ["66,133,244", "234,67,53", "52,168,83", "251,188,4"];
    let cur = 0;
    let typeTok = 0;
    let seen = false;
    let ready = false;

    thumbs.forEach((t) => t.style.setProperty("--dur", DUR + "s"));
    if (pill) {
      pill.innerHTML = RGBS.map((c) => `<i style="--rgb:${c}"></i>`).join("");
    }
    const layers = pill ? [...pill.children] : [];
    const icons = thumbs.map((t) => t.querySelector<HTMLElement>(".tp"));
    const spot = (n: number) => {
      const t = thumbs[n];
      return t ? { x: t.offsetLeft, y: t.offsetTop, w: t.offsetWidth, h: t.offsetHeight } : { x: 0, y: 0, w: 0, h: 0 };
    };

    /* liquid pill: stretches across, then snaps onto the new tab */
    function movePill(n: number, instant?: boolean) {
      if (!pill) return;
      const p = spot(n);
      if (!gsap) {
        (pill as HTMLElement).style.transform = `translate(${p.x}px,${p.y}px)`;
        (pill as HTMLElement).style.width = p.w + "px";
        (pill as HTMLElement).style.height = p.h + "px";
        layers.forEach((l, i) => ((l as HTMLElement).style.opacity = i === n ? "1" : "0"));
        return;
      }
      gsap.killTweensOf(pill);
      if (instant || !ready || RM) {
        gsap.set(pill, { x: p.x, y: p.y, width: p.w, height: p.h, scaleY: 1 });
        gsap.set(layers, { opacity: (i: number) => (i === n ? 1 : 0) });
        return;
      }
      const x0 = Number(gsap.getProperty(pill, "x"));
      const w0 = Number(gsap.getProperty(pill, "width"));
      const sx = Math.min(x0, p.x);
      const ex = Math.max(x0 + w0, p.x + p.w);
      gsap
        .timeline()
        .to(pill, { x: sx, width: ex - sx, y: p.y, height: p.h, scaleY: 0.86, duration: 0.2, ease: "power2.in" })
        .to(pill, { x: p.x, width: p.w, scaleY: 1, duration: 0.8, ease: "elastic.out(1,.65)" });
      gsap.to(layers, { opacity: (i: number) => (i === n ? 1 : 0), duration: 0.4 });
    }

    /* active icon pops and wiggles, others settle */
    function popIcons(n: number) {
      if (!gsap || RM) return;
      icons.forEach((ic, i) => {
        if (!ic) return;
        gsap.killTweensOf(ic);
        if (i === n) {
          gsap
            .timeline()
            .to(ic, { scale: 1.35, y: -5, opacity: 1, duration: 0.28, ease: "power2.out" })
            .to(ic, { rotate: -14, duration: 0.1 })
            .to(ic, { rotate: 12, duration: 0.12 })
            .to(ic, { rotate: 0, scale: 1.22, duration: 0.4, ease: "elastic.out(1,.5)" });
        } else {
          gsap.to(ic, { scale: 1, y: 0, rotate: 0, opacity: 0.5, duration: 0.4, ease: "power2.out" });
        }
      });
    }

    /* ring + sparks on switch */
    function burst(n: number, count: number) {
      if (!gsap || RM || !dock) return;
      const t = thumbs[n];
      if (!t) return;
      const cx = t.offsetLeft + t.offsetWidth / 2;
      const cy = t.offsetTop + t.offsetHeight * 0.4;
      const c = RGBS[n];

      const ring = document.createElement("i");
      ring.className = "ring";
      ring.style.cssText = `--rgb:${c};left:${cx}px;top:${cy}px`;
      dock.appendChild(ring);
      gsap.fromTo(ring, { scale: 0.4, opacity: 0.9 }, { scale: 2.6, opacity: 0, duration: 0.8, ease: "power2.out", onComplete: () => ring.remove() });

      for (let k = 0; k < count; k++) {
        const sp = document.createElement("i");
        sp.className = "spark";
        sp.style.cssText = `--rgb:${k % 3 === 0 ? "255,255,255" : c};left:${cx}px;top:${cy}px`;
        dock.appendChild(sp);
        const a = (Math.PI * 2 * k) / count + Math.random() * 0.5;
        const d = 36 + Math.random() * 34;
        gsap.fromTo(
          sp,
          { x: 0, y: 0, scale: 1, opacity: 1 },
          { x: Math.cos(a) * d, y: Math.sin(a) * d - 8, scale: 0, opacity: 0, duration: 0.6 + Math.random() * 0.4, ease: "power3.out", onComplete: () => sp.remove() }
        );
      }
    }

    /* scene entrance */
    function animIn(n: number) {
      if (!gsap || RM) return;
      const sc = scenes[n];
      if (!sc) return;
      const ico = sc.querySelector(".ico");
      const vis = sc.querySelector(".vis");
      if (!ico || !vis) return;

      gsap.killTweensOf(ico);
      gsap.set(vis, { clearProps: "transform" });
      gsap
        .timeline({ defaults: { ease: "power3.out" } })
        .fromTo(ico, { scale: 0.5, rotate: -16, y: 46, opacity: 0 }, { scale: 1, rotate: 0, y: 0, opacity: 1, duration: 1, ease: "back.out(1.7)" }, 0)
        .fromTo(sc.querySelector(".dots"), { scale: 0.5, opacity: 0 }, { scale: 1, opacity: 0.7, duration: 1.1 }, 0)
        .fromTo(sc.querySelectorAll(".row,.team,.lbh,.term,.steps,.wave"), { x: -34, opacity: 0, filter: "blur(8px)" }, { x: 0, opacity: 1, filter: "blur(0px)", duration: 0.7, stagger: 0.09, clearProps: "filter,transform" }, 0.12)
        .fromTo(sc.querySelectorAll(".cap .tag,.cap h3,.cap p"), { y: 22, opacity: 0, filter: "blur(6px)" }, { y: 0, opacity: 1, filter: "blur(0px)", duration: 0.7, stagger: 0.08, clearProps: "filter,transform" }, 0.3)
        .add(() => {
          gsap.to(ico, { y: -9, rotate: 2.5, duration: 2.4, yoyo: true, repeat: -1, ease: "sine.inOut" });
        }, 1);
    }

    function go(n: number, user?: boolean) {
      cur = n;
      scenes.forEach((sc, i) => {
        if (!sc) return;
        sc.classList.toggle("on", i === n);
        if (i !== n && gsap) {
          const ic = sc.querySelector(".ico");
          if (ic) gsap.killTweensOf(ic);
        }
      });
      thumbs.forEach((t, i) => {
        t.setAttribute("aria-selected", String(i === n));
        t.classList.remove("on");
      });
      if (thumbs[n]) {
        void thumbs[n].offsetWidth;
        thumbs[n].classList.add("on");
      }
      movePill(n);
      popIcons(n);
      if (ready) burst(n, user ? 12 : 5);
      if (n === 2) typeTerm();
      if (seen) animIn(n);
    }

    thumbs.forEach((t, i) => {
      t.addEventListener("click", () => go(i, true));
      t.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          const j = (i + (e.key === "ArrowRight" ? 1 : 3)) % 4;
          go(j, true);
          thumbs[j]?.focus();
        }
      });
      t.addEventListener("animationend", (e) => {
        if (e.animationName === "prog" && t.classList.contains("on")) {
          go((cur + 1) % 4);
        }
      });
    });

    if (RM) {
      thumbs.forEach((t) => t.classList.remove("on"));
      if (thumbs[0]) {
        thumbs[0].classList.add("on");
        thumbs[0].style.setProperty("--dur", "0s");
      }
    }

    if (show) {
      show.addEventListener("pointerenter", () => show.classList.add("paused"));
      show.addEventListener("pointerleave", () => show.classList.remove("paused"));
      show.addEventListener("focusin", () => show.classList.add("paused"));
      show.addEventListener("focusout", () => show.classList.remove("paused"));

      if ("IntersectionObserver" in window) {
        const showObs = new IntersectionObserver((es) =>
          es.forEach((e) => {
            const v = e.isIntersecting;
            show.classList.toggle("offscreen", !v);
            show.classList.toggle("paused", !v);
            if (v && !seen) {
              seen = true;
              animIn(cur);
              if (gsap && !RM) {
                gsap.from(thumbs, { y: 34, opacity: 0, scale: 0.7, duration: 0.8, stagger: 0.09, ease: "back.out(2)", delay: 0.25, clearProps: "transform,opacity" });
                if (pill) gsap.from(pill, { opacity: 0, duration: 0.6, delay: 0.5 });
              }
            }
          })
        );
        showObs.observe(show);
        observers.push(showObs);
      } else {
        seen = true;
        animIn(cur);
      }
    }

    /* swipe the stage on touch screens */
    let tx0 = 0;
    let ty0 = 0;
    if (stage) {
      stage.addEventListener(
        "touchstart",
        (e: TouchEvent) => {
          tx0 = e.touches[0].clientX;
          ty0 = e.touches[0].clientY;
        },
        { passive: true }
      );
      stage.addEventListener(
        "touchend",
        (e: TouchEvent) => {
          const t = e.changedTouches[0];
          const dx = t.clientX - tx0;
          const dy = t.clientY - ty0;
          if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) {
            go((cur + (dx < 0 ? 1 : 3)) % 4, true);
          }
        },
        { passive: true }
      );

      /* 3D tilt on the big icon (mouse only) */
      if (gsap && !RM && window.matchMedia("(pointer:fine)").matches) {
        stage.addEventListener("pointermove", (e: MouseEvent) => {
          const r = stage.getBoundingClientRect();
          const px = (e.clientX - r.left) / r.width - 0.5;
          const py = (e.clientY - r.top) / r.height - 0.5;
          const visEl = scenes[cur]?.querySelector(".vis");
          if (visEl) {
            gsap.to(visEl, {
              rotateY: px * 18,
              rotateX: -py * 18,
              x: px * 14,
              y: py * 10,
              transformPerspective: 700,
              duration: 0.6,
              ease: "power2.out",
              overwrite: "auto",
            });
          }
        });
        stage.addEventListener("pointerleave", () => {
          const visEl = scenes[cur]?.querySelector(".vis");
          if (visEl) {
            gsap.to(visEl, { rotateX: 0, rotateY: 0, x: 0, y: 0, duration: 0.9, ease: "elastic.out(1,.6)" });
          }
        });
      }
    }

    const onResize = () => movePill(cur, true);
    window.addEventListener("resize", onResize);
    if ("ResizeObserver" in window && dock) {
      const ro = new ResizeObserver(() => movePill(cur, true));
      ro.observe(dock);
      observers.push(ro);
    }

    /* terminal typing */
    const SEQ: [string, string][] = [
      ["$ ", "pr"],
      ["flutter create gdg_app\n", ""],
      ["✓ ", "ok"],
      ["Project created\n", "cm"],
      ["$ ", "pr"],
      ["flutter run -d chrome\n", ""],
      ["✓ ", "ok"],
      ["App is running\n", "cm"],
      ["$ ", "pr"],
      ["firebase deploy\n", ""],
      ["✓ ", "ok"],
      ["Live. Share the link.", ""],
    ];
    function typeTerm() {
      const pre = $("term");
      if (!pre) return;
      const tok = ++typeTok;
      pre.textContent = "";
      if (RM) {
        pre.innerHTML = SEQ.map(([t, c]) => (c ? `<span class="${c}">${t}</span>` : t)).join("");
        return;
      }
      let seg = 0;
      let ch = 0;
      let cur2: HTMLElement | null = null;
      const caret = document.createElement("span");
      caret.className = "caret";
      const step = () => {
        if (tok !== typeTok || seg >= SEQ.length) return;
        const [t, c] = SEQ[seg];
        if (!cur2) {
          cur2 = document.createElement("span");
          if (c) cur2.className = c;
          pre.appendChild(cur2);
        }
        cur2.textContent = t.slice(0, ++ch);
        pre.appendChild(caret);
        if (ch >= t.length) {
          seg++;
          ch = 0;
          cur2 = null;
          timeouts.push(setTimeout(step, t.endsWith("\n") ? 260 : 40));
        } else {
          timeouts.push(setTimeout(step, t.length > 10 ? 26 : 50));
        }
      };
      timeouts.push(setTimeout(step, 450));
    }

    /* waveform + clock */
    const wave = $("wave");
    if (wave && !wave.children.length) {
      for (let i = 0; i < 34; i++) {
        const b = document.createElement("i");
        b.style.setProperty("--i", String(i));
        b.style.setProperty("--a", (0.25 + Math.random() * 0.75).toFixed(2));
        wave.appendChild(b);
      }
    }
    let left = 86381;
    const clk = $("clk");
    if (!RM && clk) {
      const clkTimer = setInterval(() => {
        if (show && show.classList.contains("offscreen")) return;
        left = left <= 0 ? 86399 : left - 1;
        const p = (n: number) => String(n).padStart(2, "0");
        clk.textContent = `${p(Math.floor(left / 3600))}:${p(Math.floor((left % 3600) / 60))}:${p(left % 60)}`;
      }, 1000);
      intervals.push(clkTimer);
    }

    /* heat map */
    const heat = $("heat");
    if (heat && !heat.children.length) {
      HEAT_CELLS.forEach((cell) => {
        const i = document.createElement("i");
        i.dataset.l = cell.level;
        i.style.setProperty("--d", cell.d);
        heat.appendChild(i);
      });
    }

    /* pull-request statuses */
    const chips = [...root.querySelectorAll<HTMLElement>("#prs .chip")];
    const ST: [string, string][] = [
      ["o", "Open"],
      ["r", "In review"],
      ["m", "Merged"],
    ];
    const stIdx = [2, 1, 0];
    if (!RM && chips.length) {
      const prTimer = setInterval(() => {
        if (show && show.classList.contains("offscreen")) return;
        const k = Math.floor(Math.random() * 3);
        stIdx[k] = (stIdx[k] + 1) % 3;
        const c = chips[k];
        if (c) {
          c.className = "chip " + ST[stIdx[k]][0];
          c.textContent = ST[stIdx[k]][1];
          c.classList.remove("pop");
          void c.offsetWidth;
          c.classList.add("pop");
        }
      }, 2300);
      intervals.push(prTimer);
    }

    /* ---------- n8n-style workflows ---------- */
    const CHECK = '<svg viewBox="0 0 16 16"><path d="M3.5 8.5l3 3L12.5 5"/></svg>';
    interface WorkflowNode {
      id: string;
      x: number;
      y: number;
      s: number;
      k: string;
      rgb: string;
      hex: string;
      t: number;
      txt?: string;
      l?: string;
      sub?: string;
    }
    interface WorkflowSpec {
      nodes: WorkflowNode[];
      edges: [string, string, number][];
      ev: [number, string][];
    }

    function buildFlow(el: HTMLElement | null, spec: WorkflowSpec) {
      if (!el) return;
      const W = 520;
      const H = 320;
      const by: Record<string, WorkflowNode> = {};
      spec.nodes.forEach((n) => (by[n.id] = n));
      const hasIn = new Set(spec.edges.map((e) => e[1]));
      const hasOut = new Set(spec.edges.map((e) => e[0]));
      let h = `<svg class="wires" viewBox="0 0 ${W} ${H}" aria-hidden="true">`;
      spec.edges.forEach(([a, b, t]) => {
        const A = by[a];
        const B = by[b];
        const x1 = (A.x / 100) * W + (A.s / 200) * W;
        const y1 = (A.y / 100) * H;
        const x2 = (B.x / 100) * W - (B.s / 200) * W;
        const y2 = (B.y / 100) * H;
        const dx = (x2 - x1) * 0.55;
        const d = `M${x1.toFixed(1)} ${y1.toFixed(1)}C${(x1 + dx).toFixed(1)} ${y1.toFixed(1)} ${(x2 - dx).toFixed(1)} ${y2.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
        h += `<path class="wp" d="${d}"/><path class="wf" pathLength="100" d="${d}" style="--t:${t}s;--rgb:${A.rgb}"/>`;
      });
      h += "</svg>";
      spec.nodes.forEach((n) => {
        h += `<div class="nd" style="left:calc(${n.x}% - ${n.s / 2}cqw);top:${n.y}%;--s:${n.s}cqw;--t:${n.t}s;--rgb:${n.rgb}"><span class="ni">${icon(n.k, n.hex, n.txt)}</span>${hasIn.has(n.id) ? '<i class="pt l"></i>' : ""}${hasOut.has(n.id) ? '<i class="pt r"></i>' : ""}<span class="ok">${CHECK}</span>${n.l ? `<span class="lb"><b>${n.l}</b><small>${n.sub}</small></span>` : ""}</div>`;
      });
      el.innerHTML = h;
    }

    const B: [string, string][] = [
      ["66,133,244", "#4285F4"],
      ["234,67,53", "#EA4335"],
      ["251,188,4", "#FBBC04"],
      ["52,168,83", "#34A853"],
    ];
    const bn = (i: number, txt: string, y: number): WorkflowNode => ({
      id: "b" + i,
      x: 9,
      y,
      s: 9.5,
      k: "txt",
      txt,
      rgb: B[i % 4][0],
      hex: B[i % 4][1],
      t: +(i * 0.45).toFixed(2),
    });

    const specA: WorkflowSpec = {
      nodes: [
        bn(0, "CSE", 12),
        bn(1, "IT", 31),
        bn(2, "ECE", 50),
        bn(3, "EE", 69),
        bn(4, "ME", 88),
        { id: "c", x: 50, y: 50, s: 15, k: "code", rgb: B[0][0], hex: B[0][1], t: 3.1, l: "GDG NSEC", sub: "one community" },
        { id: "r0", x: 88, y: 22, s: 11, k: "term", rgb: B[3][0], hex: B[3][1], t: 4.7, l: "Study jams", sub: "learn" },
        { id: "r1", x: 88, y: 50, s: 11, k: "bolt", rgb: B[1][0], hex: B[1][1], t: 5.0, l: "Hackathons", sub: "build" },
        { id: "r2", x: 88, y: 78, s: 11, k: "user", rgb: B[2][0], hex: B[2][1], t: 5.3, l: "Project teams", sub: "ship" },
      ],
      edges: [
        ["b0", "c", 0.55],
        ["b1", "c", 1],
        ["b2", "c", 1.45],
        ["b3", "c", 1.9],
        ["b4", "c", 2.35],
        ["c", "r0", 3.7],
        ["c", "r1", 3.7],
        ["c", "r2", 3.7],
      ],
      ev: [
        [0, "Collecting members from every branch"],
        [3.1, "GDG NSEC · matching tracks"],
        [4.7, "Routing to programmes"],
        [6.4, "Done · everyone has a way in"],
      ],
    };

    const specB: WorkflowSpec = {
      nodes: [
        { id: "m0", x: 12, y: 50, s: 11, k: "user", rgb: B[0][0], hex: B[0][1], t: 0, l: "New member", sub: "joins the chapter" },
        { id: "m1", x: 35, y: 50, s: 11, k: "link", rgb: B[1][0], hex: B[1][1], t: 1.9, l: "Mentor match", sub: "paired by track" },
        { id: "m2", x: 62, y: 26, s: 11, k: "cal", rgb: B[2][0], hex: B[2][1], t: 3.9, l: "Weekly check-in", sub: "every week" },
        { id: "m3", x: 62, y: 74, s: 11, k: "eye", rgb: B[3][0], hex: B[3][1], t: 4.2, l: "Project review", sub: "with seniors" },
        { id: "m4", x: 88, y: 50, s: 11, k: "merge", rgb: B[0][0], hex: B[0][1], t: 6.1, l: "First PR merged", sub: "shipped" },
      ],
      edges: [
        ["m0", "m1", 0.6],
        ["m1", "m2", 2.6],
        ["m1", "m3", 2.6],
        ["m2", "m4", 4.8],
        ["m3", "m4", 5.1],
      ],
      ev: [
        [0, "New member joined"],
        [1.9, "Matching with a mentor"],
        [3.9, "Weekly check-ins started"],
        [6.1, "First pull request merged"],
      ],
    };

    (
      [
        ["flowA", "stA", specA],
        ["flowB", "stB", specB],
      ] as const
    ).forEach(([fid, sid, spec]) => {
      const fl = $(fid);
      const st = $(sid);
      if (!fl || !st) return;
      buildFlow(fl, spec);
      if (RM) {
        fl.classList.add("static");
        return;
      }
      let flowTimers: NodeJS.Timeout[] = [];
      let running = false;
      const clear = () => {
        flowTimers.forEach(clearTimeout);
        flowTimers = [];
      };
      const cycle = () => {
        clear();
        spec.ev.forEach(([t, txt]) =>
          flowTimers.push(
            setTimeout(() => {
              st.classList.add("sw");
              flowTimers.push(
                setTimeout(() => {
                  st.textContent = txt;
                  st.classList.remove("sw");
                }, 170)
              );
            }, t * 1000)
          )
        );
        flowTimers.push(setTimeout(cycle, 10000));
      };
      const start = () => {
        if (running) return;
        running = true;
        fl.classList.remove("run");
        void fl.offsetWidth;
        fl.classList.add("run");
        st.textContent = spec.ev[0][1];
        cycle();
      };
      const stop = () => {
        running = false;
        clear();
        fl.classList.remove("run");
      };
      if ("IntersectionObserver" in window) {
        const flowObs = new IntersectionObserver((es) => es.forEach((e) => (e.isIntersecting ? start() : stop())), { threshold: 0.25 });
        flowObs.observe(fl);
        observers.push(flowObs);
      } else {
        start();
      }
    });

    /* ---------- gsap scroll extras ---------- */
    if (gsap && ScrollTrigger && !RM) {
      root.querySelectorAll<HTMLElement>(".t3 .canvas").forEach((c) => {
        const t3 = gsap.from(c, {
          clipPath: "inset(0% 100% 0% 0% round 16px)",
          duration: 1.1,
          ease: "power3.inOut",
          clearProps: "clipPath",
          scrollTrigger: { trigger: c, start: "top 88%", once: true },
        });
        if (t3.scrollTrigger) triggers.push(t3.scrollTrigger);
      });

      const t4 = gsap.to("#events .lede", {
        y: -34,
        ease: "none",
        scrollTrigger: { trigger: "#events", start: "top top", end: "bottom top", scrub: true },
      });
      if (t4.scrollTrigger) triggers.push(t4.scrollTrigger);
    }

    /* pointer spotlight on panels */
    if (window.matchMedia("(pointer:fine)").matches) {
      root.querySelectorAll<HTMLElement>(".frame").forEach((f) => {
        f.addEventListener("pointermove", (e: MouseEvent) => {
          const p = f.querySelector<HTMLElement>(".panel");
          if (!p) return;
          const r = p.getBoundingClientRect();
          p.style.setProperty("--mx", e.clientX - r.left + "px");
          p.style.setProperty("--my", e.clientY - r.top + "px");
        });
      });
    }

    go(0);
    ready = true;
    movePill(0, true);

    return () => {
      window.removeEventListener("resize", onResize);
      intervals.forEach(clearInterval);
      timeouts.forEach(clearTimeout);
      observers.forEach((o) => o.disconnect());
      triggers.forEach((st) => st.kill());
    };
  }, []);

  return (
    <section className="sec" id="events" data-nav="dark" aria-labelledby="h" ref={rootRef}>
      <div className="wrap">
        <div className="head">
          <div>
            <span className="eyebrow" data-rv>
              <i></i>What we do
            </span>
            <h2 className="big" id="h" data-split>
              Where ideas become <em>things you can ship.</em>
            </h2>
          </div>
          <p className="lede" data-rv style={{ "--d": ".15s" } as React.CSSProperties}>
            Workshops, hackathons, study jams and talks. All run by students, all open to every branch.
          </p>
        </div>

        <div className="grid">
          {/* ============ showcase ============ */}
          <div className="show" id="show" data-rv>
            <div className="frame">
              <div className="panel stage" id="bentoStage">
                <div className="scene on" id="s0" role="tabpanel" aria-labelledby="t0" style={{ "--rgb": "66,133,244", "--c": "#4285F4" } as React.CSSProperties}>
                  <div className="vis">
                    <span className="dots"></span>
                    <div className="ico" data-icon="code"></div>
                  </div>
                  <div className="side">
                    <div className="chk">
                      <div className="row" style={{ "--i": 0 } as React.CSSProperties}>
                        <span className="box">
                          <svg viewBox="0 0 16 16">
                            <path d="M3 8.5l3.2 3L13 4.5" />
                          </svg>
                        </span>
                        Dev environment ready
                      </div>
                      <div className="row" style={{ "--i": 1 } as React.CSSProperties}>
                        <span className="box">
                          <svg viewBox="0 0 16 16">
                            <path d="M3 8.5l3.2 3L13 4.5" />
                          </svg>
                        </span>
                        First widget on screen
                      </div>
                      <div className="row" style={{ "--i": 2 } as React.CSSProperties}>
                        <span className="box">
                          <svg viewBox="0 0 16 16">
                            <path d="M3 8.5l3.2 3L13 4.5" />
                          </svg>
                        </span>
                        Deployed to Firebase
                      </div>
                      <div className="row" style={{ "--i": 3 } as React.CSSProperties}>
                        <span className="box">
                          <svg viewBox="0 0 16 16">
                            <path d="M3 8.5l3.2 3L13 4.5" />
                          </svg>
                        </span>
                        Demoed to the room
                      </div>
                    </div>
                  </div>
                  <div className="cap">
                    <span className="tag">01 · Workshops</span>
                    <h3>Hands-on, start to deploy</h3>
                    <p>Build something real in a single evening. You leave with a working project, not just notes.</p>
                  </div>
                </div>

                <div className="scene" id="s1" role="tabpanel" aria-labelledby="t1" style={{ "--rgb": "234,67,53", "--c": "#EA4335" } as React.CSSProperties}>
                  <div className="vis">
                    <span className="dots"></span>
                    <div className="ico" data-icon="bolt"></div>
                  </div>
                  <div className="side">
                    <div className="lbh">
                      <span className="live">Build sprint</span>
                      <b id="clk">23:59:41</b>
                    </div>
                    <div className="board">
                      <div className="team" style={{ "--i": 0, "--a": 0.92, "--b": 0.64 } as React.CSSProperties}>
                        <span className="n">01</span>
                        <div className="t">
                          Team Hooghly<span className="status-tag pitching">pitching</span>
                        </div>
                        <div className="bar" style={{ gridColumn: 2 }}>
                          <i style={{ "--i": 0, "--a": 0.92, "--b": 0.64 } as React.CSSProperties}></i>
                        </div>
                      </div>
                      <div className="team" style={{ "--i": 1, "--a": 0.75, "--b": 0.95 } as React.CSSProperties}>
                        <span className="n">02</span>
                        <div className="t">
                          Team Garia<span className="status-tag building">building</span>
                        </div>
                        <div className="bar" style={{ gridColumn: 2 }}>
                          <i style={{ "--i": 1, "--a": 0.75, "--b": 0.95 } as React.CSSProperties}></i>
                        </div>
                      </div>
                      <div className="team" style={{ "--i": 2, "--a": 0.58, "--b": 0.82 } as React.CSSProperties}>
                        <span className="n">03</span>
                        <div className="t">
                          Team Howrah<span className="status-tag testing">testing</span>
                        </div>
                        <div className="bar" style={{ gridColumn: 2 }}>
                          <i style={{ "--i": 2, "--a": 0.58, "--b": 0.82 } as React.CSSProperties}></i>
                        </div>
                      </div>
                      <div className="team" style={{ "--i": 3, "--a": 0.42, "--b": 0.68 } as React.CSSProperties}>
                        <span className="n">04</span>
                        <div className="t">
                          Team Salt Lake<span className="status-tag designing">designing</span>
                        </div>
                        <div className="bar" style={{ gridColumn: 2 }}>
                          <i style={{ "--i": 3, "--a": 0.42, "--b": 0.68 } as React.CSSProperties}></i>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="cap">
                    <span className="tag">02 · Hackathons</span>
                    <h3>Idea to demo, overnight</h3>
                    <p>Pitch it, find a team, ship a prototype. Mentors circle the room so nobody stays stuck.</p>
                  </div>
                </div>

                <div className="scene" id="s2" role="tabpanel" aria-labelledby="t2" style={{ "--rgb": "52,168,83", "--c": "#34A853" } as React.CSSProperties}>
                  <div className="vis">
                    <span className="dots"></span>
                    <div className="ico" data-icon="term"></div>
                  </div>
                  <div className="side">
                    <div className="term">
                      <div className="tbar">
                        <i></i>
                        <i></i>
                        <i></i>
                        <span>gdg_app</span>
                      </div>
                      <pre id="term"></pre>
                    </div>
                    <div className="steps">
                      <span style={{ "--i": 0 } as React.CSSProperties}>Setup</span>
                      <span style={{ "--i": 1 } as React.CSSProperties}>Build</span>
                      <span style={{ "--i": 2 } as React.CSSProperties}>Deploy</span>
                      <span style={{ "--i": 3 } as React.CSSProperties}>Demo</span>
                    </div>
                  </div>
                  <div className="cap">
                    <span className="tag">03 · Study jams</span>
                    <h3>Start from zero</h3>
                    <p>Follow along, break things, fix them together. Every step is paced for beginners.</p>
                  </div>
                </div>

                <div className="scene" id="s3" role="tabpanel" aria-labelledby="t3" style={{ "--rgb": "251,188,4", "--c": "#FBBC04" } as React.CSSProperties}>
                  <div className="vis">
                    <span className="dots"></span>
                    <div className="ico" data-icon="mic"></div>
                  </div>
                  <div className="side">
                    <div className="wave" id="wave" aria-hidden="true"></div>
                    <div className="chk">
                      <div className="row" style={{ "--i": 0 } as React.CSSProperties}>
                        <span className="box">
                          <svg viewBox="0 0 16 16">
                            <path d="M3 8.5l3.2 3L13 4.5" />
                          </svg>
                        </span>
                        How do I start with Flutter?
                      </div>
                      <div className="row" style={{ "--i": 1 } as React.CSSProperties}>
                        <span className="box">
                          <svg viewBox="0 0 16 16">
                            <path d="M3 8.5l3.2 3L13 4.5" />
                          </svg>
                        </span>
                        Can first years join the jam?
                      </div>
                      <div className="row" style={{ "--i": 2 } as React.CSSProperties}>
                        <span className="box">
                          <svg viewBox="0 0 16 16">
                            <path d="M3 8.5l3.2 3L13 4.5" />
                          </svg>
                        </span>
                        What should I build for the hack?
                      </div>
                    </div>
                  </div>
                  <div className="cap">
                    <span className="tag">04 · Speaker sessions</span>
                    <h3>Hear it from people who build</h3>
                    <p>Short talks, long Q&amp;A. Ask the question you were too shy to ask in class.</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="thumbs" id="dock" role="tablist" aria-label="Programmes">
              <div className="pill" id="pill" aria-hidden="true"></div>
              <button className="thumb on" id="t0" role="tab" aria-selected="true" aria-controls="s0" data-go="0" style={{ "--rgb": "66,133,244" } as React.CSSProperties}>
                <span className="nn">01</span>
                <span className="tp" data-icon="code"></span>
                <span className="tt">Workshops</span>
              </button>
              <button className="thumb" id="t1" role="tab" aria-selected="false" aria-controls="s1" data-go="1" style={{ "--rgb": "234,67,53" } as React.CSSProperties}>
                <span className="nn">02</span>
                <span className="tp" data-icon="bolt"></span>
                <span className="tt">Hackathons</span>
              </button>
              <button className="thumb" id="t2" role="tab" aria-selected="false" aria-controls="s2" data-go="2" style={{ "--rgb": "52,168,83" } as React.CSSProperties}>
                <span className="nn">03</span>
                <span className="tp" data-icon="term"></span>
                <span className="tt">
                  <span className="lg">Study jams</span>
                  <span className="sm">Jams</span>
                </span>
              </button>
              <button className="thumb" id="t3" role="tab" aria-selected="false" aria-controls="s3" data-go="3" style={{ "--rgb": "251,188,4" } as React.CSSProperties}>
                <span className="nn">04</span>
                <span className="tp" data-icon="mic"></span>
                <span className="tt">
                  <span className="lg">Speaker sessions</span>
                  <span className="sm">Talks</span>
                </span>
              </button>
            </div>
          </div>

          {/* ============ open source ============ */}
          <div className="oss" data-rv style={{ "--d": ".1s" } as React.CSSProperties}>
            <div className="frame">
              <div className="panel">
                <div>
                  <span className="tag">05 · Open source</span>
                </div>
                <div className="heat" id="heat" aria-hidden="true">
                  {HEAT_CELLS.map((cell, idx) => (
                    <i key={idx} data-l={cell.level} style={{ "--d": cell.d } as React.CSSProperties} />
                  ))}
                </div>
                <div className="prs" id="prs">
                  <div className="pr-row">
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                      <circle cx="4" cy="3.5" r="1.8" />
                      <circle cx="4" cy="12.5" r="1.8" />
                      <circle cx="12" cy="12.5" r="1.8" />
                      <path d="M4 5.3v5.4M12 10.7V7a2.5 2.5 0 0 0-2.5-2.5H8" />
                    </svg>
                    <span>Add dark mode to the events page</span>
                    <em className="chip m" style={{ fontStyle: "normal" }}>
                      Merged
                    </em>
                  </div>
                  <div className="pr-row">
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                      <circle cx="4" cy="3.5" r="1.8" />
                      <circle cx="4" cy="12.5" r="1.8" />
                      <circle cx="12" cy="12.5" r="1.8" />
                      <path d="M4 5.3v5.4M12 10.7V7a2.5 2.5 0 0 0-2.5-2.5H8" />
                    </svg>
                    <span>Fix RSVP form validation</span>
                    <em className="chip r" style={{ fontStyle: "normal" }}>
                      In review
                    </em>
                  </div>
                  <div className="pr-row">
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round">
                      <circle cx="4" cy="3.5" r="1.8" />
                      <circle cx="4" cy="12.5" r="1.8" />
                      <circle cx="12" cy="12.5" r="1.8" />
                      <path d="M4 5.3v5.4M12 10.7V7a2.5 2.5 0 0 0-2.5-2.5H8" />
                    </svg>
                    <span>Write Flutter study-jam notes</span>
                    <em className="chip o" style={{ fontStyle: "normal" }}>
                      Open
                    </em>
                  </div>
                </div>
                <div className="cap">
                  <h3>Contribute, review, merge</h3>
                  <p>Your first pull request, reviewed by seniors who remember theirs.</p>
                </div>
              </div>
            </div>
          </div>

          {/* ============ workflow tiles ============ */}
          <div className="t3" data-rv style={{ "--d": ".05s" } as React.CSSProperties}>
            <div className="frame">
              <div className="panel" style={{ "--rgb": "66,133,244" } as React.CSSProperties}>
                <div className="wftop">
                  <span className="tag">06 · Community</span>
                  <span className="wfname">branch-intake</span>
                  <span className="tog">Active</span>
                </div>
                <div className="canvas">
                  <div className="scroll">
                    <div className="flow" id="flowA"></div>
                  </div>
                  <div className="srow">
                    <span className="sbox">
                      <svg viewBox="0 0 16 16">
                        <path d="M3 8.5l3.2 3L13 4.5" />
                      </svg>
                    </span>
                    <span className="stx" id="stA">
                      Collecting members from every branch
                    </span>
                    <em>live</em>
                  </div>
                </div>
                <div className="cap">
                  <h3>Every branch belongs here</h3>
                  <p>CSE to Mechanical, every year. No prior experience needed, only curiosity.</p>
                </div>
              </div>
            </div>
          </div>

          <div className="t3" data-rv style={{ "--d": ".12s" } as React.CSSProperties}>
            <div className="frame">
              <div className="panel" style={{ "--rgb": "234,67,53" } as React.CSSProperties}>
                <div className="wftop">
                  <span className="tag">07 · Mentors</span>
                  <span className="wfname">mentor-match</span>
                  <span className="tog">Active</span>
                </div>
                <div className="canvas">
                  <div className="scroll">
                    <div className="flow" id="flowB"></div>
                  </div>
                  <div className="srow">
                    <span className="sbox">
                      <svg viewBox="0 0 16 16">
                        <path d="M3 8.5l3.2 3L13 4.5" />
                      </svg>
                    </span>
                    <span className="stx" id="stB">
                      New member joined
                    </span>
                    <em>live</em>
                  </div>
                </div>
                <div className="cap">
                  <h3>Nobody learns alone</h3>
                  <p>Every beginner is paired with a mentor who has been exactly where they are.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
