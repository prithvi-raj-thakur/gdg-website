export type TechCategory =
  | "Programming Languages"
  | "Frontend Development"
  | "Backend Development"
  | "Mobile Development"
  | "Databases"
  | "AI & Data Science"
  | "DevOps & Cloud"
  | "Other Technologies";

export interface TechItem {
  id: string;
  name: string;
  category: TechCategory;
  color: string;
  mark: string;
  popular?: boolean;
  aliases?: string[];
}

export const MAX_TECH_STACK = 8;

export const TECH_CATEGORIES: Array<{
  key: TechCategory;
  shortLabel: string;
}> = [
  { key: "Programming Languages", shortLabel: "Languages" },
  { key: "Frontend Development", shortLabel: "Frontend" },
  { key: "Backend Development", shortLabel: "Backend" },
  { key: "Mobile Development", shortLabel: "Mobile" },
  { key: "Databases", shortLabel: "Databases" },
  { key: "AI & Data Science", shortLabel: "AI & ML" },
  { key: "DevOps & Cloud", shortLabel: "Cloud" },
  { key: "Other Technologies", shortLabel: "Other" },
];

export const TECH_STACK_DATABASE: TechItem[] = [
  // Programming Languages (16)
  { id: "c", name: "C", category: "Programming Languages", color: "#5C8DBC", mark: "C" },
  { id: "cpp", name: "C++", category: "Programming Languages", color: "#4D82C8", mark: "C++", aliases: ["cpp", "cplusplus"] },
  { id: "java", name: "Java", category: "Programming Languages", color: "#ED8B00", mark: "Jv", aliases: ["jvm"] },
  { id: "python", name: "Python", category: "Programming Languages", color: "#3776AB", mark: "Py", popular: true, aliases: ["py"] },
  { id: "javascript", name: "JavaScript", category: "Programming Languages", color: "#EAB308", mark: "JS", popular: true, aliases: ["js", "ecmascript"] },
  { id: "typescript", name: "TypeScript", category: "Programming Languages", color: "#3178C6", mark: "TS", popular: true, aliases: ["ts"] },
  { id: "csharp", name: "C#", category: "Programming Languages", color: "#8B5CF6", mark: "C#", aliases: ["csharp", "dotnet"] },
  { id: "php", name: "PHP", category: "Programming Languages", color: "#777BB4", mark: "PHP" },
  { id: "go", name: "Go", category: "Programming Languages", color: "#00ADD8", mark: "Go", aliases: ["golang"] },
  { id: "rust", name: "Rust", category: "Programming Languages", color: "#EA580C", mark: "Rs" },
  { id: "kotlin", name: "Kotlin", category: "Programming Languages", color: "#7F52FF", mark: "Kt" },
  { id: "swift", name: "Swift", category: "Programming Languages", color: "#F05138", mark: "Sw" },
  { id: "dart", name: "Dart", category: "Programming Languages", color: "#0175C2", mark: "Dt" },
  { id: "ruby", name: "Ruby", category: "Programming Languages", color: "#CC342D", mark: "Rb" },
  { id: "r", name: "R", category: "Programming Languages", color: "#276DC3", mark: "R", aliases: ["rlang"] },
  { id: "sql", name: "SQL", category: "Programming Languages", color: "#38BDF8", mark: "SQL" },

  // Frontend Development (10)
  { id: "html", name: "HTML", category: "Frontend Development", color: "#E34F26", mark: "5", aliases: ["html5"] },
  { id: "css", name: "CSS", category: "Frontend Development", color: "#2965F1", mark: "3", aliases: ["css3"] },
  { id: "react", name: "React", category: "Frontend Development", color: "#38BDF8", mark: "Re", popular: true, aliases: ["reactjs", "react.js"] },
  { id: "nextjs", name: "Next.js", category: "Frontend Development", color: "#64748B", mark: "N", popular: true, aliases: ["next", "nextjs"] },
  { id: "angular", name: "Angular", category: "Frontend Development", color: "#DD0031", mark: "Ng" },
  { id: "vuejs", name: "Vue.js", category: "Frontend Development", color: "#42B883", mark: "V", aliases: ["vue", "vuejs"] },
  { id: "svelte", name: "Svelte", category: "Frontend Development", color: "#FF3E00", mark: "Sv", aliases: ["sveltekit"] },
  { id: "tailwind", name: "Tailwind CSS", category: "Frontend Development", color: "#06B6D4", mark: "Tw", popular: true, aliases: ["tailwind", "tailwindcss"] },
  { id: "bootstrap", name: "Bootstrap", category: "Frontend Development", color: "#7952B3", mark: "B" },
  { id: "sass", name: "Sass", category: "Frontend Development", color: "#CC6699", mark: "Ss", aliases: ["scss"] },

  // Backend Development (8)
  { id: "nodejs", name: "Node.js", category: "Backend Development", color: "#5FA04E", mark: "Nd", popular: true, aliases: ["node", "nodejs"] },
  { id: "expressjs", name: "Express.js", category: "Backend Development", color: "#64748B", mark: "Ex", aliases: ["express", "expressjs"] },
  { id: "django", name: "Django", category: "Backend Development", color: "#10B981", mark: "Dj" },
  { id: "flask", name: "Flask", category: "Backend Development", color: "#64748B", mark: "Fl" },
  { id: "fastapi", name: "FastAPI", category: "Backend Development", color: "#059669", mark: "FA" },
  { id: "springboot", name: "Spring Boot", category: "Backend Development", color: "#6DB33F", mark: "SB", aliases: ["spring"] },
  { id: "laravel", name: "Laravel", category: "Backend Development", color: "#FF2D20", mark: "Lv" },
  { id: "nestjs", name: "NestJS", category: "Backend Development", color: "#E0234E", mark: "Ns", aliases: ["nest"] },

  // Mobile Development (5)
  { id: "flutter", name: "Flutter", category: "Mobile Development", color: "#027DFD", mark: "Fl" },
  { id: "react-native", name: "React Native", category: "Mobile Development", color: "#38BDF8", mark: "RN", aliases: ["rn", "reactnative"] },
  { id: "android-dev", name: "Android Development", category: "Mobile Development", color: "#3DDC84", mark: "An", aliases: ["android"] },
  { id: "ios-dev", name: "iOS Development", category: "Mobile Development", color: "#3B82F6", mark: "iOS", aliases: ["ios", "xcode"] },
  { id: "jetpack-compose", name: "Jetpack Compose", category: "Mobile Development", color: "#4285F4", mark: "JC", aliases: ["compose"] },

  // Databases (7)
  { id: "mysql", name: "MySQL", category: "Databases", color: "#00758F", mark: "My" },
  { id: "postgresql", name: "PostgreSQL", category: "Databases", color: "#336791", mark: "Pg", aliases: ["postgres", "psql"] },
  { id: "mongodb", name: "MongoDB", category: "Databases", color: "#47A248", mark: "Mg", popular: true, aliases: ["mongo"] },
  { id: "firebase", name: "Firebase", category: "Databases", color: "#F59E0B", mark: "Fb", aliases: ["firestore"] },
  { id: "sqlite", name: "SQLite", category: "Databases", color: "#0F80CC", mark: "SL" },
  { id: "redis", name: "Redis", category: "Databases", color: "#DC382D", mark: "Rd" },
  { id: "supabase", name: "Supabase", category: "Databases", color: "#3ECF8E", mark: "Sb" },

  // AI & Data Science (8)
  { id: "numpy", name: "NumPy", category: "AI & Data Science", color: "#4DABCF", mark: "Np" },
  { id: "pandas", name: "Pandas", category: "AI & Data Science", color: "#6366F1", mark: "Pd" },
  { id: "matplotlib", name: "Matplotlib", category: "AI & Data Science", color: "#11557C", mark: "Mp" },
  { id: "tensorflow", name: "TensorFlow", category: "AI & Data Science", color: "#FF6F00", mark: "TF", aliases: ["tf"] },
  { id: "pytorch", name: "PyTorch", category: "AI & Data Science", color: "#EE4C2C", mark: "PT" },
  { id: "scikit-learn", name: "Scikit-learn", category: "AI & Data Science", color: "#F7931E", mark: "Sk", aliases: ["sklearn", "scikit"] },
  { id: "opencv", name: "OpenCV", category: "AI & Data Science", color: "#5C3EE8", mark: "CV", aliases: ["cv2"] },
  { id: "keras", name: "Keras", category: "AI & Data Science", color: "#D00000", mark: "Ke" },

  // DevOps & Cloud (10)
  { id: "docker", name: "Docker", category: "DevOps & Cloud", color: "#2496ED", mark: "Dk", popular: true },
  { id: "kubernetes", name: "Kubernetes", category: "DevOps & Cloud", color: "#326CE5", mark: "K8s", aliases: ["k8s", "kube"] },
  { id: "aws", name: "AWS", category: "DevOps & Cloud", color: "#F59E0B", mark: "AWS", aliases: ["amazon web services"] },
  { id: "google-cloud", name: "Google Cloud", category: "DevOps & Cloud", color: "#4285F4", mark: "GCP", aliases: ["gcp"] },
  { id: "microsoft-azure", name: "Microsoft Azure", category: "DevOps & Cloud", color: "#0078D4", mark: "Az", aliases: ["azure"] },
  { id: "git", name: "Git", category: "DevOps & Cloud", color: "#F05032", mark: "Git", popular: true },
  { id: "github", name: "GitHub", category: "DevOps & Cloud", color: "#64748B", mark: "GH" },
  { id: "gitlab", name: "GitLab", category: "DevOps & Cloud", color: "#FC6D26", mark: "GL" },
  { id: "jenkins", name: "Jenkins", category: "DevOps & Cloud", color: "#D24939", mark: "Jk" },
  { id: "linux", name: "Linux", category: "DevOps & Cloud", color: "#EAB308", mark: "Lx", aliases: ["ubuntu", "bash"] },

  // Other Technologies (7)
  { id: "graphql", name: "GraphQL", category: "Other Technologies", color: "#E10098", mark: "GQL", aliases: ["gql"] },
  { id: "rest-api", name: "REST API", category: "Other Technologies", color: "#2A62F0", mark: "API", aliases: ["rest", "restful"] },
  { id: "websocket", name: "WebSocket", category: "Other Technologies", color: "#14B8A6", mark: "WS", aliases: ["websockets", "ws"] },
  { id: "figma", name: "Figma", category: "Other Technologies", color: "#A259FF", mark: "Fg" },
  { id: "solidity", name: "Solidity", category: "Other Technologies", color: "#6366F1", mark: "Sol", aliases: ["web3", "smart contracts"] },
  { id: "unity", name: "Unity", category: "Other Technologies", color: "#64748B", mark: "Un", aliases: ["unity3d"] },
  { id: "unreal-engine", name: "Unreal Engine", category: "Other Technologies", color: "#3B82F6", mark: "UE", aliases: ["unreal", "ue5"] },
];

