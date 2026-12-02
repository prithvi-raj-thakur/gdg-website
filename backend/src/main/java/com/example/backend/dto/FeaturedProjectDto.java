package com.example.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record FeaturedProjectDto(
    @Size(max = 80)
    String id,

    @NotBlank(message = "Project title is required")
    @Size(max = 100, message = "Project title must be at most 100 characters")
    String title,

    @Size(max = 220, message = "Description must be at most 220 characters")
    String description,

    @Size(max = 255, message = "Live demo URL must be at most 255 characters")
    String liveUrl,

    @Size(max = 255, message = "Repository URL must be at most 255 characters")
    String repoUrl
) {}
