export interface LevelDefinition {
  level: number;
  name: string;
  tagline: string;
  minXp: number;
  nextLevelXp: number | null;
}

export const LEVELS: LevelDefinition[] = [
  { level: 1, name: "Curious Spark", tagline: "Explore, Tinker, Begin.", minXp: 0, nextLevelXp: 100 },
  { level: 2, name: "Code Tinkerer", tagline: "Build, Experiment, Iterate.", minXp: 100, nextLevelXp: 250 },
  { level: 3, name: "Stack Builder", tagline: "Ship Projects, Share Knowledge.", minXp: 250, nextLevelXp: 500 },
  { level: 4, name: "Open Contributor", tagline: "Collaborate, Commit, Grow.", minXp: 500, nextLevelXp: 850 },
  { level: 5, name: "Cloud Pathfinder", tagline: "Architect, Scale, Mentor.", minXp: 850, nextLevelXp: 1300 },
  { level: 6, name: "GDG Trailblazer", tagline: "Lead Sessions, Inspire Peers.", minXp: 1300, nextLevelXp: 2000 },
  { level: 7, name: "Campus Legend", tagline: "Peak Mastery Achieved.", minXp: 2000, nextLevelXp: null },
];

export interface ResolvedLevel {
  level: number;
  name: string;
  tagline: string;
  totalXp: number;
  minXp: number;
  nextLevelXp: number | null;
  nextLevel: number | null;
  nextLevelName: string | null;
  xpToNext: number;
  pct: number;
}

export function resolveLevelProgress(totalXp: number): ResolvedLevel {
  const safeXp = Math.max(0, Math.floor(totalXp || 0));
  let current = LEVELS[0];
  let next: LevelDefinition | null = LEVELS[1] ?? null;

  for (let i = 0; i < LEVELS.length; i++) {
    if (safeXp >= LEVELS[i].minXp) {
      current = LEVELS[i];
      next = LEVELS[i + 1] ?? null;
    } else {
      break;
    }
  }

  if (current.nextLevelXp == null || !next) {
    return {
      level: current.level,
      name: current.name,
      tagline: current.tagline,
      totalXp: safeXp,
      minXp: current.minXp,
      nextLevelXp: null,
      nextLevel: null,
      nextLevelName: null,
      xpToNext: 0,
      pct: 1,
    };
  }

  const span = Math.max(1, current.nextLevelXp - current.minXp);
  const gainedInLevel = Math.max(0, safeXp - current.minXp);
  const pct = Math.min(1, Math.max(0, gainedInLevel / span));

  return {
    level: current.level,
    name: current.name,
    tagline: current.tagline,
    totalXp: safeXp,
    minXp: current.minXp,
    nextLevelXp: current.nextLevelXp,
    nextLevel: next.level,
    nextLevelName: next.name,
    xpToNext: Math.max(0, current.nextLevelXp - safeXp),
    pct,
  };
}
