"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import type { ModalConfig } from "../types";
import { Icon, ProductArt } from "./SvgSymbols";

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
      <form
        ref={formRef}
        className={`modal${shake ? " shake" : ""}`}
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
          {(modal.fields || []).map((f) => (
            <div
              key={f.id}
              className={`fld${f.half ? " half" : ""}${errors[f.id] ? " err" : ""}`}
              data-f={f.id}
            >
              <label>
                {f.label}
                {f.req ? " *" : ""}
              </label>
              {f.type === "select" ? (
                <select
                  name={f.id}
                  value={values[f.id] ?? ""}
                  onChange={(e) => setValues((v) => ({ ...v, [f.id]: e.target.value }))}
                >
                  {(f.options || []).map(([optVal, optLabel]) => (
                    <option key={optVal} value={optVal}>
                      {optLabel}
                    </option>
                  ))}
                </select>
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
            </div>
          ))}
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
    </div>
  );
}
