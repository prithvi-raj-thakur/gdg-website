"use client";

import React from "react";
import { Card } from "../components/Card";
import { SlidingTabs } from "../components/SlidingTabs";
import { SplitWords } from "../components/SplitHeading";
import { SwitchToggle } from "../components/SwitchToggle";

interface SettingsViewProps {
  active: boolean;
  theme: "light" | "dark";
  compact: boolean;
  notif: boolean;
  onThemeTabChange: (theme: "light" | "dark", btn: HTMLButtonElement) => void;
  onToggleCompact: () => void;
  onToggleNotif: () => void;
  onReset: () => void;
}

export function SettingsView({
  active,
  theme,
  compact,
  notif,
  onThemeTabChange,
  onToggleCompact,
  onToggleNotif,
  onReset,
}: SettingsViewProps) {
  return (
    <section className={`view${active ? " on" : ""}`} data-view="settings">
      <div className="page-head sm">
        <div>
          <h1>
            <SplitWords text="Settings" />
          </h1>
          <p>Personalise how your dashboard looks and feels.</p>
        </div>
      </div>

      <div className="grid">
        <Card className="c6" dataK="generic">
          <div className="head">
            <h3>Appearance</h3>
          </div>
          <div className="srow" data-s>
            <div>
              <b>Theme</b>
              <span className="s">Switch between light and dark.</span>
            </div>
            <SlidingTabs
              name="theme"
              active={theme}
              onChange={(v, btn) => onThemeTabChange(v as "light" | "dark", btn)}
              tabs={[
                { value: "light", label: "Light" },
                { value: "dark", label: "Dark" },
              ]}
            />
          </div>
          <div className="srow" data-s>
            <div>
              <b>Compact sidebar</b>
              <span className="s">Show icons only.</span>
            </div>
            <SwitchToggle
              checked={compact}
              label="Compact sidebar"
              swKey="compact"
              onToggle={onToggleCompact}
            />
          </div>
        </Card>

        <Card className="c6" dataK="generic">
          <div className="head">
            <h3>Preferences</h3>
          </div>
          <div className="srow" data-s>
            <div>
              <b>Notifications</b>
              <span className="s">Show the unread indicator.</span>
            </div>
            <SwitchToggle
              checked={notif}
              label="Notifications"
              swKey="notif"
              onToggle={onToggleNotif}
            />
          </div>
          <div className="srow" data-s>
            <div>
              <b>Reset demo data</b>
              <span className="s">Restore XP, registrations and redeemed swag.</span>
            </div>
            <button type="button" className="btn ghost sm" id="resetBtn" onClick={onReset}>
              Reset
            </button>
          </div>
        </Card>
      </div>
    </section>
  );
}
