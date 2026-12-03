"use client";

import React from "react";
import type { CoreToastItem } from "../types";
import { Icon } from "./SvgSymbols";

export function ToastContainer({ toasts }: { toasts: CoreToastItem[] }) {
  return (
    <div className="toasts" id="toasts" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className="toast in">
          <Icon name="check" />
          <span>{t.msg}</span>
        </div>
      ))}
    </div>
  );
}
