"use client";

import React from "react";
import { DIAL_TICKS, DIAL_TICKS_ON, FILLED_SEGS, TOTAL_SEGS } from "../data";
import { dialBlueColor } from "../utils";
import { Icon } from "./SvgSymbols";

export function LevelDial() {
  return (
    <div className="level">
      <div className="dial">
        <svg viewBox="0 0 172 172" id="dialSvg">
          {Array.from({ length: DIAL_TICKS }, (_, j) => {
            const isOn = j < DIAL_TICKS_ON;
            return (
              <line
                key={j}
                x1="86"
                x2="86"
                y1="6"
                y2="20"
                transform={`rotate(${j * 6} 86 86)`}
                className={`tick${isOn ? " on" : ""}`}
                style={isOn ? { stroke: dialBlueColor(j / Math.max(1, DIAL_TICKS_ON - 1)) } : undefined}
              />
            );
          })}
        </svg>
        <div className="mid">
          <span className="mono">Level</span>
          <b className="num" data-count="7">
            7
          </b>
        </div>
      </div>

      <div className="l-info">
        <div className="mono">Current rank</div>
        <h2>Code Explorer</h2>
        <div className="sub">Explore. Contribute. Grow.</div>
        <div className="xrow">
          <b className="num">
            <span data-count="820">820</span> / 1,500 XP
          </b>
          <span>
            Next Level in{" "}
            <b className="num">
              <i data-count="680" style={{ fontStyle: "normal" }}>
                680
              </i>{" "}
              XP
            </b>
          </span>
        </div>
        <div className="segs" id="segs">
          {Array.from({ length: TOTAL_SEGS }, (_, i) => {
            const isOn = i < FILLED_SEGS;
            return (
              <i
                key={i}
                className={`seg-i${isOn ? " on" : ""}`}
                style={isOn ? { backgroundColor: dialBlueColor(i / Math.max(1, FILLED_SEGS - 1)) } : undefined}
              />
            );
          })}
        </div>
        <div className="next">
          <div className="ico">
            <Icon name="spark" />
          </div>
          <div>
            <div className="mono" style={{ lineHeight: 1.2 }}>
              Upcoming
            </div>
            <h4>Level 8</h4>
            <p>Open Source Contributor</p>
          </div>
        </div>
      </div>
    </div>
  );
}
