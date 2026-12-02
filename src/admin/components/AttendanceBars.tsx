"use client";

import React, { useState } from "react";
import { MINI_BARS_DATA } from "../data";

export function AttendanceBars() {
  const [active, setActive] = useState(MINI_BARS_DATA.length - 1);

  return (
    <div className="mbars" id="attBars">
      {MINI_BARS_DATA.map(([height, val], i) => (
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
