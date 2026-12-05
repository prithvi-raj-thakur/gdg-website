"use client";

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { LiquidDatePicker } from "@/components/LiquidDatePicker";
import { LiquidTimePicker } from "@/components/LiquidTimePicker";
import { LiquidSelect } from "@/components/LiquidSelect";
import {
  PRESETS,
  SUGS,
  WIZ_HINTS,
  EVENT_CATEGORIES,
  WIZ_STEPS,
  XP_PRESETS,
  createBlankDraft,
} from "../data";
import type { CoreEvent, EventCategory, EventDraft, EventMode, SpeakerEntry } from "../types";
import {
  downscaleImageFile,
  fmtDate,
  fmtTime,
  formatSpeakersSummary,
  gradVars,
  modeIcon,
  nf,
  todayIso,
  uid,
  xpRarity,
} from "../utils";
import { Icon, LogoMini } from "./SvgSymbols";
import BorderGlow from "@/components/BorderGlow";

function wizFieldGlow(hasErr?: boolean) {
  return {
    backgroundColor: "var(--surface-2)",
    borderColor: hasErr ? "var(--red)" : "var(--line-2)",
    glowColor: hasErr ? "4 84 62" : undefined,
    colors: hasErr ? ["#ea4335", "#f28b82", "#fbbc04"] : undefined,
    borderRadius: 13,
    glowRadius: 22,
    glowIntensity: 0.78,
    fillOpacity: 0.28,
    edgeSensitivity: 8,
    coneSpread: 34,
    boxShadow: "none",
  };
}

interface CreateEventWizardProps {
  open: boolean;
  openId: number;
  clickOrigin: { x: number; y: number } | null;
  hasModalOpen: boolean;
  onToast: (msg: string) => void;
  onRequestDiscardConfirm: (onConfirmDiscard: () => void) => void;
  onPublish: (newEvent: CoreEvent) => Promise<boolean> | boolean | void;
  onCloseComplete: (goToEvents: boolean) => void;
}

export function CreateEventWizard({
  open,
  openId,
  clickOrigin,
  hasModalOpen,
  onToast,
  onRequestDiscardConfirm,
  onPublish,
  onCloseComplete,
}: CreateEventWizardProps) {
  if (!open) {
    return (
      <div
        className="wiz"
        id="wiz"
        role="dialog"
        aria-modal="true"
        aria-label="Create event"
      />
    );
  }

  return (
    <CreateEventWizardInner
      key={openId}
      clickOrigin={clickOrigin}
      hasModalOpen={hasModalOpen}
      onToast={onToast}
      onRequestDiscardConfirm={onRequestDiscardConfirm}
      onPublish={onPublish}
      onCloseComplete={onCloseComplete}
    />
  );
}

