package com.example.backend.controller;

import com.example.backend.config.AppProperties;
import com.example.backend.domain.AppUser;
import com.example.backend.dto.FeaturedProjectDto;
import com.example.backend.dto.UpdateProfileRequest;
import com.example.backend.dto.UserResponse;
import com.example.backend.exception.ApiException;
import com.example.backend.repository.AppUserRepository;
import com.example.backend.repository.EventRegistrationRepository;
import com.example.backend.repository.UserBadgeAwardRepository;
import com.example.backend.service.CloudinaryService;
import com.example.backend.service.GitHubOAuthService;
import com.example.backend.service.JwtService;
import com.example.backend.service.TokenHashUtil;
import com.example.backend.service.XpService;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.util.UriComponentsBuilder;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.time.Duration;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/profile")
public class ProfileController {

    private static final String GITHUB_STATE_COOKIE = "gdg_github_state";
    private static final String GITHUB_STATE_PURPOSE = "github_oauth_state";

    private final AppUserRepository userRepository;
    private final CloudinaryService cloudinaryService;
    private final GitHubOAuthService gitHubOAuthService;
    private final JwtService jwtService;
    private final AppProperties appProperties;
    private final ObjectMapper objectMapper;
    private final XpService xpService;
    private final EventRegistrationRepository registrationRepository;
    private final UserBadgeAwardRepository badgeAwardRepository;

    public ProfileController(
        AppUserRepository userRepository,
        CloudinaryService cloudinaryService,
        GitHubOAuthService gitHubOAuthService,
        JwtService jwtService,
        AppProperties appProperties,
        ObjectMapper objectMapper,
        XpService xpService,
        EventRegistrationRepository registrationRepository,
        UserBadgeAwardRepository badgeAwardRepository
    ) {
        this.userRepository = userRepository;
        this.cloudinaryService = cloudinaryService;
        this.gitHubOAuthService = gitHubOAuthService;
        this.jwtService = jwtService;
        this.appProperties = appProperties;
        this.objectMapper = objectMapper;
        this.xpService = xpService;
        this.registrationRepository = registrationRepository;
        this.badgeAwardRepository = badgeAwardRepository;
    }

    @PutMapping
    @Transactional
    public ResponseEntity<UserResponse> updateProfile(
        Authentication authentication,
        @Valid @RequestBody UpdateProfileRequest request
    ) {
        AppUser user = requireCurrentUser(authentication);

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

        if (request.featuredProjects() != null) {
            if (request.featuredProjects().isEmpty()) {
                user.setFeaturedProjects(null);
            } else {
                List<FeaturedProjectDto> sanitized = request.featuredProjects().stream()
                    .map(p -> new FeaturedProjectDto(
                        (p.id() != null && !p.id().isBlank()) ? p.id().trim() : UUID.randomUUID().toString(),
                        p.title().trim(),
                        blankToNull(p.description()),
                        sanitizeUrl(p.liveUrl()),
                        sanitizeUrl(p.repoUrl())
                    ))
                    .toList();
                user.setFeaturedProjects(objectMapper.writeValueAsString(sanitized));
            }
        }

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
        AppUser reconciled = xpService.reconcileProfileXp(saved);
        return ResponseEntity.ok(toUserResponse(reconciled));
    }

