"use client";

import React, { useState } from "react";
import { MINI_BARS_DATA } from "../data";

interface AttendanceBarsProps {
  avgPct?: number;
}

export function AttendanceBars({ avgPct }: AttendanceBarsProps) {
  const bars: Array<[number, string]> =
    typeof avgPct === "number"
      ? [
          [Math.max(18, Math.round(avgPct * 0.45)), `${Math.round(avgPct * 0.45)}%`],
          [Math.max(24, Math.round(avgPct * 0.62)), `${Math.round(avgPct * 0.62)}%`],
          [Math.max(30, Math.round(avgPct * 0.80)), `${Math.round(avgPct * 0.80)}%`],
          [Math.max(26, Math.round(avgPct * 0.72)), `${Math.round(avgPct * 0.72)}%`],
          [Math.max(20, Math.min(100, avgPct)), `${avgPct}%`],
        ]
      : MINI_BARS_DATA;
  const [active, setActive] = useState(bars.length - 1);

  return (
    <div className="mbars" id="attBars">
      {bars.map(([height, val], i) => (
        <i
          key={i}
          data-v={val}
          style={{ height: `${height}%` }}
          className={active === i ? "on" : undefined}
          onPointerOver={() => setActive(i)}
          onClick={() => setActive(i)}
        />
      ))}
    </div>
  );
}