function CreateEventWizardInner({
  clickOrigin,
  hasModalOpen,
  onToast,
  onRequestDiscardConfirm,
  onPublish,
  onCloseComplete,
}: Omit<CreateEventWizardProps, "open" | "openId">) {
  const [draft, setDraft] = useState<EventDraft>(() => createBlankDraft());
  const [step, setStep] = useState(0);
  const [maxStep, setMaxStep] = useState(0);
  const [errors, setErrors] = useState<Record<string, boolean>>({});
  const [dateErrMsg, setDateErrMsg] = useState("Choose a date.");
  const [pointInput, setPointInput] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [published, setPublished] = useState(false);
  const [publishedInfo, setPublishedInfo] = useState<{ xp: number; name: string }>({
    xp: 50,
    name: "",
  });
  const [closing, setClosing] = useState(false);
  const [resetSeq, setResetSeq] = useState(0);
  const [dropBroken, setDropBroken] = useState(false);
  const [pvBroken, setPvBroken] = useState(false);

  const wizRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInRef = useRef<HTMLInputElement>(null);
  const ptInputRef = useRef<HTMLInputElement>(null);
  const ptsBoxRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const winRef = useRef<HTMLDivElement>(null);
  const pctNumRef = useRef<HTMLElement>(null);
  const xpNumRef = useRef<HTMLElement>(null);
  const busyRef = useRef(false);
  const pctShownRef = useRef({ v: 0 });
  const xpShownRef = useRef({ v: 50 });
  const prevStepRef = useRef(0);
  const prevCheckOkRef = useRef<boolean[]>(Array(10).fill(false));
  const prevSegOnRef = useRef(0);

  const isAnim = () =>
    typeof window !== "undefined" &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const hasAnySpeaker = draft.speakers.some((s) => s.name.trim() || s.role.trim());

  const dirty = Boolean(
    draft.img ||
      draft.name ||
      draft.desc ||
      draft.googleFormUrl ||
      draft.registrationDeadline ||
      draft.participantLimit ||
      draft.date ||
      draft.time ||
      draft.venue ||
      draft.points.length ||
      hasAnySpeaker ||
      draft.spk ||
      draft.role
  );

  // Initial entrance animation without locking document scroll
  useLayoutEffect(() => {
    const wiz = wizRef.current;
    if (!wiz) return;
    document.body.classList.remove("lock");
    document.body.classList.add("wiz-open");
    window.scrollTo(0, 0);
    wiz.focus({ preventScroll: true });

    const anim = isAnim();
    if (anim) {
      const ctx = gsap.context(() => {
        const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
        tl.fromTo(
          wiz,
          { opacity: 0 },
          {
            opacity: 1,
            duration: 0.35,
            ease: "power2.out",
            clearProps: "opacity",
          },
          0
        )
          .from(
            ".wz-top > *",
            { y: -20, opacity: 0, duration: 0.7, stagger: 0.06, clearProps: "transform,opacity" },
            0.08
          )
          .from(
            ".stp",
            { x: -24, opacity: 0, duration: 0.7, stagger: 0.06, clearProps: "transform,opacity" },
            0.12
          )
          .from(".wz-steps h6", { opacity: 0, duration: 0.6 }, 0.12)
          .from(
            ".wz-card",
            { y: 28, opacity: 0, scale: 0.99, duration: 0.85, clearProps: "transform,opacity" },
            0.12
          )
          .from(
            ".pane.on .eyebrow, .pane.on h3, .pane.on .lead",
            { y: 16, opacity: 0, duration: 0.7, stagger: 0.06, clearProps: "transform,opacity" },
            0.22
          )
          .from(
            ".pane.on .fld",
            { y: 18, opacity: 0, duration: 0.7, stagger: 0.06, clearProps: "transform,opacity" },
            0.28
          )
          .from(
            ".wz-foot > *",
            { y: 12, opacity: 0, duration: 0.6, stagger: 0.05, clearProps: "transform,opacity" },
            0.35
          )
          .from(
            ".wz-side > *",
            { x: 28, opacity: 0, duration: 0.75, stagger: 0.08, clearProps: "transform,opacity" },
            0.18
          )
          .from(
            "#segs i",
            { scaleY: 0, duration: 0.5, stagger: 0.02, clearProps: "transform" },
            0.35
          );

        if (barRef.current) {
          gsap.fromTo(
            barRef.current,
            { scaleX: 0 },
            { scaleX: 0.2, duration: 0.8, ease: "power3.out", delay: 0.2 }
          );
        }
      }, wizRef);

      return () => {
        ctx.revert();
        document.body.classList.remove("wiz-open", "lock");
      };
    }

    return () => {
      document.body.classList.remove("wiz-open", "lock");
    };
  }, [resetSeq, clickOrigin]);

  // Step bar progress animation
  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;
    const scale = Math.max(0.2, (step + 1) / WIZ_STEPS.length);
    if (isAnim()) {
      gsap.to(bar, { scaleX: scale, duration: 0.8, ease: "power3.out" });
    } else {
      bar.style.transform = `scaleX(${scale})`;
    }
  }, [step]);

  // Compute Event Power checks & percentage
  const checks: Array<[string, boolean]> = [
    ["Cover image", Boolean(draft.img)],
    ["Name", draft.name.trim().length >= 3],
    ["Description", draft.desc.trim().length >= 10],
    ["Google Form", Boolean(draft.googleFormUrl.trim())],
    ["Date & time", Boolean(draft.date && draft.time)],
    ["Venue / link", draft.venue.trim().length > 0],
    ["Key points", draft.points.length >= 1],
    ["3+ points", draft.points.length >= 3],
    ["Speaker", hasAnySpeaker],
    ["XP reward", Number(draft.xp) >= 10],
  ];
  const passedCount = checks.filter((c) => c[1]).length;
  const pct = Math.round((passedCount / checks.length) * 100);
  const segsOn = Math.round(pct / 5);
  const rankMeta: [string, string] =
    pct < 30
      ? ["Rookie", "bolt"]
      : pct < 60
        ? ["Rising Star", "star"]
        : pct < 90
          ? ["Pro Host", "rocket"]
          : ["Legendary", "trophy"];

  // Animate power meter counter, segments & check pops
  useEffect(() => {
    const wiz = wizRef.current;
    if (!wiz) return;
    const anim = isAnim();

    checks.forEach(([, ok], i) => {
      const was = prevCheckOkRef.current[i];
      if (ok && !was && anim) {
        const iconEl = wiz.querySelectorAll("#checks div")[i]?.querySelector("i");
        if (iconEl) {
          gsap.fromTo(iconEl, { scale: 0.4 }, { scale: 1, duration: 0.6, ease: "back.out(3)" });
        }
      }
      prevCheckOkRef.current[i] = ok;
    });

    if (segsOn > prevSegOnRef.current && anim) {
      const segEls = wiz.querySelectorAll("#segs i");
      for (let i = prevSegOnRef.current; i < segsOn; i++) {
        const s = segEls[i];
        if (s) {
          gsap.fromTo(
            s,
            { scaleY: 0.4 },
            { scaleY: 1, duration: 0.5, ease: "back.out(3)", delay: (i % 5) * 0.02 }
          );
        }
      }
    }
    prevSegOnRef.current = segsOn;

    if (pctNumRef.current) {
      if (anim) {
        gsap.to(pctShownRef.current, {
          v: pct,
          duration: 0.6,
          ease: "power2.out",
          onUpdate: () => {
            if (pctNumRef.current) {
              pctNumRef.current.textContent = String(Math.round(pctShownRef.current.v));
            }
          },
        });
      } else {
        pctShownRef.current.v = pct;
        pctNumRef.current.textContent = String(pct);
      }
    }
  });

  // Animate XP number on slider change
  useEffect(() => {
    const el = xpNumRef.current;
    if (!el) return;
    if (isAnim()) {
      gsap.to(xpShownRef.current, {
        v: Number(draft.xp),
        duration: 0.4,
        ease: "power2.out",
        onUpdate: () => {
          if (xpNumRef.current) {
            xpNumRef.current.textContent = String(Math.round(xpShownRef.current.v));
          }
        },
      });
    } else {
      xpShownRef.current.v = Number(draft.xp);
      el.textContent = String(draft.xp);
    }
  }, [draft.xp]);

  const closeWiz = useCallback(
    (goToEvents: boolean) => {
      if (closing) return;
      setClosing(true);
      const wiz = wizRef.current;
      const fin = () => {
        document.body.classList.remove("wiz-open", "lock");
        onCloseComplete(goToEvents);
        window.scrollTo(0, 0);
      };

      if (!wiz || !isAnim()) {
        fin();
        return;
      }

      const tl = gsap.timeline({ onComplete: fin });
      tl.to(
        wiz.querySelectorAll(".wz-side > *, .wz-steps"),
        { opacity: 0, x: 20, duration: 0.3, stagger: 0.04, ease: "power2.in" },
        0
      )
        .to(
          wiz.querySelector(".wz-card"),
          { opacity: 0, y: 24, duration: 0.35, ease: "power2.in" },
          0
        )
        .to(wiz, { opacity: 0, duration: 0.35, ease: "power2.inOut" }, 0.2);
    },
    [closing, onCloseComplete]
  );

  const requestClose = useCallback(() => {
    if (published) {
      closeWiz(true);
      return;
    }
    if (!dirty) {
      closeWiz(false);
      return;
    }
    onRequestDiscardConfirm(() => closeWiz(false));
  }, [published, dirty, closeWiz, onRequestDiscardConfirm]);

  const validateStep = useCallback(
    (s: number, currentDraft: EventDraft = draft): boolean => {
      const bad: string[] = [];
      const nextErrs: Record<string, boolean> = {};

      if (s === 0) {
        if (currentDraft.name.trim().length < 3) {
          bad.push("name");
          nextErrs.name = true;
        } else {
          nextErrs.name = false;
        }
        if (currentDraft.desc.trim().length < 10) {
          bad.push("desc");
          nextErrs.desc = true;
        } else {
          nextErrs.desc = false;
        }
        const rawFormUrl = currentDraft.googleFormUrl.trim();
        if (rawFormUrl) {
          const normalized = /^https?:\/\//i.test(rawFormUrl) ? rawFormUrl : `https://${rawFormUrl}`;
          let validFormUrl = true;
          try {
            const parsed = new URL(normalized);
            validFormUrl = parsed.protocol === "http:" || parsed.protocol === "https:";
          } catch {
            validFormUrl = false;
          }
          if (!validFormUrl) {
            bad.push("formUrl");
            nextErrs.formUrl = true;
          } else {
            nextErrs.formUrl = false;
          }
        } else {
          nextErrs.formUrl = false;
        }
        const rawLimit = currentDraft.participantLimit.trim();
        if (rawLimit) {
          const n = Number(rawLimit);
          if (!Number.isInteger(n) || n < 1) {
            bad.push("participantLimit");
            nextErrs.participantLimit = true;
          } else {
            nextErrs.participantLimit = false;
          }
        } else {
          nextErrs.participantLimit = false;
        }
      }
      if (s === 1) {
        const pastDate = Boolean(currentDraft.date && currentDraft.date < todayIso());
        setDateErrMsg(pastDate ? "Pick today or a future date." : "Choose a date.");
        if (!currentDraft.date || pastDate) {
          bad.push("date");
          nextErrs.date = true;
        } else {
          nextErrs.date = false;
        }
        if (!currentDraft.time) {
          bad.push("time");
          nextErrs.time = true;
        } else {
          nextErrs.time = false;
        }
        if (!currentDraft.venue.trim()) {
          bad.push("venue");
          nextErrs.venue = true;
        } else {
          nextErrs.venue = false;
        }
      }
      if (s === 2) {
        if (currentDraft.points.length < 1) {
          bad.push("points");
          nextErrs.points = true;
        } else {
          nextErrs.points = false;
        }
      }
      // Step 3 (Speaker & XP): speaker is optional; XP slider is bounded 10-100 step 5

      setErrors((prev) => ({ ...prev, ...nextErrs }));

      if (bad.length && wizRef.current) {
        const pane = wizRef.current.querySelector(".pane.on");
        if (pane && isAnim()) {
          gsap.fromTo(
            pane,
            { x: 0 },
            {
              keyframes: [{ x: -8 }, { x: 8 }, { x: -6 }, { x: 6 }, { x: 0 }],
              duration: 0.4,
              ease: "power1.inOut",
              clearProps: "transform",
            }
          );
        }
        const fld = wizRef.current.querySelector(`[data-f="${bad[0]}"]`);
        const inp = fld?.querySelector<HTMLElement>("input, textarea, select");
        inp?.focus({ preventScroll: false });
      }
      return bad.length === 0;
    },
    [draft]
  );

  const gotoStep = useCallback(
    (targetStep: number, force = false) => {
      if (busyRef.current || targetStep === step || targetStep < 0 || targetStep >= WIZ_STEPS.length) {
        return;
      }
      if (!force && targetStep > step && !validateStep(step)) return;

      let dest = targetStep;
      if (force && dest > step) {
        for (let k = step; k < dest; k++) {
          if (!validateStep(k)) {
            dest = k;
            break;
          }
        }
      }

      const dir = dest > step ? 1 : -1;
      const wiz = wizRef.current;
      const outPane = wiz?.querySelector(`.pane[data-pane="${step}"]`) as HTMLElement | null;

      const commitStep = () => {
        prevStepRef.current = dest;
        setStep(dest);
        setMaxStep((m) => Math.max(m, dest));
        if (scrollRef.current) scrollRef.current.scrollTop = 0;
        if (wizRef.current) wizRef.current.scrollTop = 0;
        window.scrollTo(0, 0);

        requestAnimationFrame(() => {
          const inPane = wizRef.current?.querySelector(`.pane[data-pane="${dest}"]`) as HTMLElement | null;
          if (!inPane || !isAnim()) {
            busyRef.current = false;
            return;
          }
          const tl = gsap.timeline({
            defaults: { ease: "expo.out" },
            onComplete: () => {
              busyRef.current = false;
            },
          });
          tl.fromTo(
            inPane,
            { opacity: 0, x: 44 * dir },
            { opacity: 1, x: 0, duration: 0.8, clearProps: "opacity,transform" },
            0
          )
            .from(
              inPane.querySelectorAll(".eyebrow, h3, .lead"),
              { y: 16, opacity: 0, duration: 0.8, stagger: 0.07, clearProps: "transform,opacity" },
              0.05
            )
            .from(
              inPane.querySelectorAll(".fld, .spk, .xpbox, .note, .rev .rw, .pt-add, .sugs"),
              { y: 22, opacity: 0, duration: 0.85, stagger: 0.06, clearProps: "transform,opacity" },
              0.15
            );
          if (dest === 3) {
            tl.from(
              inPane.querySelectorAll(".xpbox .big b"),
              { scale: 0.7, duration: 1, ease: "back.out(2)" },
              0.3
            );
          }
        });
      };

      busyRef.current = true;
      if (isAnim() && outPane) {
        gsap.to(outPane, {
          opacity: 0,
          x: -34 * dir,
          duration: 0.25,
          ease: "power2.in",
          onComplete: () => {
            gsap.set(outPane, { clearProps: "opacity,transform" });
            commitStep();
          },
        });
      } else {
        commitStep();
      }
    },
    [step, validateStep]
  );

  const handlePublish = useCallback(async () => {
    if (publishing) return;
    for (let k = 0; k <= 3; k++) {
      if (!validateStep(k)) {
        gotoStep(k, true);
        return;
      }
    }
    const cleanedSpeakers: SpeakerEntry[] = draft.speakers
      .map((s) => ({ name: s.name.trim(), role: s.role.trim() }))
      .filter((s) => s.name || s.role);
    const rawFormUrl = draft.googleFormUrl.trim();
    const normalizedFormUrl = rawFormUrl
      ? /^https?:\/\//i.test(rawFormUrl)
        ? rawFormUrl
        : `https://${rawFormUrl}`
      : "";

    const rawLimit = draft.participantLimit.trim();
    const parsedLimit = rawLimit ? Math.floor(Number(rawLimit)) : undefined;

    const newEv: CoreEvent = {
      id: uid(),
      img: draft.img,
      name: draft.name.trim(),
      category: draft.category,
      desc: draft.desc.trim(),
      googleFormUrl: normalizedFormUrl || undefined,
      registrationDeadline: draft.registrationDeadline.trim() || undefined,
      participantLimit: parsedLimit && parsedLimit > 0 ? parsedLimit : undefined,
      date: draft.date,
      time: draft.time,
      dur: draft.dur,
      mode: draft.mode,
      venue: draft.venue.trim(),
      points: draft.points.slice(),
      speakers: cleanedSpeakers,
      spk: cleanedSpeakers.map((s) => s.name).filter(Boolean).join(", "),
      role: cleanedSpeakers.map((s) => s.role).filter(Boolean).join(", "),
      xp: Number(draft.xp),
    };

    setPublishing(true);
    let ok = true;
    try {
      const res = await onPublish(newEv);
      if (res === false) ok = false;
    } catch {
      ok = false;
    } finally {
      setPublishing(false);
    }
    if (!ok) return;

    setPublishedInfo({ xp: Number(draft.xp), name: draft.name.trim() });
    setPublished(true);

    requestAnimationFrame(() => {
      const w = winRef.current;
      if (!w || !isAnim()) return;
      const box = w.querySelector(".box");
      if (box) {
        gsap.fromTo(
          box,
          { y: 40, scale: 0.9, opacity: 0 },
          { y: 0, scale: 1, opacity: 1, duration: 1, ease: "back.out(1.5)", clearProps: "transform,opacity" }
        );
      }
      gsap.from(w.querySelector(".trophy"), {
        scale: 0,
        rotation: -40,
        duration: 1.1,
        ease: "back.out(2)",
        delay: 0.2,
      });
      gsap.from(w.querySelectorAll("h2, p, .rew > *, .btns > *"), {
        y: 14,
        opacity: 0,
        duration: 0.8,
        stagger: 0.07,
        delay: 0.4,
        clearProps: "transform,opacity",
      });

      const cols = ["#4285f4", "#ea4335", "#fbbc04", "#34a853"];
      for (let i = 0; i < 70; i++) {
        const c = document.createElement("i");
        c.className = "cf";
        c.style.background = cols[i % 4];
        w.appendChild(c);
        const a = Math.random() * Math.PI * 2;
        const d = 160 + Math.random() * 360;
        gsap.fromTo(
          c,
          { x: 0, y: 0, rotation: 0, opacity: 1, scale: 0.6 + Math.random() * 0.8 },
          {
            x: Math.cos(a) * d,
            y: Math.sin(a) * d * 0.8 + 160,
            rotation: Math.random() * 720 - 360,
            opacity: 0,
            duration: 1.6 + Math.random() * 0.8,
            ease: "power3.out",
            delay: 0.15,
            onComplete: () => c.remove(),
          }
        );
      }
    });
  }, [draft, gotoStep, onPublish, publishing, validateStep]);

  // Keyboard shortcuts while wizard is open
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !hasModalOpen) {
        requestClose();
      } else if (
        e.key === "Enter" &&
        !e.shiftKey &&
        (e.target as HTMLElement | null)?.tagName === "INPUT" &&
        (e.target as HTMLElement | null)?.id !== "ptIn" &&
        !published
      ) {
        e.preventDefault();
        if (step === WIZ_STEPS.length - 1) handlePublish();
        else gotoStep(step + 1);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [hasModalOpen, requestClose, published, step, handlePublish, gotoStep]);

  const clearErr = (k: string) => {
    setErrors((prev) => (prev[k] ? { ...prev, [k]: false } : prev));
  };

  const addPoint = (txt: string) => {
    const cleaned = txt.trim();
    if (!cleaned) return;
    if (draft.points.length >= 8) {
      onToast("You can add up to 8 points");
      return;
    }
    if (draft.points.includes(cleaned)) return;
    const nextIdx = draft.points.length;
    setDraft((prev) => ({ ...prev, points: [...prev.points, cleaned] }));
    clearErr("points");
    requestAnimationFrame(() => {
      const box = ptsBoxRef.current;
      const el = box?.children[nextIdx];
      if (el && isAnim()) {
        gsap.from(el, {
          x: -24,
          opacity: 0,
          scale: 0.96,
          duration: 0.6,
          ease: "expo.out",
          clearProps: "transform,opacity",
        });
      }
    });
  };

  const removePoint = (idx: number, btnEl: HTMLButtonElement) => {
    const row = btnEl.closest(".pt");
    const doRemove = () => {
      setDraft((prev) => ({
        ...prev,
        points: prev.points.filter((_, i) => i !== idx),
      }));
    };
    if (row && isAnim()) {
      gsap.to(row, {
        x: 30,
        opacity: 0,
        height: 0,
        paddingTop: 0,
        paddingBottom: 0,
        marginTop: -10,
        duration: 0.35,
        ease: "power2.in",
        onComplete: doRemove,
      });
    } else {
      doRemove();
    }
  };

  const handleImageFile = (file?: File | null) => {
    if (!file) return;
    downscaleImageFile(
      file,
      (dataUrl) => {
        setDropBroken(false);
        setPvBroken(false);
        setDraft((prev) => ({ ...prev, img: dataUrl }));
        requestAnimationFrame(() => {
          const dropImg = wizRef.current?.querySelector("#dropImg");
          if (dropImg && isAnim()) {
            gsap.from(dropImg, {
              opacity: 0,
              scale: 1.08,
              duration: 0.8,
              ease: "expo.out",
              clearProps: "all",
            });
          }
        });
      },
      () => onToast("Please choose an image file")
    );
  };

  const handleCreateAnother = () => {
    setDraft(createBlankDraft());
    setStep(0);
    setMaxStep(0);
    setErrors({});
    setPointInput("");
    setPublishing(false);
    setPublished(false);
    setDropBroken(false);
    setPvBroken(false);
    prevCheckOkRef.current = Array(10).fill(false);
    prevSegOnRef.current = 0;
    pctShownRef.current.v = 0;
    xpShownRef.current.v = 50;
    setResetSeq((s) => s + 1);
  };

  const isOnline = draft.mode === "Online";
  const hasName = draft.name.trim();
  const hasDesc = draft.desc.trim();
  const speakerSummary = formatSpeakersSummary(draft);
  const firstSpeakerName =
    draft.speakers.find((s) => s.name.trim())?.name.trim() ||
    draft.spk.trim() ||
    "";
  const dtText = draft.date
    ? `${fmtDate(draft.date)}${draft.time ? ` • ${fmtTime(draft.time)}` : ""}`
    : "";
  const xpPct = Math.min(100, Math.max(0, ((draft.xp - 10) / 90) * 100));
  const [rarityLabel, rarityIcon] = xpRarity(draft.xp);
  const availableSugs = SUGS.filter((s) => !draft.points.includes(s)).slice(0, 5);

  const reviewRows: Array<[string, string, string, string, number]> = [
    ["Event", draft.name, "type", "ind", 0],
    ["Type", draft.category, "layers", "ind", 0],
    ["Description", draft.desc, "text", "blue", 0],
    [
      "Google Form",
      draft.googleFormUrl.trim() || "None (optional)",
      "link",
      "ind",
      0,
    ],
    [
      "Last registration date",
      draft.registrationDeadline.trim()
        ? fmtDate(draft.registrationDeadline.trim())
        : "No deadline (optional)",
      "cal",
      "ind",
      0,
    ],
    [
      "Participants limit",
      draft.participantLimit.trim()
        ? `${nf(Number(draft.participantLimit))} seats`
        : "Unlimited (optional)",
      "users",
      "ind",
      0,
    ],
    [
      "When",
      `${fmtDate(draft.date)} • ${fmtTime(draft.time)} • ${draft.dur}`,
      "cal",
      "green",
      1,
    ],
    [
      `${draft.mode}${isOnline ? " · link" : " · venue"}`,
      draft.venue,
      modeIcon(draft.mode),
      "red",
      1,
    ],
    [
      `Key points (${draft.points.length})`,
      draft.points.map((p, i) => `${i + 1}. ${p}`).join("  "),
      "list",
      "purple",
      2,
    ],
    [
      "Speaker(s)",
      speakerSummary || "None (optional)",
      "mic",
      "yellow",
      3,
    ],
    [
      "XP after attending",
      `+${nf(draft.xp)} XP · ${rarityLabel}`,
      "bolt",
      "yellow",
      3,
    ],
  ];

  return (
    <div
      ref={wizRef}
      className="wiz on"
      id="wiz"
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label="Create event"
    >
      <input
        ref={fileInRef}
        type="file"
        id="fileIn"
        accept="image/*"
        hidden
        onChange={(e) => {
          handleImageFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      <div className="wz-top">
        <button type="button" className="wz-back" id="wzBack" onClick={requestClose}>
          <Icon name="back" />
          <span>Back to Dashboard</span>
        </button>

        <div className="wz-title">
          <svg width="34" height="20" viewBox="0 0 100 60">
            <use href="#gdg" />
          </svg>
          <div>
            <h2>Create Event</h2>
            <p>Launch a new chapter event</p>
          </div>
        </div>

        <div className="grow" />

        <div className="wz-quest">
          <div className="q">
            <b id="wzStepName">{WIZ_STEPS[step].n}</b>
            <span id="wzStepNo">
              Step {step + 1} / {WIZ_STEPS.length}
            </span>
          </div>
          <div className="bar">
            <i id="wzBar" ref={barRef} />
          </div>
        </div>
      </div>

      <div className="wz-body">
        <div className="wz-steps" id="wzSteps">
          <h6 className="mono">Your quest</h6>
          {WIZ_STEPS.map((s, i) => (
            <button
              key={s.n}
              type="button"
              className={`stp${i === step ? " cur" : ""}${
                i < step || (i < maxStep && i !== step) ? " done" : ""
              }${i <= maxStep ? " can" : ""}`}
              data-s={i}
              onClick={() => {
                if (i <= maxStep && i !== step) gotoStep(i, true);
              }}
            >
              <span className="node">
                <Icon name={s.ic} className="nm" />
                <Icon name="check" className="ck" />
              </span>
              <span className="lbl">
                <b>{s.n}</b>
                <span>{s.s}</span>
              </span>
            </button>
          ))}
        </div>

        <div className="wz-main">
          <BorderGlow
            className="wz-card wz-card-glow"
            backgroundColor="var(--surface)"
            borderColor="var(--line)"
            boxShadow="var(--card-shadow)"
            borderRadius={24}
            glowRadius={36}
            glowIntensity={0.82}
            fillOpacity={0.28}
            edgeSensitivity={24}
            overflow="hidden"
            style={{ flex: 1, minHeight: 0 }}
            contentStyle={{
              flex: 1,
              minHeight: 0,
              overflow: "hidden",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <div className="wz-scroll" id="wzScroll" ref={scrollRef}>
              {/* Step 1: Basics */}
              <div className={`pane${step === 0 ? " on" : ""}`} data-pane="0">
                <div className="eyebrow mono">
                  <i />
                  Step 1 · Basics
                </div>
                <h3>
                  Give your event <span>a face &amp; a name</span>
                </h3>
                <p className="lead">
                  A great cover and a clear title are what make students hit register.
                </p>

                <div className="fgrid">
                  <div className="fld" data-f="img">
                    <label>
                      Cover image <small>optional · 16:9 works best</small>
                    </label>
                    <BorderGlow
                      className="wiz-drop-glow"
                      backgroundColor="var(--surface-2)"
                      borderColor={dragOver ? "var(--accent)" : "var(--line-2)"}
                      borderRadius={18}
                      glowRadius={26}
                      glowIntensity={0.82}
                      fillOpacity={0.3}
                      edgeSensitivity={14}
                      boxShadow="none"
                      overflow="hidden"
                    >
                      <label
                        className={`drop2${draft.img ? " has" : ""}${dragOver ? " over" : ""}`}
                        id="drop"
                        onClick={(e) => {
                          const target = e.target as HTMLElement;
                          if (target.closest("#rmImg")) {
                            e.preventDefault();
                            setDraft((prev) => ({ ...prev, img: "" }));
                            return;
                          }
                          e.preventDefault();
                          fileInRef.current?.click();
                        }}
                        onDragOver={(e) => {
                          e.preventDefault();
                          setDragOver(true);
                        }}
                        onDragEnter={(e) => {
                          e.preventDefault();
                          setDragOver(true);
                        }}
                        onDragLeave={(e) => {
                          e.preventDefault();
                          setDragOver(false);
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          setDragOver(false);
                          handleImageFile(e.dataTransfer.files?.[0]);
                        }}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          id="dropImg"
                          src={dropBroken ? "" : draft.img || undefined}
                          alt=""
                          onError={() => setDropBroken(true)}
                        />
                        <span className="ph">
                          <span className="tile t-ind">
                            <Icon name="upload" />
                          </span>
                          <b>Drop an image or click to upload</b>
                          <span>PNG, JPG or WEBP</span>
                        </span>
                        <span className="chg">
                          <span>
                            <Icon name="upload" />
                            Change
                          </span>
                          <span id="rmImg">
                            <Icon name="trash" />
                            Remove
                          </span>
                        </span>
                      </label>
                    </BorderGlow>

                    <div className="presets" id="presets">
                      {PRESETS.map((u, i) => (
                        <button
                          key={u}
                          type="button"
                          className={draft.img === u ? "on" : undefined}
                          data-p={i}
                          style={gradVars(i)}
                          aria-label={`Use sample cover ${i + 1}`}
                          onClick={() => {
                            setDropBroken(false);
                            setPvBroken(false);
                            setDraft((prev) => ({ ...prev, img: u }));
                          }}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={u}
                            alt=""
                            onError={(e) => e.currentTarget.remove()}
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className={`fld${errors.name ? " err" : ""}`} data-f="name">
                    <label>
                      Event name <small id="cName">{draft.name.length} / 70</small>
                    </label>
                    <BorderGlow {...wizFieldGlow(Boolean(errors.name))} className="wiz-inp-glow">
                      <div className="inp">
                        <Icon name="type" />
                        <input
                          data-k="name"
                          maxLength={70}
                          placeholder="e.g. Build with Gemini"
                          autoComplete="off"
                          value={draft.name}
                          onChange={(e) => {
                            const v = e.target.value;
                            setDraft((prev) => ({ ...prev, name: v }));
                            if (v.trim()) clearErr("name");
                          }}
                        />
                      </div>
                    </BorderGlow>
                    <span className="msg">Give your event a name (at least 3 characters).</span>
                  </div>

                  <div className="fld" data-f="category">
                    <label>Type of event</label>
                    <div className="modes four" role="radiogroup" aria-label="Type of event">
                      {EVENT_CATEGORIES.map((cat) => (
                        <button
                          key={cat.value}
                          type="button"
                          className={`mode${draft.category === cat.value ? " on" : ""}`}
                          role="radio"
                          aria-checked={draft.category === cat.value}
                          onClick={() =>
                            setDraft((prev) => ({
                              ...prev,
                              category: cat.value as EventCategory,
                            }))
                          }
                        >
                          <span className={`tile t-${cat.color}`}>
                            <Icon name={cat.icon} />
                          </span>
                          <b>{cat.label}</b>
                          <span>{cat.sub}</span>
                          <span className="tick">
                            <Icon name="check" />
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className={`fld${errors.desc ? " err" : ""}`} data-f="desc">
                    <label>
                      Description <small id="cDesc">{nf(draft.desc.length)} / 10,000</small>
                    </label>
                    <BorderGlow {...wizFieldGlow(Boolean(errors.desc))} className="wiz-inp-glow">
                      <div className="inp">
                        <textarea
                          data-k="desc"
                          maxLength={10000}
                          placeholder="What will students learn, build or experience?"
                          value={draft.desc}
                          onChange={(e) => {
                            const v = e.target.value;
                            setDraft((prev) => ({ ...prev, desc: v }));
                            if (v.trim()) clearErr("desc");
                          }}
                        />
                      </div>
                    </BorderGlow>
                    <span className="msg">Add a short description (at least 10 characters).</span>
                  </div>

                  <div className={`fld${errors.formUrl ? " err" : ""}`} data-f="formUrl">
                    <label>
                      Google Form link <small>optional</small>
                    </label>
                    <BorderGlow {...wizFieldGlow(Boolean(errors.formUrl))} className="wiz-inp-glow">
                      <div className="inp">
                        <Icon name="link" />
                        <input
                          data-k="formUrl"
                          type="url"
                          placeholder="https://forms.gle/..."
                          autoComplete="off"
                          value={draft.googleFormUrl}
                          onChange={(e) => {
                            const v = e.target.value;
                            setDraft((prev) => ({ ...prev, googleFormUrl: v }));
                            clearErr("formUrl");
                          }}
                        />
                      </div>
                    </BorderGlow>
                    <span className="msg">Enter a valid http:// or https:// Google Form URL.</span>
                  </div>

                  <div className="fld half" data-f="regDeadline">
                    <label>
                      Last registration date <small>optional</small>
                    </label>
                    <BorderGlow {...wizFieldGlow(false)} className="wiz-inp-glow">
                      <div className="inp">
                        <LiquidDatePicker
                          id="regDeadlineIn"
                          min={todayIso()}
                          value={draft.registrationDeadline}
                          placeholder="No deadline"
                          onChange={(v) =>
                            setDraft((prev) => ({ ...prev, registrationDeadline: v }))
                          }
                        />
                      </div>
                    </BorderGlow>
                  </div>

                  <div
                    className={`fld half${errors.participantLimit ? " err" : ""}`}
                    data-f="participantLimit"
                  >
                    <label>
                      Total participants limit <small>optional</small>
                    </label>
                    <BorderGlow
                      {...wizFieldGlow(Boolean(errors.participantLimit))}
                      className="wiz-inp-glow"
                    >
                      <div className="inp">
                        <Icon name="users" />
                        <input
                          data-k="participantLimit"
                          type="number"
                          min={1}
                          max={100000}
                          step={1}
                          placeholder="Unlimited"
                          value={draft.participantLimit}
                          onChange={(e) => {
                            const v = e.target.value;
                            setDraft((prev) => ({ ...prev, participantLimit: v }));
                            clearErr("participantLimit");
                          }}
                        />
                        <div className="wiz-stepper">
                          <button
                            type="button"
                            className="wiz-step-btn"
                            aria-label="Decrease participant limit"
                            onClick={() => {
                              const cur = Number(draft.participantLimit);
                              const next =
                                !draft.participantLimit.trim() || Number.isNaN(cur)
                                  ? 1
                                  : Math.max(1, cur - 1);
                              setDraft((prev) => ({
                                ...prev,
                                participantLimit: String(next),
                              }));
                              clearErr("participantLimit");
                            }}
                          >
                            -
                          </button>
                          <button
                            type="button"
                            className="wiz-step-btn"
                            aria-label="Increase participant limit"
                            onClick={() => {
                              const cur = Number(draft.participantLimit);
                              const next =
                                !draft.participantLimit.trim() || Number.isNaN(cur)
                                  ? 10
                                  : Math.min(100000, cur + 1);
                              setDraft((prev) => ({
                                ...prev,
                                participantLimit: String(next),
                              }));
                              clearErr("participantLimit");
                            }}
                          >
                            +
                          </button>
                        </div>
                      </div>
                    </BorderGlow>
                    <span className="msg">Enter a whole number of 1 or more.</span>
                  </div>
                </div>
              </div>

              {/* Step 2: Schedule */}
              <div className={`pane${step === 1 ? " on" : ""}`} data-pane="1">
                <div className="eyebrow mono">
                  <i />
                  Step 2 · Schedule
                </div>
                <h3>
                  When &amp; <span>where it happens</span>
                </h3>
                <p className="lead">Pick a date, time and how people will join.</p>

                <div className="fgrid">
                  <div className={`fld half${errors.date ? " err" : ""}`} data-f="date">
                    <label>Date</label>
                    <BorderGlow {...wizFieldGlow(Boolean(errors.date))} className="wiz-inp-glow">
                      <div className="inp">
                        <LiquidDatePicker
                          id="dateIn"
                          min={todayIso()}
                          value={draft.date}
                          placeholder="Select date"
                          onChange={(v) => {
                            setDraft((prev) => ({ ...prev, date: v }));
                            if (v.trim()) clearErr("date");
                          }}
                        />
                      </div>
                    </BorderGlow>
                    <span className="msg" id="dateMsg">
                      {dateErrMsg}
                    </span>
                  </div>

                  <div className={`fld half${errors.time ? " err" : ""}`} data-f="time">
                    <label>Time</label>
                    <BorderGlow {...wizFieldGlow(Boolean(errors.time))} className="wiz-inp-glow">
                      <div className="inp">
                        <LiquidTimePicker
                          value={draft.time}
                          placeholder="Select time"
                          onChange={(v) => {
                            setDraft((prev) => ({ ...prev, time: v }));
                            if (v.trim()) clearErr("time");
                          }}
                        />
                      </div>
                    </BorderGlow>
                    <span className="msg">Choose a start time.</span>
                  </div>

                  <div className="fld half" data-f="dur">
                    <label>Duration</label>
                    <BorderGlow {...wizFieldGlow(false)} className="wiz-inp-glow">
                      <div className="inp">
                        <LiquidSelect
                          value={draft.dur}
                          options={[
                            { value: "1 hour", label: "1 hour" },
                            { value: "2 hours", label: "2 hours" },
                            { value: "3 hours", label: "3 hours" },
                            { value: "Half day", label: "Half day" },
                            { value: "Full day", label: "Full day" },
                          ]}
                          onChange={(val) => setDraft((prev) => ({ ...prev, dur: val }))}
                        />
                      </div>
                    </BorderGlow>
                  </div>

                  <div className="fld">
                    <label className="lab">Mode</label>
                    <div className="modes" id="modes">
                      {(
                        [
                          ["Offline", "t-red", "pin", "On campus, in person"],
                          ["Online", "t-blue", "video", "Join from anywhere"],
                          ["Hybrid", "t-green", "layers", "Campus + online"],
                        ] as Array<[EventMode, string, string, string]>
                      ).map(([m, tileCls, ic, desc]) => (
                        <button
                          key={m}
                          type="button"
                          className={`mode${draft.mode === m ? " on" : ""}`}
                          data-m={m}
                          onClick={(e) => {
                            setDraft((prev) => ({ ...prev, mode: m }));
                            const tick = e.currentTarget.querySelector(".tick");
                            if (tick && isAnim()) {
                              gsap.fromTo(
                                tick,
                                { scale: 0 },
                                { scale: 1, duration: 0.5, ease: "back.out(3)", clearProps: "transform" }
                              );
                            }
                          }}
                        >
                          <span className="tick">
                            <Icon name="check" />
                          </span>
                          <span className={`tile ${tileCls}`}>
                            <Icon name={ic} />
                          </span>
                          <b>{m}</b>
                          <span>{desc}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className={`fld${errors.venue ? " err" : ""}`} data-f="venue">
                    <label id="venueLab">
                      {isOnline
                        ? "Meeting link"
                        : draft.mode === "Hybrid"
                          ? "Venue & meeting link"
                          : "Venue"}
                    </label>
                    <BorderGlow {...wizFieldGlow(Boolean(errors.venue))} className="wiz-inp-glow">
                      <div className="inp">
                        <Icon name={isOnline ? "link" : "pin"} id="venueIc" />
                        <input
                          data-k="venue"
                          id="venueIn"
                          placeholder={
                            isOnline
                              ? "e.g. https://meet.google.com/abc-defg-hij"
                              : draft.mode === "Hybrid"
                                ? "e.g. Seminar Hall + Google Meet link"
                                : "e.g. Seminar Hall, Block B"
                          }
                          autoComplete="off"
                          value={draft.venue}
                          onChange={(e) => {
                            const v = e.target.value;
                            setDraft((prev) => ({ ...prev, venue: v }));
                            if (v.trim()) clearErr("venue");
                          }}
                        />
                      </div>
                    </BorderGlow>
                    <span className="msg" id="venueMsg">
                      {isOnline ? "Add the meeting link." : "Tell people where to go."}
                    </span>
                  </div>
                </div>
              </div>

              {/* Step 3: Key points */}
              <div className={`pane${step === 2 ? " on" : ""}`} data-pane="2">
                <div className="eyebrow mono">
                  <i />
                  Step 3 · Key points
                </div>
                <h3>
                  What will <span>attendees take away?</span>
                </h3>
                <p className="lead">
                  Add the highlights as short points. Up to 8, press Enter to add each one.
                </p>

                <div className={`fld${errors.points ? " err" : ""}`} data-f="points" style={{ gap: 0 }}>
                  <div className="pt-add">
                    <BorderGlow
                      {...wizFieldGlow(Boolean(errors.points))}
                      className="wiz-inp-glow"
                      style={{ flex: 1, minWidth: 0 }}
                    >
                      <div className="inp">
                        <Icon name="list" />
                        <input
                          ref={ptInputRef}
                          id="ptIn"
                          maxLength={90}
                          placeholder="e.g. Hands-on live coding session"
                          autoComplete="off"
                          value={pointInput}
                          onChange={(e) => setPointInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              addPoint(pointInput);
                              setPointInput("");
                            }
                          }}
                        />
                      </div>
                    </BorderGlow>
                    <button
                      type="button"
                      className="btn"
                      id="ptBtn"
                      onClick={() => {
                        addPoint(pointInput);
                        setPointInput("");
                        ptInputRef.current?.focus();
                      }}
                    >
                      <Icon name="plus" />
                      Add
                    </button>
                  </div>

                  <span className="msg" style={{ marginTop: 8 }}>
                    Add at least one key point.
                  </span>

                  <div className="pts" id="pts" ref={ptsBoxRef}>
                    {draft.points.length ? (
                      draft.points.map((pt, idx) => (
                        <div key={`${pt}-${idx}`} className="pt">
                          <span className="n">{idx + 1}</span>
                          <span className="t">{pt}</span>
                          <button
                            type="button"
                            className="ibtn sm"
                            data-rm={idx}
                            aria-label="Remove point"
                            onClick={(e) => removePoint(idx, e.currentTarget)}
                          >
                            <Icon name="x" />
                          </button>
                        </div>
                      ))
                    ) : (
                      <div className="pt-empty">
                        No key points yet. Add your first highlight above.
                      </div>
                    )}
                  </div>

                  <div className="sugs" id="sugs">
                    <span className="lab mono">Quick add</span>
                    {availableSugs.map((sg) => (
                      <button
                        key={sg}
                        type="button"
                        className="sug"
                        data-sg={sg}
                        onClick={() => addPoint(sg)}
                      >
                        <Icon name="plus" />
                        {sg}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Step 4: Speaker & XP */}
              <div className={`pane${step === 3 ? " on" : ""}`} data-pane="3">
                <div className="eyebrow mono">
                  <i />
                  Step 4 · Speaker &amp; XP
                </div>
                <h3>
                  Who&apos;s leading &amp; <span>what do they earn?</span>
                </h3>
                <p className="lead">
                  Optionally add one or more speakers, and set the XP attendees earn (10–100 XP).
                </p>

                <div style={{ display: "grid", gap: 14 }}>
                  {draft.speakers.map((sp, idx) => (
                    <div key={idx} className="spk">
                      <div className="spk-av" id={idx === 0 ? "spkAv" : undefined}>
                        {(sp.name.trim().charAt(0) || "?").toUpperCase()}
                      </div>
                      <div className="fgrid" style={{ gridTemplateColumns: "1fr" }}>
                        <div className="fld" style={{ gridColumn: "span 1" }}>
                          <label style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                            <span>
                              {draft.speakers.length > 1
                                ? `Speaker ${idx + 1} name`
                                : "Speaker name"}{" "}
                              <small>optional</small>
                            </span>
                            {(draft.speakers.length > 1 || sp.name || sp.role) && (
                              <button
                                type="button"
                                className="btn ghost sm"
                                style={{ height: 26, padding: "0 10px", fontSize: 11.5 }}
                                onClick={() => {
                                  setDraft((prev) => {
                                    const nextSpeakers =
                                      prev.speakers.length > 1
                                        ? prev.speakers.filter((_, i) => i !== idx)
                                        : [{ name: "", role: "" }];
                                    return {
                                      ...prev,
                                      speakers: nextSpeakers,
                                      spk: nextSpeakers.map((x) => x.name.trim()).filter(Boolean).join(", "),
                                      role: nextSpeakers.map((x) => x.role.trim()).filter(Boolean).join(", "),
                                    };
                                  });
                                }}
                              >
                                <Icon name="trash" />
                                {draft.speakers.length > 1 ? "Remove" : "Clear"}
                              </button>
                            )}
                          </label>
                          <BorderGlow {...wizFieldGlow(false)} className="wiz-inp-glow">
                            <div className="inp">
                              <Icon name="mic" />
                              <input
                                data-k={idx === 0 ? "spk" : undefined}
                                placeholder="e.g. Aarav Mehta"
                                autoComplete="off"
                                value={sp.name}
                                onChange={(e) => {
                                  const v = e.target.value;
                                  setDraft((prev) => {
                                    const nextSpeakers = prev.speakers.map((item, i) =>
                                      i === idx ? { ...item, name: v } : item
                                    );
                                    return {
                                      ...prev,
                                      speakers: nextSpeakers,
                                      spk: nextSpeakers.map((x) => x.name.trim()).filter(Boolean).join(", "),
                                    };
                                  });
                                }}
                              />
                            </div>
                          </BorderGlow>
                        </div>

                        <div className="fld" style={{ gridColumn: "span 1" }}>
                          <label>
                            Designation / organisation <small>optional</small>
                          </label>
                          <BorderGlow {...wizFieldGlow(false)} className="wiz-inp-glow">
                            <div className="inp">
                              <Icon name="user" />
                              <input
                                data-k={idx === 0 ? "role" : undefined}
                                placeholder="e.g. Google Developer Expert"
                                autoComplete="off"
                                value={sp.role}
                                onChange={(e) => {
                                  const v = e.target.value;
                                  setDraft((prev) => {
                                    const nextSpeakers = prev.speakers.map((item, i) =>
                                      i === idx ? { ...item, role: v } : item
                                    );
                                    return {
                                      ...prev,
                                      speakers: nextSpeakers,
                                      role: nextSpeakers.map((x) => x.role.trim()).filter(Boolean).join(", "),
                                    };
                                  });
                                }}
                              />
                            </div>
                          </BorderGlow>
                        </div>
                      </div>
                    </div>
                  ))}

                  <div>
                    <button
                      type="button"
                      className="btn ghost sm"
                      onClick={() => {
                        if (draft.speakers.length >= 8) {
                          onToast("You can add up to 8 speakers");
                          return;
                        }
                        setDraft((prev) => ({
                          ...prev,
                          speakers: [...prev.speakers, { name: "", role: "" }],
                        }));
                      }}
                    >
                      <Icon name="plus" />
                      Add Another Speaker
                    </button>
                  </div>
                </div>

                <BorderGlow
                  className="wiz-xp-glow"
                  backgroundColor="var(--surface-2)"
                  borderColor="var(--accent-line)"
                  borderRadius={20}
                  glowRadius={28}
                  glowIntensity={0.85}
                  fillOpacity={0.32}
                  edgeSensitivity={18}
                  boxShadow="none"
                  style={{ marginTop: 22 }}
                >
                <div className="xpbox">
                  <div className="row">
                    <div>
                      <div className="lab" style={{ marginBottom: 6 }}>
                        XP after attending
                      </div>
                      <div className="big">
                        <b id="xpNum" ref={xpNumRef}>
                          {draft.xp}
                        </b>
                        <span>XP</span>
                      </div>
                    </div>
                    <span className="rar" id="xpRar">
                      <Icon name={rarityIcon} />
                      {rarityLabel}
                    </span>
                  </div>

                  <input
                    type="range"
                    className="range"
                    id="xpRange"
                    min={10}
                    max={100}
                    step={5}
                    value={draft.xp}
                    style={{ "--p": `${xpPct}%` } as React.CSSProperties}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, xp: Number(e.target.value) }))
                    }
                  />

                  <div className="ticks">
                    <span>10</span>
                    <span>30</span>
                    <span>55</span>
                    <span>80</span>
                    <span>100</span>
                  </div>

                  <div className="xppre" id="xpPre">
                    {XP_PRESETS.map((presetVal) => (
                      <button
                        key={presetVal}
                        type="button"
                        className={draft.xp === presetVal ? "on" : undefined}
                        data-x={presetVal}
                        onClick={() => setDraft((prev) => ({ ...prev, xp: presetVal }))}
                      >
                        {presetVal}
                      </button>
                    ))}
                  </div>
                </div>
                </BorderGlow>

                <div className="note">
                  <Icon name="info" />
                  <span>
                    XP is credited to each participant only after their attendance is marked, so
                    no-shows earn nothing.
                  </span>
                </div>
              </div>

              {/* Step 5: Review */}
              <div className={`pane${step === 4 ? " on" : ""}`} data-pane="4">
                <div className="eyebrow mono">
                  <i />
                  Step 5 · Review
                </div>
                <h3>
                  Ready for <span>launch?</span>
                </h3>
                <p className="lead">
                  Check everything below. You can jump back to any step to edit.
                </p>

                <div className="rev" id="rev">
                  {reviewRows.map(([title, val, ic, tileCls, editStep]) => (
                    <div key={title} className="rw">
                      <span className={`tile t-${tileCls}`}>
                        <Icon name={ic} />
                      </span>
                      <div className="tx">
                        <b>{title}</b>
                        <span>{val}</span>
                      </div>
                      <button
                        type="button"
                        className="edit"
                        data-ed={editStep}
                        onClick={() => gotoStep(editStep, true)}
                      >
                        Edit
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="wz-foot">
              <div className="hint">
                <Icon name="bolt" style={{ width: 15, height: 15 }} />
                <span id="wzHint">{WIZ_HINTS[step]}</span>
              </div>
              <div className="btns">
                <button
                  type="button"
                  className="wz-prev"
                  id="wzPrev"
                  disabled={step === 0}
                  onClick={() => gotoStep(step - 1, true)}
                >
                  <Icon name="back" />
                  Previous
                </button>
                <button
                  type="button"
                  className="wz-next"
                  id="wzNext"
                  disabled={publishing}
                  onClick={() => {
                    if (step === WIZ_STEPS.length - 1) handlePublish();
                    else gotoStep(step + 1);
                  }}
                >
                  <span id="wzNextL">
                    {step === WIZ_STEPS.length - 1
                      ? publishing
                        ? "Publishing..."
                        : "Publish Event"
                      : "Continue"}
                  </span>
                  <Icon name="arrow" />
                </button>
              </div>
            </div>

            <div ref={winRef} className={`win${published ? " on" : ""}`} id="win">
              <div className="box">
                <div className="trophy">
                  <Icon name="trophy" />
                </div>
                <h2>Event published!</h2>
                <p id="winSub">
                  &ldquo;{publishedInfo.name}&rdquo; is live on the chapter calendar.
                </p>
                <div className="rew">
                  <div>
                    <b id="winXp">+{nf(publishedInfo.xp)}</b>
                    <span>XP for attendees</span>
                  </div>
                  <div>
                    <b>+50</b>
                    <span>Quest XP for you</span>
                  </div>
                </div>
                <div className="btns">
                  <button
                    type="button"
                    className="btn ghost"
                    id="winAnother"
                    onClick={handleCreateAnother}
                  >
                    Create another
                  </button>
                  <button
                    type="button"
                    className="btn"
                    id="winDone"
                    onClick={() => closeWiz(true)}
                  >
                    Go to events <Icon name="arrow" />
                  </button>
                </div>
              </div>
            </div>
          </BorderGlow>
        </div>

        {/* Live Preview & Event Power Meter */}
        <aside className="wz-side">
          <div className="pvlab">
            <span className="mono live">
              <i />
              Live preview
            </span>
          </div>

          <div className="pv" id="pv">
            <div className="cover" style={gradVars(0)}>
              {draft.img && !pvBroken ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={draft.img}
                  alt=""
                  onError={() => setPvBroken(true)}
                />
              ) : null}
              <LogoMini />
              <div className="chips">
                <span className="chip">{draft.category}</span>
                <span className="chip">
                  <Icon name={modeIcon(draft.mode)} />
                  {draft.mode}
                </span>
                <span className="chip xp">
                  <Icon name="bolt" />+{nf(draft.xp)} XP
                </span>
              </div>
            </div>

            <div className="bd">
              <h4 className={hasName ? undefined : "ph"}>
                {hasName ? draft.name : "Your event name"}
              </h4>
              <div className={`d${hasDesc ? "" : " ph"}`}>
                {hasDesc ? draft.desc : "A short description will appear here."}
              </div>
              <div className="meta">
                <div className={dtText ? undefined : "off"}>
                  <Icon name="cal" />
                  <span>{dtText || "Date & time"}</span>
                </div>
                <div className={draft.venue.trim() ? undefined : "off"}>
                  <Icon name={isOnline ? "link" : "pin"} />
                  <span>
                    {draft.venue.trim()
                      ? draft.venue
                      : isOnline
                        ? "Meeting link"
                        : "Venue"}
                  </span>
                </div>
                <div className={draft.points.length ? undefined : "off"}>
                  <Icon name="list" />
                  <span>
                    {draft.points.length
                      ? `${draft.points.length} key point${draft.points.length > 1 ? "s" : ""}`
                      : "Key points"}
                  </span>
                </div>
                {draft.googleFormUrl.trim() ? (
                  <div>
                    <Icon name="link" />
                    <span>Google Form linked</span>
                  </div>
                ) : null}
              </div>
            </div>

            <div className="ft">
              <span className="av">
                {(firstSpeakerName.charAt(0) || "?").toUpperCase()}
              </span>
              <span>{speakerSummary || "Speaker (optional)"}</span>
            </div>
          </div>

          <div className="meter">
            <div className="top">
              <b>Event power</b>
              <span className="rank" id="rank">
                <Icon name={rankMeta[1]} />
                <span>{rankMeta[0]}</span>
              </span>
            </div>
            <div className="pct">
              <b className="num" id="pctNum" ref={pctNumRef}>
                0
              </b>
              <span>% complete</span>
            </div>
            <div className="segs" id="segs">
              {Array.from({ length: 20 }).map((_, i) => (
                <i
                  key={i}
                  className={[
                    i < segsOn ? "on" : "",
                    i >= 8 && i < 15 ? "g" : "",
                    i >= 15 ? "y" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                />
              ))}
            </div>
            <div className="checks" id="checks">
              {checks.map(([label, ok]) => (
                <div key={label} className={ok ? "ok" : undefined}>
                  <i>
                    <Icon name="check" />
                  </i>
                  {label}
                </div>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
