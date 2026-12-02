package com.example.backend.controller;

import com.example.backend.config.AppProperties;
import com.example.backend.domain.AppUser;
import com.example.backend.dto.AuthResponse;
import com.example.backend.dto.ParticipantLoginRequest;
import com.example.backend.dto.ParticipantRegisterRequest;
import com.example.backend.dto.ResendVerificationRequest;
import com.example.backend.dto.UserResponse;
import com.example.backend.dto.VerifyEmailRequest;
import com.example.backend.dto.VerifyOtpRequest;
import com.example.backend.exception.ApiException;
import com.example.backend.service.GoogleOAuthService;
import com.example.backend.service.JwtService;
import com.example.backend.service.ParticipantAuthService;
import com.example.backend.service.TokenHashUtil;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.util.UriComponentsBuilder;

import java.io.IOException;
import java.time.Duration;
import java.util.Map;

@RestController
@RequestMapping("/api/auth/participant")
public class ParticipantAuthController {

    private static final String OAUTH_STATE_COOKIE = "gdg_oauth_state";

    private final ParticipantAuthService participantAuthService;
    private final GoogleOAuthService googleOAuthService;
    private final JwtService jwtService;
    private final AppProperties appProperties;

    public ParticipantAuthController(
        ParticipantAuthService participantAuthService,
        GoogleOAuthService googleOAuthService,
        JwtService jwtService,
        AppProperties appProperties
    ) {
        this.participantAuthService = participantAuthService;
        this.googleOAuthService = googleOAuthService;
        this.jwtService = jwtService;
        this.appProperties = appProperties;
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(@Valid @RequestBody ParticipantRegisterRequest request) {
        AppUser user = participantAuthService.register(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(new AuthResponse(
            "Registration successful! We sent a 6-digit OTP to " + user.getEmail() + ".",
            true,
            UserResponse.from(user)
        ));
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(
        @Valid @RequestBody ParticipantLoginRequest request,
        HttpServletResponse response
    ) {
        AppUser user = participantAuthService.login(request);
        String jwt = jwtService.generateUserToken(user, request.keepSignedIn());
        long maxAgeSeconds = (request.keepSignedIn()
            ? appProperties.getJwt().getRememberMeExpirationMs()
            : appProperties.getJwt().getExpirationMs()) / 1000L;

        setAuthCookie(response, jwt, maxAgeSeconds);

        return ResponseEntity.ok(new AuthResponse(
            "Signed in successfully.",
            false,
            UserResponse.from(user)
        ));
    }

    @PostMapping("/verify-otp")
    public ResponseEntity<AuthResponse> verifyOtp(
        @Valid @RequestBody VerifyOtpRequest request,
        HttpServletResponse response
    ) {
        AppUser user = participantAuthService.verifyOtp(request.email(), request.otp());
        String jwt = jwtService.generateUserToken(user, true);
        long maxAgeSeconds = appProperties.getJwt().getRememberMeExpirationMs() / 1000L;
        setAuthCookie(response, jwt, maxAgeSeconds);

        return ResponseEntity.ok(new AuthResponse(
            "Email verified successfully! Your participant account is active.",
            false,
            UserResponse.from(user)
        ));
    }

    @PostMapping("/verify-email")
    public ResponseEntity<AuthResponse> verifyEmail(
        @Valid @RequestBody VerifyEmailRequest request,
        HttpServletResponse response
    ) {
        AppUser user = participantAuthService.verifyEmail(request.token());
        String jwt = jwtService.generateUserToken(user, true);
        long maxAgeSeconds = appProperties.getJwt().getRememberMeExpirationMs() / 1000L;
        setAuthCookie(response, jwt, maxAgeSeconds);

        return ResponseEntity.ok(new AuthResponse(
            "Email verified successfully! Your participant account is active.",
            false,
            UserResponse.from(user)
        ));
    }

    @PostMapping("/resend-verification")
    public ResponseEntity<Map<String, String>> resendVerification(
        @Valid @RequestBody ResendVerificationRequest request
    ) {
        participantAuthService.resendVerification(request.email());
        return ResponseEntity.ok(Map.of(
            "message", "A new 6-digit verification OTP was sent! Please check your inbox and spam folder."
        ));
    }

    @GetMapping("/google")
    public void initiateGoogleLogin(HttpServletResponse response) throws IOException {
        String frontendBase = appProperties.getFrontendUrl().replaceAll("/+$", "");
        try {
            String nonce = TokenHashUtil.generateUrlSafeToken(24);
            String state = jwtService.generateStateToken(nonce);
            String authUrl = googleOAuthService.buildAuthorizationUrl(state);

            ResponseCookie stateCookie = ResponseCookie.from(OAUTH_STATE_COOKIE, nonce)
                .httpOnly(true)
                .secure(appProperties.getJwt().isCookieSecure())
                .path("/")
                .sameSite("Lax")
                .maxAge(Duration.ofMinutes(10))
                .build();
            response.addHeader(HttpHeaders.SET_COOKIE, stateCookie.toString());
            response.sendRedirect(authUrl);
        } catch (ApiException ex) {
            String errorRedirect = UriComponentsBuilder.fromUriString(frontendBase + "/login")
                .queryParam("role", "participant")
                .queryParam("auth_error", ex.getMessage())
                .build()
                .encode()
                .toUriString();
            response.sendRedirect(errorRedirect);
        }
    }

    @GetMapping("/google/callback")
    public void handleGoogleCallback(
        @RequestParam(required = false) String code,
        @RequestParam(required = false) String state,
        @RequestParam(required = false) String error,
        HttpServletRequest request,
        HttpServletResponse response
    ) throws IOException {
        String frontendBase = appProperties.getFrontendUrl().replaceAll("/+$", "");
        clearOAuthStateCookie(response);

        if (error != null && !error.isBlank()) {
            redirectWithError(response, frontendBase, "Google sign-in was cancelled or denied.");
            return;
        }

        String cookieNonce = readCookie(request, OAUTH_STATE_COOKIE);
        if (code == null || code.isBlank() || !jwtService.validateStateToken(state, cookieNonce)) {
            redirectWithError(response, frontendBase, "Google login session expired or invalid. Please try again.");
            return;
        }

        try {
            AppUser user = googleOAuthService.authenticateWithCode(code);
            String jwt = jwtService.generateUserToken(user, true);
            long maxAgeSeconds = appProperties.getJwt().getRememberMeExpirationMs() / 1000L;
            setAuthCookie(response, jwt, maxAgeSeconds);
            response.sendRedirect(frontendBase + "/user");
        } catch (ApiException ex) {
            redirectWithError(response, frontendBase, ex.getMessage());
        }
    }

    private void setAuthCookie(HttpServletResponse response, String jwt, long maxAgeSeconds) {
        ResponseCookie cookie = ResponseCookie.from(appProperties.getJwt().getCookieName(), jwt)
            .httpOnly(true)
            .secure(appProperties.getJwt().isCookieSecure())
            .path("/")
            .sameSite("Lax")
            .maxAge(Duration.ofSeconds(maxAgeSeconds))
            .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    private void clearOAuthStateCookie(HttpServletResponse response) {
        ResponseCookie cleared = ResponseCookie.from(OAUTH_STATE_COOKIE, "")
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

    private void redirectWithError(HttpServletResponse response, String frontendBase, String message)
        throws IOException {
        String url = UriComponentsBuilder.fromUriString(frontendBase + "/login")
            .queryParam("role", "participant")
            .queryParam("auth_error", message)
            .build()
            .encode()
            .toUriString();
        response.sendRedirect(url);
    }
}

