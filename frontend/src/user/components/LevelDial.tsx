"use client";

import React from "react";
import { DIAL_TICKS, TOTAL_SEGS } from "../data";
import { resolveLevelProgress } from "../levels";
import { dialBlueColor, nf } from "../utils";
import { Icon } from "./SvgSymbols";

interface LevelDialProps {
  xp: number;
}

export function LevelDial({ xp }: LevelDialProps) {
  const progress = resolveLevelProgress(xp);
  const ticksOn = Math.round(DIAL_TICKS * progress.pct);
  const segsOn = Math.round(TOTAL_SEGS * progress.pct);

  return (
    <div className="level">
      <div className="dial">
        <svg viewBox="0 0 172 172" id="dialSvg">
          {Array.from({ length: DIAL_TICKS }, (_, j) => {
            const isOn = j < ticksOn;
            return (
              <line
                key={j}
                x1="86"
                x2="86"
                y1="6"
                y2="20"
                transform={`rotate(${j * 6} 86 86)`}
                className={`tick${isOn ? " on" : ""}`}
                style={
                  isOn
                    ? { stroke: dialBlueColor(j / Math.max(1, ticksOn - 1)) }
                    : undefined
                }
              />
            );
          })}
        </svg>
        <div className="mid">
          <span className="mono">Level</span>
          <b className="num">{progress.level}</b>
        </div>
      </div>

      <div className="l-info">
        <div className="mono">Current rank</div>
        <h2>{progress.name}</h2>
        <div className="sub">{progress.tagline}</div>
        <div className="xrow">
          <b className="num">
            {progress.nextLevelXp != null ? (
              <>
                {nf(progress.totalXp)} / {nf(progress.nextLevelXp)} XP
              </>
            ) : (
              <>{nf(progress.totalXp)} XP · Max Level</>
            )}
          </b>
          <span>
            {progress.nextLevelXp != null ? (
              <>
                Next Level in{" "}
                <b className="num">{nf(progress.xpToNext)} XP</b>
              </>
            ) : (
              <>Top Tier Unlocked</>
            )}
          </span>
        </div>
        <div className="segs" id="segs">
          {Array.from({ length: TOTAL_SEGS }, (_, i) => {
            const isOn = i < segsOn;
            return (
              <i
                key={i}
                className={`seg-i${isOn ? " on" : ""}`}
                style={
                  isOn
                    ? {
                        backgroundColor: dialBlueColor(
                          i / Math.max(1, segsOn - 1)
                        ),
                      }
                    : undefined
                }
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
              {progress.nextLevel != null ? "Upcoming" : "Max Rank"}
            </div>
            <h4>
              {progress.nextLevel != null
                ? `Level ${progress.nextLevel}`
                : "Level 7 Complete"}
            </h4>
            <p>{progress.nextLevelName ?? "Campus Legend"}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
