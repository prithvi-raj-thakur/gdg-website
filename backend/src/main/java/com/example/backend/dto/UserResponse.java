package com.example.backend.dto;

import com.example.backend.domain.AppUser;
import com.example.backend.domain.AuthProvider;
import com.example.backend.domain.UserRole;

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
    String techStack
) {
    public static UserResponse from(AppUser user) {
        String effectiveAvatar = (user.getAvatarData() != null && !user.getAvatarData().isBlank())
            ? user.getAvatarData()
            : user.getAvatarUrl();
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
            user.getTechStack()
        );
    }
}
