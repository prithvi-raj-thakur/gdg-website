package com.example.backend.controller;

import com.example.backend.config.AppProperties;
import com.example.backend.domain.AppUser;
import com.example.backend.dto.UserResponse;
import com.example.backend.exception.ApiException;
import com.example.backend.repository.AppUserRepository;
import com.example.backend.repository.EventRegistrationRepository;
import com.example.backend.repository.UserBadgeAwardRepository;
import com.example.backend.service.GitHubOAuthService;
import com.example.backend.service.JwtService;
import com.example.backend.service.XpService;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthSessionController {

    private final AppUserRepository userRepository;
    private final AppProperties appProperties;
    private final XpService xpService;
    private final GitHubOAuthService gitHubOAuthService;
    private final EventRegistrationRepository registrationRepository;
    private final UserBadgeAwardRepository badgeAwardRepository;

    public AuthSessionController(
        AppUserRepository userRepository,
        AppProperties appProperties,
        XpService xpService,
        GitHubOAuthService gitHubOAuthService,
        EventRegistrationRepository registrationRepository,
        UserBadgeAwardRepository badgeAwardRepository
    ) {
        this.userRepository = userRepository;
        this.appProperties = appProperties;
        this.xpService = xpService;
        this.gitHubOAuthService = gitHubOAuthService;
        this.registrationRepository = registrationRepository;
        this.badgeAwardRepository = badgeAwardRepository;
    }

    @GetMapping("/me")
    public ResponseEntity<UserResponse> currentUser(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof JwtService.JwtUserClaims claims)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Please sign in to continue.");
        }

        AppUser user = userRepository.findById(claims.userId())
            .orElseThrow(() -> new ApiException(
                HttpStatus.UNAUTHORIZED,
                "UNAUTHORIZED",
                "User session is no longer valid."
            ));

        AppUser reconciled = xpService.reconcileProfileXp(user);
        reconciled = gitHubOAuthService.refreshUserStatsIfStale(reconciled);
        long eventsAttended = registrationRepository.countByUserIdAndAttendedTrue(reconciled.getId());
        long badgesCount = badgeAwardRepository.countByUserId(reconciled.getId());

        return ResponseEntity.ok(UserResponse.from(reconciled, eventsAttended, badgesCount));
    }

    @PostMapping("/logout")
    public ResponseEntity<Map<String, String>> logout(HttpServletResponse response) {
        ResponseCookie cleared = ResponseCookie.from(appProperties.getJwt().getCookieName(), "")
            .httpOnly(true)
            .secure(appProperties.getJwt().isCookieSecure())
            .path("/")
            .sameSite("Lax")
            .maxAge(0)
            .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cleared.toString());
        return ResponseEntity.ok(Map.of("message", "Signed out successfully."));
    }
}

