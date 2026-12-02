"use client";

import React, { useEffect, useState } from "react";
import type { ToastItem } from "../types";
import { Icon } from "./SvgSymbols";

function SingleToast({ item }: { item: ToastItem }) {
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const r1 = requestAnimationFrame(() => {
      requestAnimationFrame(() => setInView(true));
    });
    const t = setTimeout(() => setInView(false), 2650);
    return () => {
      cancelAnimationFrame(r1);
      clearTimeout(t);
    };
  }, []);

  return (
    <div className={`toast${inView ? " in" : ""}`}>
      <Icon name="check" />
      <span>{item.msg}</span>
    </div>
  );
}

export function ToastContainer({ toasts }: { toasts: ToastItem[] }) {
  return (
    <div className="toasts" id="toasts" aria-live="polite">
      {toasts.map((t) => (
        <SingleToast key={t.id} item={t} />
      ))}
    </div>
  );
}
