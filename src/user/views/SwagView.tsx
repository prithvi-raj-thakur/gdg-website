"use client";

import React from "react";
import gsap from "gsap";
import { SWAG } from "../data";
import type { SwagItem } from "../types";
import { nf } from "../utils";
import { Card } from "../components/Card";
import { SplitWords } from "../components/SplitHeading";
import { Icon, SwagArt } from "../components/SvgSymbols";

interface SwagViewProps {
  active: boolean;
  xp: number;
  redeemed: string[];
  onRedeem: (item: SwagItem, btn: HTMLButtonElement) => void;
}

export function SwagView({ active, xp, redeemed, onRedeem }: SwagViewProps) {
  return (
    <section className={`view${active ? " on" : ""}`} data-view="swag">
      <div className="page-head sm">
        <div>
          <h1>
            <SplitWords text="Redeem Swags" />
          </h1>
          <p>Use your XP to redeem exclusive GDG merchandise!</p>
        </div>
        <Card className="xpchip" dataK="generic">
          <span className="tile t-yellow pop">
            <Icon name="star" />
          </span>
          <div data-s>
            <span className="mono">Your XP</span>
            <b className="num" data-xp data-comma="1" data-count={xp}>
              {nf(xp)}
            </b>
          </div>
        </Card>
      </div>

      <div className="grid" id="sgrid">
        {SWAG.map((it) => {
          const isRedeemed = redeemed.includes(it.id);
          const insufficient = xp < it.p;
          return (
            <div key={it.id} className="card c3 r6 sitem" data-k="generic" data-id={it.id}>
              <div className="prod pop">
                <SwagArt id={it.id} />
              </div>
              <h4 data-s>{it.n}</h4>
              <div className="xp" data-s>
                <b className="num" data-count={it.p} data-comma="1">
                  {nf(it.p)}
                </b>
                <span className="mono">XP</span>
              </div>
              <div data-s className="sb">
                {isRedeemed ? (
                  <button
                    type="button"
                    className="btn done"
                    data-redeem={it.id}
                    onClick={(e) => onRedeem(it, e.currentTarget)}
                  >
                    <Icon name="check" />
                    Redeemed
                  </button>
                ) : insufficient ? (
                  <button
                    type="button"
                    className="btn dim"
                    data-redeem={it.id}
                    onClick={(e) => onRedeem(it, e.currentTarget)}
                  >
                    Need {nf(it.p - xp)} more XP
                  </button>
                ) : (
                  <button
                    type="button"
                    className="btn"
                    data-redeem={it.id}
                    onClick={(e) => {
                      onRedeem(it, e.currentTarget);
                      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
                      if (!reduce) {
                        const btnEl = e.currentTarget;
                        requestAnimationFrame(() =>
                          gsap.fromTo(btnEl, { scale: 0.9 }, { scale: 1, duration: 0.7, ease: "back.out(2.4)" })
                        );
                      }
                    }}
                  >
                    Redeem <Icon name="arrow" />
                  </button>
                )}
              </div>
              <span className="spot" />
            </div>
          );
        })}
      </div>
    </section>
  );
}
