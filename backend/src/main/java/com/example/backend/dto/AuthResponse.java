package com.example.backend.dto;

public record AuthResponse(
    String message,
    boolean requiresVerification,
    UserResponse user
) {}

