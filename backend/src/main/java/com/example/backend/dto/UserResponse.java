package com.example.backend.dto;

import com.example.backend.domain.AppUser;
import com.example.backend.domain.AuthProvider;
import com.example.backend.domain.CoreTeamStatus;
import com.example.backend.domain.UserRole;
import com.example.backend.service.LevelCatalog;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

import java.util.List;
import java.util.UUID;

public record UserResponse(
    UUID id,
    String fullName,
    String email,
    UserRole role,
    AuthProvider authProvider,
    String department,
    String collegeYear,
    String avatarUrl,
    boolean emailVerified,
    String headline,
    String bio,
    String githubUrl,
    String linkedinUrl,
    String instagramUrl,
    String youtubeUrl,
    String websiteUrl,
    String techStack,
    List<FeaturedProjectDto> featuredProjects,
    boolean githubConnected,
    String githubUsername,
    Integer githubRepos,
    Integer githubCommits,
    Integer githubContributions,
    int totalXp,
    int level,
    String levelName,
    String levelTagline,
    int levelMinXp,
    Integer nextLevelXp,
    Integer nextLevel,
    String nextLevelName,
    long eventsAttendedCount,
    long badgesCount,
    String coreTeamDomain,
    CoreTeamStatus coreTeamStatus
) {
    private static final ObjectMapper MAPPER = new ObjectMapper();

    public static UserResponse from(AppUser user) {
        return from(user, 0L, 0L);
    }

    public static UserResponse from(AppUser user, long eventsAttendedCount, long badgesCount) {
        String effectiveAvatar = (user.getAvatarData() != null && !user.getAvatarData().isBlank())
            ? user.getAvatarData()
            : user.getAvatarUrl();
        boolean githubConnected = user.getGithubUsername() != null && !user.getGithubUsername().isBlank();
        LevelCatalog.LevelProgress progress = LevelCatalog.resolve(user.getTotalXp());
        return new UserResponse(
            user.getId(),
            user.getFullName(),
            user.getEmail(),
            user.getRole(),
            user.getAuthProvider(),
            user.getDepartment(),
            user.getCollegeYear(),
            effectiveAvatar,
            user.isEmailVerified(),
            user.getHeadline(),
            user.getBio(),
            user.getGithubUrl(),
            user.getLinkedinUrl(),
            user.getInstagramUrl(),
            user.getYoutubeUrl(),
            user.getWebsiteUrl(),
            user.getTechStack(),
            parseProjects(user.getFeaturedProjects()),
            githubConnected,
            user.getGithubUsername(),
            user.getGithubRepos(),
            user.getGithubCommits(),
            user.getGithubContributions(),
            progress.totalXp(),
            progress.level(),
            progress.name(),
            progress.tagline(),
            progress.minXp(),
            progress.nextLevelXp(),
            progress.nextLevel(),
            progress.nextLevelName(),
            eventsAttendedCount,
            badgesCount,
            user.getCoreTeamDomain(),
            user.getCoreTeamStatus()
        );
    }

    private static List<FeaturedProjectDto> parseProjects(String rawJson) {
        if (rawJson == null || rawJson.isBlank()) {
            return List.of();
        }
        try {
            List<FeaturedProjectDto> parsed = MAPPER.readValue(rawJson, new TypeReference<>() {});
            return parsed != null ? parsed : List.of();
        } catch (Exception ex) {
            return List.of();
        }
    }
}
