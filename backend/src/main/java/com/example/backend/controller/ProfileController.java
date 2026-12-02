package com.example.backend.controller;

import com.example.backend.domain.AppUser;
import com.example.backend.dto.UpdateProfileRequest;
import com.example.backend.dto.UserResponse;
import com.example.backend.exception.ApiException;
import com.example.backend.repository.AppUserRepository;
import com.example.backend.service.JwtService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/profile")
public class ProfileController {

    private final AppUserRepository userRepository;

    public ProfileController(AppUserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @PutMapping
    @Transactional
    public ResponseEntity<UserResponse> updateProfile(
        Authentication authentication,
        @Valid @RequestBody UpdateProfileRequest request
    ) {
        if (authentication == null || !(authentication.getPrincipal() instanceof JwtService.JwtUserClaims claims)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Please sign in to continue.");
        }

        AppUser user = userRepository.findById(claims.userId())
            .orElseThrow(() -> new ApiException(
                HttpStatus.UNAUTHORIZED,
                "UNAUTHORIZED",
                "User session is no longer valid."
            ));

        user.setFullName(request.fullName().trim());
        user.setDepartment(blankToNull(request.department()));
        user.setCollegeYear(blankToNull(request.collegeYear()));
        user.setHeadline(blankToNull(request.headline()));
        user.setBio(blankToNull(request.bio()));
        user.setGithubUrl(sanitizeUrl(request.githubUrl()));
        user.setLinkedinUrl(sanitizeUrl(request.linkedinUrl()));
        user.setInstagramUrl(sanitizeUrl(request.instagramUrl()));
        user.setYoutubeUrl(sanitizeUrl(request.youtubeUrl()));
        user.setWebsiteUrl(sanitizeUrl(request.websiteUrl()));
        user.setTechStack(blankToNull(request.techStack()));

        if (Boolean.TRUE.equals(request.removeAvatar())) {
            user.setAvatarUrl(null);
            user.setAvatarData(null);
        } else if (request.avatarUrl() != null && !request.avatarUrl().isBlank()) {
            String trimmedAvatar = request.avatarUrl().trim();
            if (isAllowedDataImage(trimmedAvatar)) {
                user.setAvatarData(trimmedAvatar);
            } else {
                user.setAvatarUrl(sanitizeUrl(trimmedAvatar));
                user.setAvatarData(null);
            }
        }

        AppUser saved = userRepository.save(user);
        return ResponseEntity.ok(UserResponse.from(saved));
    }

    private boolean isAllowedDataImage(String value) {
        String lower = value.toLowerCase();
        return lower.startsWith("data:image/jpeg;base64,")
            || lower.startsWith("data:image/jpg;base64,")
            || lower.startsWith("data:image/png;base64,")
            || lower.startsWith("data:image/webp;base64,")
            || lower.startsWith("data:image/gif;base64,");
    }

    private String blankToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private String sanitizeUrl(String value) {
        String trimmed = blankToNull(value);
        if (trimmed == null) return null;
        String lower = trimmed.toLowerCase();
        if (lower.startsWith("javascript:") || lower.startsWith("data:") || lower.startsWith("vbscript:")) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_URL", "Please enter a valid http or https URL.");
        }
        if (!lower.startsWith("http://") && !lower.startsWith("https://")) {
            return "https://" + trimmed;
        }
        return trimmed;
    }
}
