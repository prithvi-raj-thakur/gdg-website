export type CoreRoute = "overview" | "events" | "badges" | "leaderboard" | "profile";

export type EventMode = "Offline" | "Online" | "Hybrid";

export type EventCategory = "Hackathon" | "Seminar" | "Workshop" | "Challenges";

export interface SpeakerEntry {
  name: string;
  role: string;
}

export interface EventAnnouncement {
  id: string;
  message: string;
  createdAt: string;
}

export interface CoreEvent {
  id: string;
  img: string;
  name: string;
  category?: EventCategory;
  desc: string;
  googleFormUrl?: string;
  registrationDeadline?: string;
  participantLimit?: number;
  registeredCount?: number;
  attendedCount?: number;
  registrationClosed?: boolean;
  date: string;
  time: string;
  dur: string;
  mode: EventMode;
  venue: string;
  points: string[];
  spk: string;
  role: string;
  speakers?: SpeakerEntry[];
  announcements?: EventAnnouncement[];
  xp: number;
  coreTeamDomain?: string;
}

export interface EventDraft {
  img: string;
  name: string;
  category: EventCategory;
  desc: string;
  googleFormUrl: string;
  registrationDeadline: string;
  participantLimit: string;
  date: string;
  time: string;
  dur: string;
  mode: EventMode;
  venue: string;
  points: string[];
  spk: string;
  role: string;
  speakers: SpeakerEntry[];
  xp: number;
  coreTeamDomain?: string;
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
