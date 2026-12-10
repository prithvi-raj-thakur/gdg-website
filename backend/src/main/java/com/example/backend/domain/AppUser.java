package com.example.backend.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(
    name = "app_users",
    indexes = {
        @Index(name = "idx_app_users_email", columnList = "email", unique = true),
        @Index(name = "idx_app_users_google_id", columnList = "google_id", unique = true),
        @Index(name = "idx_app_users_role_xp", columnList = "role, total_xp")
    }
)
@Getter
@Setter
@NoArgsConstructor
public class AppUser {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "full_name", nullable = false, length = 120)
    private String fullName;

    @Column(nullable = false, unique = true, length = 255)
    private String email;

    @Column(name = "password_hash", length = 255)
    private String passwordHash;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 30)
    private UserRole role = UserRole.PARTICIPANT;

    @Enumerated(EnumType.STRING)
    @Column(name = "auth_provider", nullable = false, length = 30)
    private AuthProvider authProvider = AuthProvider.LOCAL;

    @Column(name = "google_id", unique = true, length = 255)
    private String googleId;

    @Column(name = "avatar_url", length = 500)
    private String avatarUrl;

    @Column(name = "avatar_data", columnDefinition = "TEXT")
    private String avatarData;

    @Column(length = 80)
    private String department;

    @Column(name = "college_year", length = 40)
    private String collegeYear;

    @Column(length = 140)
    private String headline;

    @Column(length = 300)
    private String bio;

    @Column(name = "github_url", length = 255)
    private String githubUrl;

    @Column(name = "linkedin_url", length = 255)
    private String linkedinUrl;

    @Column(name = "instagram_url", length = 255)
    private String instagramUrl;

    @Column(name = "youtube_url", length = 255)
    private String youtubeUrl;

    @Column(name = "website_url", length = 255)
    private String websiteUrl;

    @Column(name = "tech_stack", length = 500)
    private String techStack;

    @Column(name = "featured_projects", columnDefinition = "TEXT")
    private String featuredProjects;

    @Column(name = "github_id", length = 100)
    private String githubId;

    @Column(name = "github_username", length = 100)
    private String githubUsername;

    @Column(name = "github_access_token", length = 500)
    private String githubAccessToken;

    @Column(name = "github_repos")
    private Integer githubRepos;

    @Column(name = "github_commits")
    private Integer githubCommits;

    @Column(name = "github_contributions")
    private Integer githubContributions;

    @Column(name = "github_synced_at")
    private Instant githubSyncedAt;

    @Column(name = "total_xp", nullable = false, columnDefinition = "integer default 0")
    private int totalXp = 0;

    @Column(name = "core_team_domain", length = 100)
    private String coreTeamDomain;

    @Enumerated(EnumType.STRING)
    @Column(name = "core_team_status", length = 30)
    private CoreTeamStatus coreTeamStatus;

    @Column(name = "email_verified", nullable = false)
    private boolean emailVerified = false;

    @Column(name = "agreed_code_of_conduct", nullable = false)
    private boolean agreedCodeOfConduct = false;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        this.createdAt = now;
        this.updatedAt = now;
        if (this.email != null) {
            this.email = this.email.trim().toLowerCase();
        }
    }

    @PreUpdate
    void onUpdate() {
        this.updatedAt = Instant.now();
        if (this.email != null) {
            this.email = this.email.trim().toLowerCase();
        }
    }
}