export const POPULAR_TECH_ITEMS: TechItem[] = TECH_STACK_DATABASE.filter((t) => t.popular);

const TECH_BY_LOWER = new Map<string, TechItem>(
  TECH_STACK_DATABASE.map((item) => [item.name.toLowerCase(), item])
);

export function findTechMeta(name: string): TechItem | undefined {
  return TECH_BY_LOWER.get(name.trim().toLowerCase());
}

export function resolveCanonicalTechName(raw: string): string {
  const cleaned = raw.trim().replace(/\s+/g, " ");
  if (!cleaned) return "";
  const exact = TECH_BY_LOWER.get(cleaned.toLowerCase());
  if (exact) return exact.name;
  const byAlias = TECH_STACK_DATABASE.find((t) =>
    t.aliases?.some((a) => a.toLowerCase() === cleaned.toLowerCase())
  );
  return byAlias ? byAlias.name : cleaned;
}

export function searchTechnologies(
  query: string,
  mode: TechCategory | "popular" | "all" = "all"
): TechItem[] {
  const q = query.trim().toLowerCase();
  if (!q && mode === "popular") {
    return POPULAR_TECH_ITEMS;
  }
  if (!q && mode !== "all") {
    return TECH_STACK_DATABASE.filter((item) => item.category === mode);
  }
  if (!q) {
    return TECH_STACK_DATABASE;
  }

  return TECH_STACK_DATABASE.filter((item) => {
    if (item.name.toLowerCase().includes(q)) return true;
    if (item.category.toLowerCase().includes(q)) return true;
    return item.aliases?.some((alias) => alias.toLowerCase().includes(q)) ?? false;
  }).sort((a, b) => {
    const aStarts = a.name.toLowerCase().startsWith(q) ? 0 : 1;
    const bStarts = b.name.toLowerCase().startsWith(q) ? 0 : 1;
    if (aStarts !== bStarts) return aStarts - bStarts;
    return a.name.localeCompare(b.name);
  });
}
