export type CoreRoute = "overview" | "events" | "leaderboard" | "profile";

export type EventMode = "Offline" | "Online" | "Hybrid";

export interface CoreEvent {
  id: string;
  img: string;
  name: string;
  desc: string;
  date: string;
  time: string;
  dur: string;
  mode: EventMode;
  venue: string;
  points: string[];
  spk: string;
  role: string;
  xp: number;
}

export interface EventDraft {
  img: string;
  name: string;
  desc: string;
  date: string;
  time: string;
  dur: string;
  mode: EventMode;
  venue: string;
  points: string[];
  spk: string;
  role: string;
  xp: number;
}

export interface BuilderItem {
  n: string;
  xp: number;
  lv?: number;
  levelName?: string;
  dept?: string;
}

export interface WizardStepMeta {
  n: string;
  s: string;
  ic: string;
}

export interface CoreToastItem {
  id: string;
  msg: string;
}

export type CoreModalState =
  | {
      kind: "confirm";
      title: string;
      sub: string;
      confirmLabel: string;
      confirmCls?: string;
      cancelLabel: string;
      onConfirm: () => void;
    }
  | {
      kind: "eventDetail";
      event: CoreEvent;
      gradIndex: number;
    };
