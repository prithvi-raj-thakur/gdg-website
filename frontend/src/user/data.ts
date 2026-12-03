import type { SwagItem, UserRoute, UserState } from "./types";

export const TOTAL_SEGS = 50;
export const DIAL_TICKS = 60;

export const DEF_USER_STATE: UserState = {
  xp: 0,
  redeemed: [],
  registered: [],
  notif: false,
  compact: false,
};

export const EV_TITLES: Record<string, string> = {
  up: "Upcoming Events",
  past: "Past Events",
  hackathon: "Hackathons",
  seminar: "Seminars",
  workshop: "Workshops",
  challenges: "Challenges",
};

export const CATN: Record<"event" | "skill" | "special", string> = {
  event: "Event badge",
  skill: "Skill badge",
  special: "Special",
};

export const SWAG: SwagItem[] = [
  { id: "hoodie", n: "GDG Hoodie", p: 1000 },
  { id: "bottle", n: "GDG Bottle", p: 500 },
  { id: "tote", n: "GDG Tote Bag", p: 750 },
  { id: "stickers", n: "Sticker Pack", p: 250 },
];

export const ROUTES: Record<UserRoute, string> = {
  dashboard: "Search events, achievements, or anything…",
  events: "Search events, workshops, or anything…",
  achievements: "Search achievements, badges, or anything…",
  certificates: "Search certificates or anything…",
  leaderboard: "Search members, events, or anything…",
  profile: "Search your profile, projects, or anything…",
  swag: "Search swag, merch, or anything…",
  settings: "Search settings or anything…",
};

export const TITLES: Record<UserRoute, string> = {
  dashboard: "Dashboard",
  events: "Events",
  achievements: "Achievements",
  certificates: "Certificates",
  leaderboard: "Leaderboard",
  profile: "Developer Profile",
  swag: "Redeem Swag",
  settings: "Settings",
};

export const NAV_SECTIONS: Array<[string, Array<[UserRoute, string, string]>]> = [
  ["Overview", [["dashboard", "Dashboard", "home"]]],
  [
    "Community",
    [
      ["events", "Events", "cal"],
      ["leaderboard", "Leaderboard", "bars"],
    ],
  ],
  [
    "Growth",
    [
      ["achievements", "Achievements", "trophy"],
      ["certificates", "Certificates", "cert"],
      ["swag", "Redeem Swag", "gift"],
    ],
  ],
  [
    "Account",
    [
      ["profile", "Profile", "user"],
      ["settings", "Settings", "gear"],
    ],
  ],
];
