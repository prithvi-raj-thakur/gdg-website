import type { SwagItem, UserBadge, UserCert, UserEvent, UserRoute, UserState } from "./types";

export const TOTAL_SEGS = 50;
export const FILLED_SEGS = 27;
export const DIAL_TICKS = 60;
export const DIAL_TICKS_ON = 33;

export const DEF_USER_STATE: UserState = {
  xp: 1250,
  redeemed: [],
  registered: [],
  notif: true,
  compact: false,
};

export const EVENTS: UserEvent[] = [
  { id: "wdb", t: "Web Development Bootcamp", d: "Nov 30, 2026", days: "In 3 days", cat: ["workshop"], st: "up", ic: "code", c: "blue", desc: "Learn modern web development with React & Next.js." },
  { id: "cpc", t: "Competitive Programming Contest", d: "Dec 5, 2026", days: "In 8 days", cat: ["hack"], st: "up", ic: "trophy", c: "yellow", desc: "Showcase your coding skills." },
  { id: "gcb", t: "Google Cloud Buildathon 2026", d: "Dec 10, 2026", days: "In 13 days", cat: ["hack"], st: "up", ic: "cloud", c: "blue", desc: "Build, innovate and collaborate with Google Cloud technologies." },
  { id: "csj", t: "Cloud Study Jam", d: "Dec 12, 2026", days: "In 15 days", cat: ["workshop"], st: "up", ic: "cloud", c: "green", desc: "Dive into Google Cloud." },
  { id: "dfp", t: "DevFest Preparation Workshop", d: "22 Nov, 2026", days: "", cat: ["workshop"], st: "past", ic: "code", c: "purple", desc: "" },
  { id: "osc", t: "Open Source Contrib Drive", d: "15 Nov, 2026", days: "", cat: [], st: "past", ic: "github", c: "text", desc: "" },
];

export const EV_TITLES: Record<string, string> = {
  up: "More Events",
  past: "Past Events",
  workshop: "Workshops",
  hack: "Hackathons",
};

export const BADGES: UserBadge[] = [
  { n: "Code Warrior", ic: "code", c: "blue", cat: "skill", date: "Earned • 24 Oct, 2026" },
  { n: "Event Regular", ic: "star", c: "yellow", cat: "event", date: "Earned • 15 Oct, 2026" },
  { n: "Community Builder", ic: "users", c: "green", cat: "event", date: "Earned • 10 Oct, 2026" },
  { n: "Hackathon Participant", ic: "bolt", c: "red", cat: "event", date: "Earned • 5 Oct, 2026" },
  { n: "Top Contributor", ic: "trophy", c: "purple", cat: "special", date: "Earned • 1 Oct, 2026" },
  { n: "Google Cloud Learner", ic: "cloud", c: "blue", cat: "skill" },
  { n: "Web Dev Enthusiast", ic: "monitor", c: "purple", cat: "skill" },
  { n: "Tech Explorer", ic: "rocket", c: "blue", cat: "skill" },
  { n: "Open Source Contributor", ic: "github", c: "text", cat: "special" },
  { n: "GDG Champion", ic: "crown", c: "yellow", cat: "special" },
  { n: "Hackathon Winner", ic: "medal", c: "red", cat: "event" },
  { n: "Community Mentor", ic: "users", c: "green", cat: "event" },
];

export const CATN: Record<UserBadge["cat"], string> = {
  event: "Event badge",
  skill: "Skill badge",
  special: "Special",
};

const monthRows: Array<[string, number]> = [
  ["Aarav Mehta", 2850],
  ["You", 2540],
  ["Diya Sharma", 2310],
  ["Rohan Verma", 2120],
  ["Ishaan Gupta", 1980],
  ["Ananya Singh", 1850],
  ["Kunal Malhotra", 1690],
  ["Sneha Kapoor", 1620],
];

const yearRows: Array<[string, number]> = [
  ["Aarav Mehta", 4850],
  ["Diya Sharma", 4620],
  ["Rohan Verma", 4230],
  ["Ishaan Gupta", 3980],
  ["Ananya Singh", 3720],
  ["You", 3540],
  ["Kabir Malhotra", 3320],
  ["Sneha Patel", 3100],
];

export const LB: Record<"month" | "year" | "all", Array<[string, number]>> = {
  month: monthRows,
  year: yearRows,
  all: yearRows.map((r) => [r[0], Math.round((r[1] * 1.35) / 10) * 10]),
};

export const CERTS: UserCert[] = [
  { t: "Google Cloud Workshop 2026", d: "12 Oct, 2026" },
  { t: "Build with Gemini", d: "05 Oct, 2026" },
  { t: "Web Development Bootcamp", d: "20 Sep, 2026" },
];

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
