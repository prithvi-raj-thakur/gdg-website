import type { BuilderItem, CoreRoute, EventDraft, WizardStepMeta } from "./types";

export const CORE_EVENTS_STORAGE_KEY = "gdg-core-events";

export const ROUTES: Record<CoreRoute, string> = {
  overview: "Overview",
  events: "Chapter Events",
  badges: "Badges",
  leaderboard: "Leaderboard",
  profile: "Core Team Profile",
};

export const NAV_ITEMS: Array<{
  section: string;
  items: Array<[CoreRoute, string, string]>;
}> = [
  {
    section: "Core Workspace",
    items: [
      ["overview", "Overview", "home"],
      ["events", "Chapter Events", "cal"],
      ["badges", "Badges", "star"],
      ["leaderboard", "Leaderboard", "trophy"],
    ],
  },
  {
    section: "Account",
    items: [["profile", "Core Team Profile", "user"]],
  },
];

export const BUILDERS: BuilderItem[] = [
  { n: "krishnendu mandal", xp: 45, lv: 1, levelName: "Curious Spark" },
  { n: "Algo Rhythm", xp: 0, lv: 1, levelName: "Curious Spark" },
  { n: "jadu", xp: 0, lv: 1, levelName: "Curious Spark" },
  { n: "Prithvi Raj Thakur", xp: 0, lv: 1, levelName: "Curious Spark" },
];

export const PRESETS: string[] = [
  "https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=900&q=70",
  "https://images.unsplash.com/photo-1515187029135-18ee286d815b?auto=format&fit=crop&w=900&q=70",
  "https://images.unsplash.com/photo-1531482615713-2afd69097998?auto=format&fit=crop&w=900&q=70",
  "https://images.unsplash.com/photo-1517694712202-14dd9538aa97?auto=format&fit=crop&w=900&q=70",
];

export const SUGS: string[] = [
  "Hands-on live coding",
  "Certificate for attendees",
  "Free swag for top participants",
  "Q&A with the speaker",
  "Networking with the core team",
  "Bring your own laptop",
];

export const MONTHS: string[] = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

export const GRADS: Array<[string, string]> = [
  ["#4285f4", "#1a3a8a"],
  ["#34a853", "#0c3d1f"],
  ["#fbbc04", "#7a5200"],
  ["#ea4335", "#6a1510"],
  ["#7c3aed", "#2a1060"],
];

export const HUES = ["blue", "red", "green", "yellow", "purple"] as const;

export const WIZ_STEPS: WizardStepMeta[] = [
  { n: "Basics", s: "Image, name, description", ic: "img" },
  { n: "Schedule", s: "Date, time, mode, venue", ic: "cal" },
  { n: "Key points", s: "What attendees get", ic: "list" },
  { n: "Speaker & XP", s: "Speaker and rewards", ic: "mic" },
  { n: "Review", s: "Check and publish", ic: "rocket" },
];

export const WIZ_HINTS: string[] = [
  "Add a cover and a catchy name",
  "Pick a date and how people join",
  "List what attendees will take away",
  "Set the speaker and XP reward",
  "Everything looks good? Launch it!",
];

export const EVENT_CATEGORIES = [
  { value: "Hackathon", label: "Hackathon", sub: "Build sprint or competition", icon: "bolt", color: "ind" },
  { value: "Seminar", label: "Seminar", sub: "Talk or panel session", icon: "mic", color: "blue" },
  { value: "Workshop", label: "Workshop", sub: "Hands-on learning lab", icon: "layers", color: "green" },
  { value: "Challenges", label: "Challenges", sub: "Tasks or coding challenges", icon: "flag", color: "yellow" },
] as const;

export const XP_PRESETS = [10, 25, 50, 75, 100] as const;

export function createBlankDraft(): EventDraft {
  return {
    img: "",
    name: "",
    category: "Workshop",
    desc: "",
    googleFormUrl: "",
    registrationDeadline: "",
    participantLimit: "",
    date: "",
    time: "",
    dur: "1 hour",
    mode: "Offline",
    venue: "",
    points: [],
    spk: "",
    role: "",
    speakers: [{ name: "", role: "" }],
    xp: 50,
  };
}
