"use client";

import React from "react";
import type { Product, Redemption } from "../types";
import { hue, nf } from "../utils";
import { Card } from "../components/Card";
import { SlidingTabs } from "../components/SlidingTabs";
import { SplitWords } from "../components/SplitHeading";
import { Icon, ProductArt } from "../components/SvgSymbols";

interface RewardsViewProps {
  active: boolean;
  storeTab: string;
  products: Product[];
  reds: Redemption[];
  onTabChange: (tab: string) => void;
  onAddProduct: () => void;
  onEditProduct: (p: Product) => void;
  onRedemptionAction: (id: string, decision: "approved" | "rejected") => void;
}

export function RewardsView({
  active,
  storeTab,
  products,
  reds,
  onTabChange,
  onAddProduct,
  onEditProduct,
  onRedemptionAction,
}: RewardsViewProps) {
  const pend = reds.filter((r) => r.st === "pending");
  const done = reds.filter((r) => r.st !== "pending");

  return (
    <section className={`view${active ? " on" : ""}`} data-view="rewards">
      <div className="page-head sm">
        <div>
          <h1>
            <SplitWords text="Rewards & Store" />
          </h1>
          <p>Manage store items and redemption requests.</p>
        </div>
        <div className="ph-actions">
          <button type="button" className="btn" data-a="addProduct" onClick={onAddProduct}>
            <Icon name="plus" />
            Add Product
          </button>
        </div>
      </div>

      <SlidingTabs
        name="store"
        className="tabs-row"
        active={storeTab}
        onChange={onTabChange}
        tabs={[
          { value: "store", label: "Store" },
          { value: "req", label: "Redemption Requests" },
          { value: "hist", label: "History" },
        ]}
      />

      <div className="grid">
        <Card className="c8" dataK="generic">
          <div id="storeBody">
            {storeTab === "store" ? (
              <div className="cgrid">
                {products.map((p) => (
                  <div key={p.id} className="pcard row-i">
                    <div className="art">
                      <ProductArt kind={p.art} />
                    </div>
                    <h4>{p.n}</h4>
                    <div className="px">{nf(p.xp)} XP</div>
                    <div className="bt">
                      <button
                        type="button"
                        className="btn ghost sm"
                        data-a="prod"
                        data-id={p.id}
                        onClick={() => onEditProduct(p)}
                      >
                        View Details
                      </button>
                      <button
                        type="button"
                        className="ibtn sm"
                        style={{ width: "34px", height: "34px" }}
                        data-a="prod"
                        data-id={p.id}
                        aria-label="Edit"
                        onClick={() => onEditProduct(p)}
                      >
                        <Icon name="cart" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : storeTab === "req" ? (
              pend.length ? (
                pend.map((r) => {
                  const h = hue(r.who);
                  return (
                    <div key={r.id} className="req row-i">
                      <span className="av lg" style={{ background: `var(--${h}-bg)`, color: `var(--${h})` }}>
                        {r.who.charAt(0)}
                      </span>
                      <div className="tx">
                        <b>{r.who}</b>
                        <span>
                          {r.item} • {r.ago}
                        </span>
                      </div>
                      <div className="bt">
                        <button
                          type="button"
                          className="btn ok sm"
                          data-a="red"
                          data-id={r.id}
                          data-v="approved"
                          onClick={() => onRedemptionAction(r.id, "approved")}
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          className="btn bad sm"
                          data-a="red"
                          data-id={r.id}
                          data-v="rejected"
                          onClick={() => onRedemptionAction(r.id, "rejected")}
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="empty">No pending requests. 🎉</div>
              )
            ) : done.length ? (
              done.map((r) => {
                const h = hue(r.who);
                return (
                  <div key={r.id} className="req row-i">
                    <span className="av lg" style={{ background: `var(--${h}-bg)`, color: `var(--${h})` }}>
                      {r.who.charAt(0)}
                    </span>
                    <div className="tx">
                      <b>{r.who}</b>
                      <span>
                        {r.item} • {r.ago}
                      </span>
                    </div>
                    <span className={`st ${r.st}`}>{r.st.charAt(0).toUpperCase() + r.st.slice(1)}</span>
                  </div>
                );
              })
            ) : (
              <div className="empty">No history yet. Approve or reject a request to see it here.</div>
            )}
          </div>
        </Card>

        <Card className="c4" dataK="generic">
          <div className="head">
            <h3>Recent Redemptions</h3>
            <a
              className="link"
              data-a="gotoReq"
              onClick={(e) => {
                e.preventDefault();
                onTabChange("req");
              }}
            >
              View All <Icon name="chev-r" />
            </a>
          </div>
          <div className="rowl" id="redList">
            {reds.length ? (
              reds.slice(0, 3).map((r) => {
                const h = hue(r.who);
                return (
                  <div key={r.id} className="row-i">
                    <span className="av sm" style={{ background: `var(--${h}-bg)`, color: `var(--${h})` }}>
                      {r.who.charAt(0)}
                    </span>
                    <div className="tx">
                      <b style={{ fontWeight: 550, fontSize: "13.5px" }}>{r.who}</b>
                      <span>
                        {r.item} • {r.ago}
                      </span>
                    </div>
                    {r.st !== "pending" && <span className={`st ${r.st}`}>{r.st}</span>}
                  </div>
                );
              })
            ) : (
              <div className="empty">No redemptions yet.</div>
            )}
          </div>
        </Card>
      </div>
    </section>
  );
}
