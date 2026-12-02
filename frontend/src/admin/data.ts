import type { AdminRoute, AdminState, RegistrationRow } from "./types";

export const HUES = ["blue", "red", "green", "yellow", "purple"] as const;

export const GRAD: Array<[string, string]> = [
  ["#4285f4", "#1a3a8a"],
  ["#34a853", "#0c3d1f"],
  ["#fbbc04", "#7a5200"],
  ["#ea4335", "#6a1510"],
  ["#7c3aed", "#2a1060"],
];

export const DEF: AdminState = {
  events: [
    { id: "e1", t: "Build with Gemini", sub: "Workshop & Hands-on Session", type: "Tech Workshop", date: "Nov 29, 2026", time: "4:00 PM", st: "Upcoming" },
    { id: "e5", t: "Web Development Bootcamp", sub: "Learn modern web development with React & Next.js.", type: "Workshop", date: "Nov 30, 2026", time: "10:00 AM", st: "Upcoming" },
    { id: "e6", t: "Competitive Programming Contest", sub: "Showcase your coding skills.", type: "Competition", date: "Dec 5, 2026", time: "3:00 PM", st: "Upcoming" },
    { id: "e7", t: "Google Cloud Buildathon 2026", sub: "Build, innovate and collaborate with Google Cloud.", type: "Competition", date: "Dec 10, 2026", time: "9:00 AM", st: "Upcoming" },
    { id: "e2", t: "Hackathon 2026", sub: "Code. Build. Innovate.", type: "Competition", date: "Dec 12, 2026", time: "9:00 AM", st: "Upcoming" },
    { id: "e4", t: "Cloud Study Jam", sub: "Workshop", type: "Workshop", date: "Dec 12, 2026", time: "5:00 PM", st: "Upcoming" },
    { id: "e3", t: "Tech Talk: The Future of AI", sub: "Expert Session", type: "Expert Session", date: "Dec 20, 2026", time: "6:00 PM", st: "Upcoming" },
    { id: "e8", t: "DevFest Preparation Workshop", sub: "Workshop", type: "Workshop", date: "Nov 22, 2026", time: "11:00 AM", st: "Past" },
    { id: "e9", t: "Open Source Contrib Drive", sub: "Community Drive", type: "Community", date: "Nov 15, 2026", time: "2:00 PM", st: "Past" },
  ],
  members: [
    { id: "m1", n: "Prithvi Raj Thakur", e: "prithvi@nsec.ac.in", r: "Admin", j: "Nov 12, 2026", s: "Active", xp: 1250 },
    { id: "m2", n: "Diya Sharma", e: "diya@nsec.ac.in", r: "Member", j: "Nov 10, 2026", s: "Active", xp: 2840 },
    { id: "m3", n: "Rohan Verma", e: "rohan@nsec.ac.in", r: "Member", j: "Nov 8, 2026", s: "Active", xp: 2120 },
    { id: "m4", n: "Aarav Mehta", e: "aarav@nsec.ac.in", r: "Member", j: "Nov 5, 2026", s: "Active", xp: 3250 },
    { id: "m5", n: "Ishaan Gupta", e: "ishaan@nsec.ac.in", r: "Member", j: "Nov 3, 2026", s: "Active", xp: 1980 },
    { id: "m6", n: "Ananya Singh", e: "ananya@nsec.ac.in", r: "Member", j: "Nov 1, 2026", s: "Active", xp: 1850 },
    { id: "m7", n: "Kunal Malhotra", e: "kunal@nsec.ac.in", r: "Member", j: "Oct 28, 2026", s: "Active", xp: 1690 },
    { id: "m8", n: "Sneha Kapoor", e: "sneha@nsec.ac.in", r: "Member", j: "Oct 25, 2026", s: "Active", xp: 1620 },
  ],
  badges: [
    { id: "b1", n: "Code Warrior", xp: 1000, ic: "code", c: "blue" },
    { id: "b2", n: "Event Regular", xp: 500, ic: "star", c: "yellow" },
    { id: "b3", n: "Community Builder", xp: 1000, ic: "users", c: "green" },
    { id: "b4", n: "Hackathon Participant", xp: 1500, ic: "bolt", c: "red" },
    { id: "b5", n: "Top Contributor", xp: 2000, ic: "trophy", c: "purple" },
    { id: "b6", n: "Tech Explorer", xp: 800, ic: "rocket", c: "blue" },
  ],
  products: [
    { id: "p1", n: "GDG Hoodie", xp: 1500, art: "hoodie" },
    { id: "p2", n: "GDG Tote Bag", xp: 750, art: "tote" },
    { id: "p3", n: "GDG T-Shirt", xp: 1000, art: "tee" },
    { id: "p4", n: "GDG Sticker Pack", xp: 300, art: "stickers" },
  ],
  reds: [
    { id: "r1", who: "Aarav Mehta", item: "GDG Hoodie", ago: "2h ago", st: "pending" },
    { id: "r2", who: "Diya Sharma", item: "GDG T-Shirt", ago: "5h ago", st: "pending" },
    { id: "r3", who: "Rohan Verma", item: "GDG Tote Bag", ago: "5h ago", st: "pending" },
  ],
  certs: [
    { id: "c1", t: "Hackathon 2026", d: "Nov 15, 2026" },
    { id: "c2", t: "Cloud Study Jam", d: "Dec 12, 2026" },
    { id: "c3", t: "Build with Gemini", d: "Nov 29, 2026" },
    { id: "c4", t: "GDG Workshop Certificate", d: "Nov 10, 2026" },
    { id: "c5", t: "Hackathon Participation", d: "Oct 25, 2026" },
    { id: "c6", t: "Event Volunteer Certificate", d: "Oct 12, 2026" },
  ],
  tpls: [{ id: "t1", n: "Certificate of Participation", s: "Default template" }],
  acts: [
    { id: "a1", ic: "cal", c: "ind", t: "New event registered for Build with Gemini", ago: "2m ago", un: true },
    { id: "a2", ic: "cert", c: "green", t: "Certificate issued to Ishaan Gupta", ago: "5m ago", un: true },
    { id: "a3", ic: "star", c: "yellow", t: "Badge awarded: Code Warrior to You", ago: "10m ago", un: true },
    { id: "a4", ic: "users", c: "blue", t: "New member joined • Aarav Mehta", ago: "12m ago", un: false },
  ],
  ann: [],
  site: { hero: true, events: true, board: true, team: true, gallery: false, ann: true },
  set: {
    reg: true,
    pub: true,
    lb: true,
    rew: true,
    n_email: true,
    n_push: true,
    n_digest: false,
    n_reg: true,
    i_cal: true,
    i_gh: true,
    i_slack: false,
  },
  perms: {
    "Create & edit events": [1, 1, 0],
    "Issue certificates": [1, 1, 0],
    "Award badges & XP": [1, 1, 0],
    "Manage rewards & store": [1, 0, 0],
    "Manage team & roles": [1, 0, 0],
  },
  range: 30,
  compact: false,
  read: false,
};

