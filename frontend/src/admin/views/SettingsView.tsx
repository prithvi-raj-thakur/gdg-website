"use client";

import React from "react";
import gsap from "gsap";
import type { PermissionsMap, PlatformSettings } from "../types";
import { Card } from "../components/Card";
import { SlidingTabs } from "../components/SlidingTabs";
import { SplitWords } from "../components/SplitHeading";
import { SwitchToggle } from "../components/SwitchToggle";
import { Icon } from "../components/SvgSymbols";

interface SettingsViewProps {
  active: boolean;
  setTab: string;
  set: PlatformSettings;
  perms: PermissionsMap;
  logoUrl: string | null;
  onTabChange: (tab: string) => void;
  onToggleSetting: (key: string) => void;
  onTogglePerm: (permKey: string, idx: number, btn: HTMLButtonElement) => void;
  onPickLogo: () => void;
  onSaveSettings: () => void;
  onResetAll: () => void;
}

export function SettingsView({
  active,
  setTab,
  set,
  perms,
  logoUrl,
  onTabChange,
  onToggleSetting,
  onTogglePerm,
  onPickLogo,
  onSaveSettings,
  onResetAll,
}: SettingsViewProps) {
  return (
    <section className={`view${active ? " on" : ""}`} data-view="settings">
      <div className="page-head sm">
        <div>
          <h1>
            <SplitWords text="Settings" />
          </h1>
          <p>Configure your platform settings.</p>
        </div>
        <div className="ph-actions">
          <button type="button" className="btn" data-a="saveSettings" onClick={onSaveSettings}>
            <Icon name="check" />
            Save Changes
          </button>
        </div>
      </div>

      <SlidingTabs
        name="set"
        className="tabs-row"
        active={setTab}
        onChange={onTabChange}
        tabs={[
          { value: "general", label: "General" },
          { value: "notifs", label: "Notifications" },
          { value: "perms", label: "Permissions" },
          { value: "integ", label: "Integrations" },
        ]}
      />

      <div className="grid">
        <Card className="c8" dataK="generic">
          <div id="setBody">
            {setTab === "general" ? (
              <>
                <div className="h4s mono">General Settings</div>
                <div className="srow row-i">
                  <div>
                    <b>Enable Event Registrations</b>
                  </div>
                  <SwitchToggle
                    checked={!!set.reg}
                    label="Enable Event Registrations"
                    swKey="set.reg"
                    onToggle={() => onToggleSetting("reg")}
                  />
                </div>
                <div className="srow row-i">
                  <div>
                    <b>Allow Public Profile</b>
                  </div>
                  <SwitchToggle
                    checked={!!set.pub}
                    label="Allow Public Profile"
                    swKey="set.pub"
                    onToggle={() => onToggleSetting("pub")}
                  />
                </div>
                <div className="srow row-i">
                  <div>
                    <b>Show Leaderboard</b>
                  </div>
                  <SwitchToggle
                    checked={!!set.lb}
                    label="Show Leaderboard"
                    swKey="set.lb"
                    onToggle={() => onToggleSetting("lb")}
                  />
                </div>
                <div className="srow row-i">
                  <div>
                    <b>Enable Rewards</b>
                  </div>
                  <SwitchToggle
                    checked={!!set.rew}
                    label="Enable Rewards"
                    swKey="set.rew"
                    onToggle={() => onToggleSetting("rew")}
                  />
                </div>
                <div className="h4s mono">Platform Branding</div>
                <div className="logo-up row-i">
                  <span className="box" id="logoBox">
                    {logoUrl ? (
                      <img src={logoUrl} alt="" />
                    ) : (
                      <svg viewBox="0 0 100 60">
                        <use href="#gdg" />
                      </svg>
                    )}
                  </span>
                  <div>
                    <b style={{ display: "block", fontWeight: 550 }}>Upload Logo</b>
                    <span style={{ color: "var(--muted)", fontSize: "12.5px" }}>PNG or SVG, square works best</span>
                  </div>
                  <button
                    type="button"
                    className="btn ghost sm"
                    style={{ marginLeft: "auto" }}
                    data-a="logo"
                    onClick={onPickLogo}
                  >
                    Choose file
                  </button>
                </div>
              </>
            ) : setTab === "notifs" ? (
              <>
                <div className="h4s mono">Notifications</div>
                <div className="srow row-i">
                  <div>
                    <b>Email notifications</b>
                    <span className="s">Receive important updates by email</span>
                  </div>
                  <SwitchToggle
                    checked={!!set.n_email}
                    label="Email notifications"
                    swKey="set.n_email"
                    onToggle={() => onToggleSetting("n_email")}
                  />
                </div>
                <div className="srow row-i">
                  <div>
                    <b>Push notifications</b>
                    <span className="s">Browser alerts for new activity</span>
                  </div>
                  <SwitchToggle
                    checked={!!set.n_push}
                    label="Push notifications"
                    swKey="set.n_push"
                    onToggle={() => onToggleSetting("n_push")}
                  />
                </div>
                <div className="srow row-i">
                  <div>
                    <b>New registration alerts</b>
                    <span className="s">Get notified for each registration</span>
                  </div>
                  <SwitchToggle
                    checked={!!set.n_reg}
                    label="New registration alerts"
                    swKey="set.n_reg"
                    onToggle={() => onToggleSetting("n_reg")}
                  />
                </div>
                <div className="srow row-i">
                  <div>
                    <b>Weekly digest</b>
                    <span className="s">A summary of community activity</span>
                  </div>
                  <SwitchToggle
                    checked={!!set.n_digest}
                    label="Weekly digest"
                    swKey="set.n_digest"
                    onToggle={() => onToggleSetting("n_digest")}
                  />
                </div>
              </>
            ) : setTab === "perms" ? (
              <div className="tbl-wrap">
                <div style={{ minWidth: "420px" }}>
                  <div className="perm h mono">
                    <span>Permission</span>
                    <span className="c">Admin</span>
                    <span className="c">Moderator</span>
                    <span className="c">Member</span>
                  </div>
                  {Object.keys(perms).map((k) => (
                    <div key={k} className="perm row-i">
                      <span style={{ fontWeight: 500 }}>{k}</span>
                      {perms[k].map((v, i) => (
                        <span key={i} className="c">
                          <button
                            type="button"
                            className={`chk${v ? " on" : ""}`}
                            data-a="perm"
                            data-k={k}
                            data-i={i}
                            aria-label={k}
                            onClick={(e) => {
                              onTogglePerm(k, i, e.currentTarget);
                              const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
                              if (!reduce) {
                                gsap.fromTo(e.currentTarget, { scale: 0.7 }, { scale: 1, duration: 0.5, ease: "back.out(3)" });
                              }
                            }}
                          >
                            <Icon name="check" />
                          </button>
                        </span>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <>
                <div className="h4s mono">Integrations</div>
                <div className="int row-i">
                  <span className="tile t-blue">
                    <Icon name="cal" />
                  </span>
                  <div className="tx">
                    <b>Google Calendar</b>
                    <span>Sync events to your calendar</span>
                  </div>
                  <SwitchToggle
                    checked={!!set.i_cal}
                    label="Google Calendar"
                    swKey="set.i_cal"
                    onToggle={() => onToggleSetting("i_cal")}
                  />
                </div>
                <div className="int row-i">
                  <span className="tile t-ind">
                    <Icon name="github" />
                  </span>
                  <div className="tx">
                    <b>GitHub</b>
                    <span>Link contributions to member profiles</span>
                  </div>
                  <SwitchToggle
                    checked={!!set.i_gh}
                    label="GitHub"
                    swKey="set.i_gh"
                    onToggle={() => onToggleSetting("i_gh")}
                  />
                </div>
                <div className="int row-i">
                  <span className="tile t-green">
                    <Icon name="mega" />
                  </span>
                  <div className="tx">
                    <b>Slack</b>
                    <span>Post announcements to your workspace</span>
                  </div>
                  <SwitchToggle
                    checked={!!set.i_slack}
                    label="Slack"
                    swKey="set.i_slack"
                    onToggle={() => onToggleSetting("i_slack")}
                  />
                </div>
              </>
            )}
          </div>
        </Card>

        <Card className="c4" dataK="generic">
          <div className="head">
            <h3>Demo data</h3>
          </div>
          <p data-s style={{ color: "var(--muted)", marginBottom: "14px" }}>
            Everything you create here is saved in this browser. Reset to restore the sample data.
          </p>
          <button type="button" className="btn ghost block" data-s data-a="resetAll" onClick={onResetAll}>
            Reset demo data
          </button>
        </Card>
      </div>
    </section>
  );
}
