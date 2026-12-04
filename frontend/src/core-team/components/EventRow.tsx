"use client";

import React, { useState } from "react";
import type { CoreEvent } from "../types";
import { eventStatus, fmtDate, fmtTime, gradVars, modeIcon, nf } from "../utils";
import { Icon, LogoMini } from "./SvgSymbols";

interface EventRowProps {
  ev: CoreEvent;
  index: number;
  withMenu?: boolean;
  onView?: (ev: CoreEvent) => void;
  onDelete?: (ev: CoreEvent) => void;
}

export function EventRow({ ev, index, withMenu = false, onView, onDelete }: EventRowProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const st = eventStatus(ev);

  return (
    <div
      className="ev-row clickable"
      data-id={ev.id}
      role={onView ? "button" : undefined}
      tabIndex={onView ? 0 : undefined}
      onClick={() => onView?.(ev)}
      onKeyDown={(e) => {
        if (onView && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          onView(ev);
        }
      }}
    >
      <span className="ethumb" style={gradVars(index)}>
        {ev.img && !imgFailed ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={ev.img} alt="" onError={() => setImgFailed(true)} />
        ) : null}
        <LogoMini />
      </span>

      <div style={{ minWidth: 0 }}>
        <h4>{ev.name}</h4>
        <p>{ev.desc}</p>
        <div className="dt">
          <Icon name="cal" />
          {fmtDate(ev.date)} • {fmtTime(ev.time)}
          <span style={{ opacity: 0.5 }}>·</span>
          <Icon name={modeIcon(ev.mode)} />
          {ev.mode}
        </div>
      </div>

      <div className="ev-pills">
        {ev.category ? <span className="st mode">{ev.category}</span> : null}
        <span className={`st ${st}`}>{st}</span>
        <span className="st xp">+{nf(ev.xp)} XP</span>
      </div>

      {withMenu ? (
        <div style={{ display: "flex", gap: 6 }}>
          <button
            type="button"
            className="ibtn sm"
            data-a="evView"
            data-id={ev.id}
            aria-label="View details"
            onClick={(e) => {
              e.stopPropagation();
              onView?.(ev);
            }}
          >
            <Icon name="eye" />
          </button>
          <button
            type="button"
            className="ibtn sm"
            data-a="evDel"
            data-id={ev.id}
            aria-label="Delete"
            onClick={(e) => {
              e.stopPropagation();
              onDelete?.(ev);
            }}
          >
            <Icon name="trash" />
          </button>
        </div>
      ) : (
        <span className={`st ${st}`} style={{ display: "none" }} />
      )}
    </div>
  );
}
