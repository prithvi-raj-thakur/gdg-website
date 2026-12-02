"use client";

import React from "react";
import { SITE_SECTIONS } from "../data";
import type { Announcement, SiteSettings } from "../types";
import { Card } from "../components/Card";
import { SplitWords } from "../components/SplitHeading";
import { SwitchToggle } from "../components/SwitchToggle";
import { Icon } from "../components/SvgSymbols";

interface WebsiteViewProps {
  active: boolean;
  site: SiteSettings;
  ann: Announcement[];
  onToggleSite: (key: string) => void;
  onAddAnnouncement: () => void;
}

export function WebsiteView({ active, site, ann, onToggleSite, onAddAnnouncement }: WebsiteViewProps) {
  return (
    <section className={`view${active ? " on" : ""}`} data-view="website">
      <div className="page-head sm">
        <div>
          <h1>
            <SplitWords text="Website Management" />
          </h1>
          <p>Control what appears on the public GDG website.</p>
        </div>
        <div className="ph-actions">
          <button type="button" className="btn" data-a="qa" data-q="ann" onClick={onAddAnnouncement}>
            <Icon name="mega" />
            Add Announcement
          </button>
        </div>
      </div>

      <div className="grid">
        <Card className="c7" dataK="generic">
          <div className="head">
            <h3>Page Sections</h3>
          </div>
          <div id="siteBody">
            {SITE_SECTIONS.map(([key, label, sub]) => (
              <div key={key} className="srow row-i">
                <div>
                  <b>{label}</b>
                  <span className="s">{sub}</span>
                </div>
                <SwitchToggle
                  checked={!!site[key]}
                  label={label}
                  swKey={`site.${key}`}
                  onToggle={() => onToggleSite(key)}
                />
              </div>
            ))}
          </div>
        </Card>

        <Card className="c5" dataK="generic">
          <div className="head">
            <h3>Announcements</h3>
          </div>
          <div className="rowl" id="annBody">
            {ann.length ? (
              ann.map((a) => (
                <div key={a.id} className="row-i">
                  <span className="tile t-red">
                    <Icon name="mega" />
                  </span>
                  <div className="tx">
                    <b>{a.t}</b>
                    <span>{a.m || "No message"}</span>
                  </div>
                  <span className="ago">{a.ago}</span>
                </div>
              ))
            ) : (
              <div className="empty">
                No announcements yet.
                <br />
                Use “Add Announcement” to post one.
              </div>
            )}
          </div>
        </Card>
      </div>
    </section>
  );
}
