package com.example.backend.service;

import java.util.List;

/**
 * Defines the 7-tier XP level progression system and resolves level metadata for any XP total.
 */
public final class LevelCatalog {

    public record LevelDefinition(
        int level,
        String name,
        String tagline,
        int minXp,
        Integer nextLevelXp
    ) {}

    public record LevelProgress(
        int level,
        String name,
        String tagline,
        int totalXp,
        int minXp,
        Integer nextLevelXp,
        Integer nextLevel,
        String nextLevelName
    ) {}

    public static final List<LevelDefinition> LEVELS = List.of(
        new LevelDefinition(1, "Curious Spark", "Explore, Tinker, Begin.", 0, 100),
        new LevelDefinition(2, "Code Tinkerer", "Build, Experiment, Iterate.", 100, 250),
        new LevelDefinition(3, "Stack Builder", "Ship Projects, Share Knowledge.", 250, 500),
        new LevelDefinition(4, "Open Contributor", "Collaborate, Commit, Grow.", 500, 850),
        new LevelDefinition(5, "Cloud Pathfinder", "Architect, Scale, Mentor.", 850, 1300),
        new LevelDefinition(6, "GDG Trailblazer", "Lead Sessions, Inspire Peers.", 1300, 2000),
        new LevelDefinition(7, "Campus Legend", "Peak Mastery Achieved.", 2000, null)
    );

    private LevelCatalog() {}

    /**
     * Resolves the current level and next-level milestone for the given XP balance.
     */
    public static LevelProgress resolve(int totalXp) {
        int safeXp = Math.max(0, totalXp);
        LevelDefinition current = LEVELS.get(0);
        LevelDefinition next = LEVELS.size() > 1 ? LEVELS.get(1) : null;

        for (int i = 0; i < LEVELS.size(); i++) {
            LevelDefinition candidate = LEVELS.get(i);
            if (safeXp >= candidate.minXp()) {
                current = candidate;
                next = (i + 1 < LEVELS.size()) ? LEVELS.get(i + 1) : null;
            } else {
                break;
            }
        }

        return new LevelProgress(
            current.level(),
            current.name(),
            current.tagline(),
            safeXp,
            current.minXp(),
            current.nextLevelXp(),
            next != null ? next.level() : null,
            next != null ? next.name() : null
        );
    }
}
