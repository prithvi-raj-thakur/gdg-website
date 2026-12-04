"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import type { ModalConfig } from "../types";
import { Icon, ProductArt } from "./SvgSymbols";
import BorderGlow from "@/components/BorderGlow";
import { LiquidSelect } from "@/components/LiquidSelect";

interface ModalDialogProps {
  modal: ModalConfig | null;
  onClose: () => void;
}

export function ModalDialog({ modal, onClose }: ModalDialogProps) {
  if (!modal) return null;
  return <ModalDialogInner key={`${modal.title}-${modal.submit || ""}`} modal={modal} onClose={onClose} />;
}

function ModalDialogInner({
  modal,
  onClose,
}: {
  modal: ModalConfig;
  onClose: () => void;
}) {
  const [visible, setVisible] = useState(false);
  const [values, setValues] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    (modal.fields || []).forEach((f) => {
      if (f.value != null) {
        init[f.id] = String(f.value);
      } else if (f.type === "select" && f.options?.length) {
        init[f.id] = f.options[0][0];
      } else {
        init[f.id] = "";
      }
    });
    return init;
  });
  const [errors, setErrors] = useState<Record<string, boolean>>({});
  const [shake, setShake] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setVisible(true));
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduce && formRef.current) {
      const flds = formRef.current.querySelectorAll(".fld, .detail");
      if (flds.length) {
        gsap.from(flds, {
          y: 14,
          opacity: 0,
          duration: 0.6,
          stagger: 0.05,
          delay: 0.12,
          ease: "expo.out",
          clearProps: "transform,opacity",
        });
      }
    }

    const focusTimer = setTimeout(() => {
      if (formRef.current && !modal.previewArt) {
        const first = formRef.current.querySelector("input, select, textarea") as HTMLElement | null;
        first?.focus();
      }
    }, 250);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(focusTimer);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [modal, onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrs: Record<string, boolean> = {};
    const trimmed: Record<string, string> = {};
    let bad = false;

    (modal.fields || []).forEach((f) => {
      const val = (values[f.id] ?? "").trim();
      trimmed[f.id] = val;
      if (f.req && !val) {
        nextErrs[f.id] = true;
        bad = true;
      }
    });

    setErrors(nextErrs);
    if (bad) {
      setShake(false);
      requestAnimationFrame(() => setShake(true));
      return;
    }

    if (modal.onSubmit && modal.onSubmit(trimmed) === false) return;
    onClose();
  };

  return (
    <div className={`modal-wrap${visible ? " in" : ""}`}>
      <div className="m-scrim" onClick={onClose} />
      <BorderGlow
        className={`modal modal-glow${shake ? " shake" : ""}`}
        backgroundColor="var(--surface)"
        borderColor="var(--line-2)"
        boxShadow="var(--pop-shadow)"
        borderRadius={22}
        glowRadius={36}
        glowIntensity={0.85}
        fillOpacity={0.32}
        edgeSensitivity={24}
        overflow="auto"
        style={{ padding: 0, maxWidth: "480px", width: "100%", maxHeight: "calc(100vh - 32px)" }}
        contentStyle={{ padding: "24px", overflow: "auto", maxHeight: "calc(100vh - 34px)" }}
      >
        <form
          ref={formRef}
          noValidate
          role="dialog"
          aria-modal="true"
          onSubmit={handleSubmit}
        >
          <div className="m-head">
            <div>
              <h3>{modal.title}</h3>
              {modal.sub && <p>{modal.sub}</p>}
            </div>
            <button type="button" className="ibtn sm m-x" aria-label="Close" onClick={onClose}>
              <Icon name="x" />
            </button>
          </div>

          <div className="m-body">
            {modal.previewArt && (
              <div className="detail">
                <div className="art">
                  <ProductArt kind={modal.previewArt} />
                </div>
              </div>
            )}
            {(modal.fields || []).map((f) => {
              const hasErr = Boolean(errors[f.id]);
              return (
                <div
                  key={f.id}
                  className={`fld${f.half ? " half" : ""}${hasErr ? " err" : ""}`}
                  data-f={f.id}
                >
                  <label>
                    {f.label}
                    {f.req ? " *" : ""}
                  </label>
                  <BorderGlow
                    className="fld-glow"
                    backgroundColor="var(--surface-2)"
                    borderColor={hasErr ? "var(--red)" : "var(--line-2)"}
                    glowColor={hasErr ? "4 84 62" : undefined}
                    colors={hasErr ? ["#ea4335", "#f28b82", "#fbbc04"] : undefined}
                    borderRadius={10}
                    glowRadius={20}
                    glowIntensity={0.75}
                    fillOpacity={0.28}
                    edgeSensitivity={8}
                    coneSpread={34}
                    boxShadow="none"
                  >
                    {f.type === "select" ? (
                      <LiquidSelect
                        id={`modal-${f.id}`}
                        value={values[f.id] ?? ""}
                        options={(f.options || []).map(([optVal, optLabel]) => ({
                          value: optVal,
                          label: optLabel,
                        }))}
                        onChange={(val) => setValues((v) => ({ ...v, [f.id]: val }))}
                        triggerStyle={{ height: 40, padding: "0 12px" }}
                      />
                    ) : f.type === "textarea" ? (
                      <textarea
                        name={f.id}
                        placeholder={f.ph || ""}
                        value={values[f.id] ?? ""}
                        onChange={(e) => setValues((v) => ({ ...v, [f.id]: e.target.value }))}
                      />
                    ) : (
                      <input
                        name={f.id}
                        type={f.type || "text"}
                        placeholder={f.ph || ""}
                        autoComplete="off"
                        value={values[f.id] ?? ""}
                        onChange={(e) => setValues((v) => ({ ...v, [f.id]: e.target.value }))}
                      />
                    )}
                  </BorderGlow>
                </div>
              );
            })}
          </div>

          <div className="m-foot">
            {!modal.noCancel && (
              <button type="button" className="btn ghost m-cancel" onClick={onClose}>
                Cancel
              </button>
            )}
            <button className="btn" type="submit">
              {modal.submit || "Save"}
            </button>
          </div>
        </form>
      </BorderGlow>
    </div>
  );
}
