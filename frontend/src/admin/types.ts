export type AdminRoute =
  | "overview"
  | "community"
  | "events"
  | "registrations"
  | "gallery"
  | "achievements"
  | "certificates"
  | "rewards"
  | "website"
  | "team"
  | "settings";

export interface AdminEvent {
  id: string;
  t: string;
  sub: string;
  type: string;
  date: string;
  time: string;
  st: "Upcoming" | "Past";
}

export interface Member {
  id: string;
  n: string;
  e: string;
  r: "Admin" | "Moderator" | "Member";
  j: string;
  s: "Active" | "Pending" | "Suspended";
  xp: number;
}

export interface Badge {
  id: string;
  n: string;
  xp: number;
  ic: string;
  c: string;
}

export interface Product {
  id: string;
  n: string;
  xp: number;
  art: string;
}

export interface Redemption {
  id: string;
  who: string;
  item: string;
  ago: string;
  st: "pending" | "approved" | "rejected";
}

export interface Certificate {
  id: string;
  t: string;
  d: string;
}

export interface Template {
  id: string;
  n: string;
  s: string;
}

export interface Activity {
  id: string;
  ic: string;
  c: string;
  t: string;
  ago: string;
  un: boolean;
}

export interface Announcement {
  id: string;
  t: string;
  m: string;
  ago: string;
}

export interface SiteSettings {
  hero: boolean;
  events: boolean;
  board: boolean;
  team: boolean;
  gallery: boolean;
  ann: boolean;
  [key: string]: boolean;
}

export interface PlatformSettings {
  reg: boolean;
  pub: boolean;
  lb: boolean;
  rew: boolean;
  n_email: boolean;
  n_push: boolean;
  n_digest: boolean;
  n_reg: boolean;
  i_cal: boolean;
  i_gh: boolean;
  i_slack: boolean;
  [key: string]: boolean;
}

export type PermissionsMap = Record<string, [number, number, number]>;

export interface AdminState {
  events: AdminEvent[];
  members: Member[];
  badges: Badge[];
  products: Product[];
  reds: Redemption[];
  certs: Certificate[];
  tpls: Template[];
  acts: Activity[];
  ann: Announcement[];
  site: SiteSettings;
  set: PlatformSettings;
  perms: PermissionsMap;
  range: "month" | "year" | "lifetime";
  compact: boolean;
  read: boolean;
}

export type RegistrationRow = [string, string, string, "Registered" | "Attended" | "NoShow"];

export interface GalleryUpload {
  name: string;
  src: string;
}

export interface ToastItem {
  id: string;
  msg: string;
}

export interface MenuItemEntry {
  l: string;
  ic?: string;
  sel?: boolean;
  danger?: boolean;
  hr?: boolean;
  fn: () => void;
}

import type { CoreTeamRequestItem } from "@/lib/auth";

export interface NotificationMenuPanel {
  kind: "panel";
  unread: boolean;
  acts: Activity[];
  pendingCoreRequests?: CoreTeamRequestItem[];
  onApproveCoreRequest?: (userId: string) => void;
  onRejectCoreRequest?: (userId: string) => void;
  onMarkRead: () => void;
}

export interface ListMenuPanel {
  kind: "list";
  items: MenuItemEntry[];
  emptyText?: string;
}

export interface MenuState {
  anchor: HTMLElement | null;
  left: number;
  top: number;
  origin: string;
  width?: number;
  cls?: string;
  content: ListMenuPanel | NotificationMenuPanel;
}

export interface ModalField {
  id: string;
  label: string;
  type?: "text" | "email" | "number" | "date" | "time" | "select" | "textarea";
  req?: boolean;
  half?: boolean;
  value?: string | number;
  ph?: string;
  options?: Array<[string, string]>;
}

export interface ModalConfig {
  title: string;
  sub?: string;
  submit?: string;
  noCancel?: boolean;
  previewArt?: string;
  fields?: ModalField[];
  onSubmit?: (vals: Record<string, string>) => boolean | void;
}
