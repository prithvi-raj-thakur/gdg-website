"use client";

import React, { useEffect, useState } from "react";
import type { CoreModalState } from "../types";
import { fmtDate, fmtTime, formatSpeakersSummary, gradVars, nf } from "../utils";

interface ModalDialogProps {
  modal: CoreModalState | null;
  onClose: () => void;
}

export function ModalDialog({ modal, onClose }: ModalDialogProps) {
  if (!modal) return null;
  const key =
    modal.kind === "confirm" ? `confirm-${modal.title}` : `detail-${modal.event.id}`;
  return <ModalDialogInner key={key} modal={modal} onClose={onClose} />;
}

function ModalDialogInner({
  modal,
  onClose,
}: {
  modal: CoreModalState;
  onClose: () => void;
}) {
  const [shown, setShown] = useState(false);
  const [imgBroken, setImgBroken] = useState(false);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setShown(true));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    document.addEventListener("keydown", onKey, true);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("keydown", onKey, true);
    };
  }, [onClose]);

  return (
    <div className={`modal-wrap${shown ? " in" : ""}`}>
      <div className="m-scrim" onClick={onClose} />
      <div className="modal" role="dialog" aria-modal="true">
        {modal.kind === "confirm" ? (
          <>
            <h3>{modal.title}</h3>
            <p className="sub">{modal.sub}</p>
            <div className="m-foot">
              <button type="button" className="btn ghost" onClick={onClose}>
                {modal.cancelLabel}
              </button>
              <button
                type="button"
                className={`btn${modal.confirmCls ? ` ${modal.confirmCls}` : ""}`}
                onClick={() => {
                  onClose();
                  modal.onConfirm();
                }}
              >
                {modal.confirmLabel}
              </button>
            </div>
          </>
        ) : (
          <>
            <h3>{modal.event.name}</h3>
            <p className="sub">{modal.event.desc}</p>
            <div className="det">
              <div className="cover" style={gradVars(modal.gradIndex)}>
                {modal.event.img && !imgBroken ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={modal.event.img}
                    alt=""
                    onError={() => setImgBroken(true)}
                  />
                ) : null}
              </div>
              <div className="dt" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <span className="st Upcoming">
                  {fmtDate(modal.event.date)} • {fmtTime(modal.event.time)}
                </span>
                <span className="st mode">{modal.event.category || "Workshop"}</span>
                <span className="st mode">{modal.event.mode}</span>
                <span className="st xp">+{nf(modal.event.xp)} XP</span>
              </div>
              <div className="kv">
                <span>{modal.event.mode === "Online" ? "Meeting link" : "Venue"}</span>
                <b style={{ overflowWrap: "anywhere" }}>{modal.event.venue}</b>
              </div>
              <div className="kv">
                <span>Speaker(s)</span>
                <b>{formatSpeakersSummary(modal.event) || "None (optional)"}</b>
              </div>
              {modal.event.googleFormUrl?.trim() ? (
                <div className="kv">
                  <span>Google Form</span>
                  <a
                    href={modal.event.googleFormUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: "var(--accent)", overflowWrap: "anywhere", fontWeight: 600 }}
                  >
                    {modal.event.googleFormUrl}
                  </a>
                </div>
              ) : null}
              <ul>
                {modal.event.points.map((pt, idx) => (
                  <li key={idx}>{pt}</li>
                ))}
              </ul>
            </div>
            <div className="m-foot">
              <button type="button" className="btn ghost" onClick={onClose}>
                Close
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
