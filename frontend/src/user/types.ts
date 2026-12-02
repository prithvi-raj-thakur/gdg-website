export type UserRoute =
  | "dashboard"
  | "events"
  | "achievements"
  | "certificates"
  | "leaderboard"
  | "profile"
  | "swag"
  | "settings";

export interface UserEvent {
  id: string;
  t: string;
  d: string;
  days: string;
  cat: string[];
  st: "up" | "past";
  ic: string;
  c: string;
  desc: string;
}

export interface UserBadge {
  n: string;
  ic: string;
  c: string;
  cat: "event" | "skill" | "special";
  date?: string;
}

export type LeaderboardRow = [string, number];

export interface UserCert {
  t: string;
  d: string;
}

export interface SwagItem {
  id: string;
  n: string;
  p: number;
}

export interface UserState {
  xp: number;
  redeemed: string[];
  registered: string[];
  notif: boolean;
  compact: boolean;
}

export interface ToastItem {
  id: string;
  msg: string;
}
