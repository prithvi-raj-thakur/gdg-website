package com.example.backend.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;

public record UpdateProfileRequest(
    @NotBlank(message = "Full name is required")
    @Size(max = 120, message = "Full name must be at most 120 characters")
    String fullName,

    @Size(max = 80, message = "Department must be at most 80 characters")
    String department,

    @Size(max = 40, message = "College year must be at most 40 characters")
    String collegeYear,

    @Size(max = 140, message = "Headline must be at most 140 characters")
    String headline,

    @Size(max = 300, message = "Bio must be at most 300 characters")
    String bio,

    @Size(max = 255, message = "GitHub URL must be at most 255 characters")
    String githubUrl,

    @Size(max = 255, message = "LinkedIn URL must be at most 255 characters")
    String linkedinUrl,

    @Size(max = 255, message = "Instagram URL must be at most 255 characters")
    String instagramUrl,

    @Size(max = 255, message = "YouTube URL must be at most 255 characters")
    String youtubeUrl,

    @Size(max = 255, message = "Website URL must be at most 255 characters")
    String websiteUrl,

    @Size(max = 500, message = "Tech stack must be at most 500 characters")
    String techStack,

    @Size(max = 20, message = "You can feature up to 20 projects")
    List<@Valid FeaturedProjectDto> featuredProjects,

    @Size(max = 260000, message = "Profile image is too large")
    String avatarUrl,

    Boolean removeAvatar
) {}