    @PostMapping(value = "/avatar", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @Transactional
    public ResponseEntity<UserResponse> uploadAvatar(
        Authentication authentication,
        @RequestParam("file") MultipartFile file
    ) {
        AppUser user = requireCurrentUser(authentication);
        String cloudinaryUrl = cloudinaryService.uploadAvatar(user.getId(), file);
        user.setAvatarUrl(cloudinaryUrl);
        user.setAvatarData(null);
        AppUser saved = userRepository.save(user);
        AppUser reconciled = xpService.reconcileProfileXp(saved);
        return ResponseEntity.ok(toUserResponse(reconciled));
    }

    @DeleteMapping("/avatar")
    @Transactional
    public ResponseEntity<UserResponse> removeAvatar(Authentication authentication) {
        AppUser user = requireCurrentUser(authentication);
        user.setAvatarUrl(null);
        user.setAvatarData(null);
        AppUser saved = userRepository.save(user);
        AppUser reconciled = xpService.reconcileProfileXp(saved);
        return ResponseEntity.ok(toUserResponse(reconciled));
    }

    @GetMapping("/github/connect")
    public void connectGitHub(Authentication authentication, HttpServletResponse response) throws IOException {
        String frontendBase = appProperties.getFrontendUrl().replaceAll("/+$", "");
        if (authentication == null || !(authentication.getPrincipal() instanceof JwtService.JwtUserClaims)) {
            response.sendRedirect(frontendBase + "/login?role=participant");
            return;
        }

        try {
            String nonce = TokenHashUtil.generateUrlSafeToken(24);
            String state = jwtService.generateStateToken(nonce, GITHUB_STATE_PURPOSE);
            String authUrl = gitHubOAuthService.buildAuthorizationUrl(state);

            ResponseCookie stateCookie = ResponseCookie.from(GITHUB_STATE_COOKIE, nonce)
                .httpOnly(true)
                .secure(appProperties.getJwt().isCookieSecure())
                .path("/")
                .sameSite("Lax")
                .maxAge(Duration.ofMinutes(10))
                .build();
            response.addHeader(HttpHeaders.SET_COOKIE, stateCookie.toString());
            response.sendRedirect(authUrl);
        } catch (ApiException ex) {
            redirectWithGitHubError(response, frontendBase, ex.getMessage());
        }
    }

    @GetMapping("/github/callback")
    @Transactional
    public void handleGitHubCallback(
        @RequestParam(required = false) String code,
        @RequestParam(required = false) String state,
        @RequestParam(required = false) String error,
        Authentication authentication,
        HttpServletRequest request,
        HttpServletResponse response
    ) throws IOException {
        String frontendBase = appProperties.getFrontendUrl().replaceAll("/+$", "");
        clearGitHubStateCookie(response);

        if (authentication == null || !(authentication.getPrincipal() instanceof JwtService.JwtUserClaims)) {
            response.sendRedirect(frontendBase + "/login?role=participant");
            return;
        }

        if (error != null && !error.isBlank()) {
            redirectWithGitHubError(response, frontendBase, "GitHub authorization was cancelled.");
            return;
        }

        String cookieNonce = readCookie(request, GITHUB_STATE_COOKIE);
        if (code == null || code.isBlank() || !jwtService.validateStateToken(state, cookieNonce, GITHUB_STATE_PURPOSE)) {
            redirectWithGitHubError(response, frontendBase, "GitHub authorization session expired. Please try again.");
            return;
        }

        try {
            AppUser user = requireCurrentUser(authentication);
            gitHubOAuthService.connectUserWithCode(user, code);
            AppUser saved = userRepository.save(user);
            xpService.reconcileProfileXp(saved);
            response.sendRedirect(frontendBase + "/user?github_connected=1#/profile");
        } catch (ApiException ex) {
            redirectWithGitHubError(response, frontendBase, ex.getMessage());
        }
    }

    @DeleteMapping("/github")
    @Transactional
    public ResponseEntity<UserResponse> disconnectGitHub(Authentication authentication) {
        AppUser user = requireCurrentUser(authentication);
        gitHubOAuthService.disconnectUser(user);
        AppUser saved = userRepository.save(user);
        AppUser reconciled = xpService.reconcileProfileXp(saved);
        return ResponseEntity.ok(toUserResponse(reconciled));
    }

    private UserResponse toUserResponse(AppUser user) {
        return UserResponse.from(
            user,
            registrationRepository.countByUserIdAndAttendedTrue(user.getId()),
            badgeAwardRepository.countByUserId(user.getId())
        );
    }

    private void clearGitHubStateCookie(HttpServletResponse response) {
        ResponseCookie cleared = ResponseCookie.from(GITHUB_STATE_COOKIE, "")
            .httpOnly(true)
            .secure(appProperties.getJwt().isCookieSecure())
            .path("/")
            .sameSite("Lax")
            .maxAge(0)
            .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cleared.toString());
    }

    private String readCookie(HttpServletRequest request, String name) {
        Cookie[] cookies = request.getCookies();
        if (cookies == null) return null;
        for (Cookie cookie : cookies) {
            if (name.equals(cookie.getName())) {
                return cookie.getValue();
            }
        }
        return null;
    }

    private void redirectWithGitHubError(HttpServletResponse response, String frontendBase, String message)
        throws IOException {
        String url = UriComponentsBuilder.fromUriString(frontendBase + "/user")
            .queryParam("github_error", message)
            .build()
            .encode()
            .toUriString() + "#/profile";
        response.sendRedirect(url);
    }

    private AppUser requireCurrentUser(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof JwtService.JwtUserClaims claims)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Please sign in to continue.");
        }

        return userRepository.findById(claims.userId())
            .orElseThrow(() -> new ApiException(
                HttpStatus.UNAUTHORIZED,
                "UNAUTHORIZED",
                "User session is no longer valid."
            ));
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