export const REGS: RegistrationRow[] = [
  ["Aarav Mehta", "Build with Gemini", "Nov 20, 2026", "Registered"],
  ["Diya Sharma", "Build with Gemini", "Nov 21, 2026", "Registered"],
  ["Rohan Verma", "Hackathon 2026", "Nov 22, 2026", "Registered"],
  ["Prithvi Raj Thakur", "Cloud Study Jam", "Nov 24, 2026", "Registered"],
  ["Ishaan Gupta", "DevFest Preparation Workshop", "Nov 18, 2026", "Attended"],
  ["Ananya Singh", "DevFest Preparation Workshop", "Nov 19, 2026", "Attended"],
  ["Sneha Kapoor", "Open Source Contrib Drive", "Nov 11, 2026", "Attended"],
  ["Kunal Malhotra", "Open Source Contrib Drive", "Nov 10, 2026", "NoShow"],
];

export const RANGES: Record<7 | 30 | 90, [string, number]> = {
  7: ["Last 7 Days", 0.3],
  30: ["Last 30 Days", 1],
  90: ["Last 90 Days", 2.4],
};

export const GROWTH: Record<"year" | "last", number[]> = {
  year: [2600, 4500, 4200, 6200, 4900, 6100, 7400],
  last: [1800, 3100, 3600, 4300, 4700, 5200, 5600],
};

export const GL: Record<"year" | "last", string> = {
  year: "This Year",
  last: "Last Year",
};

export const DON: Record<"month" | "last", { att: number; reg: number; no: number; l: string }> = {
  month: { att: 6240, reg: 8000, no: 1760, l: "This Month" },
  last: { att: 5625, reg: 7500, no: 1875, l: "Last Month" },
};

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul"];

export const ROUTES: Record<AdminRoute, string> = {
  overview: "Overview",
  community: "Community",
  events: "Events",
  registrations: "Registrations",
  gallery: "Gallery",
  achievements: "Achievements",
  certificates: "Certificates",
  rewards: "Rewards & Store",
  website: "Website Management",
  team: "Team Management",
  settings: "Settings",
};

export const NAV_SECTIONS: Array<[string, Array<[AdminRoute, string, string]>]> = [
  ["Overview", [["overview", "Overview", "home"]]],
  [
    "Community",
    [
      ["community", "Community", "users"],
      ["events", "Events", "cal"],
      ["registrations", "Registrations", "reg"],
      ["gallery", "Gallery", "img"],
    ],
  ],
  [
    "Engagement",
    [
      ["achievements", "Achievements", "trophy"],
      ["certificates", "Certificates", "cert"],
      ["rewards", "Rewards & Store", "gift"],
    ],
  ],
  [
    "System",
    [
      ["website", "Website Management", "globe"],
      ["team", "Team Management", "team"],
      ["settings", "Settings", "gear"],
    ],
  ],
];

export const ICONS: Array<[string, string]> = [
  ["code", "Code"],
  ["star", "Star"],
  ["users", "Community"],
  ["bolt", "Bolt"],
  ["trophy", "Trophy"],
  ["rocket", "Rocket"],
];

export const EV_TYPES: Array<[string, string]> = [
  ["Workshop", "Workshop"],
  ["Tech Workshop", "Tech Workshop"],
  ["Competition", "Competition"],
  ["Expert Session", "Expert Session"],
  ["Community", "Community"],
];

export const SITE_SECTIONS: Array<[string, string, string]> = [
  ["hero", "Hero banner", "Headline and call-to-action on the home page"],
  ["events", "Upcoming events", "Show the next events to visitors"],
  ["board", "Leaderboard", "Public top contributors"],
  ["team", "Team", "Show organisers and leads"],
  ["gallery", "Gallery", "Photos from past events"],
  ["ann", "Announcements", "Latest announcements strip"],
];

export const ATT_BARS: Array<[string, number, number]> = [
  ["Jan", 44, 58],
  ["Feb", 58, 64],
  ["Mar", 52, 61],
  ["Apr", 74, 70],
  ["May", 92, 72],
];

export const MINI_BARS_DATA: Array<[number, string]> = [
  [44, "58%"],
  [58, "64%"],
  [52, "61%"],
  [74, "70%"],
  [92, "72%"],
];
