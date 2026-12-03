package com.example.backend.controller;

import com.example.backend.config.AppProperties;
import com.example.backend.domain.AppUser;
import com.example.backend.domain.AuthProvider;
import com.example.backend.domain.CoreTeamStatus;
import com.example.backend.domain.UserRole;
import com.example.backend.dto.AuthResponse;
import com.example.backend.dto.CoreTeamRegisterRequest;
import com.example.backend.dto.ParticipantLoginRequest;
import com.example.backend.dto.UserResponse;
import com.example.backend.exception.ApiException;
import com.example.backend.repository.AppUserRepository;
import com.example.backend.service.JwtService;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;

@RestController
@RequestMapping("/api/auth")
public class AdminCoreTeamAuthController {

    private final AppUserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AppProperties appProperties;

    public AdminCoreTeamAuthController(
        AppUserRepository userRepository,
        PasswordEncoder passwordEncoder,
        JwtService jwtService,
        AppProperties appProperties
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.appProperties = appProperties;
    }

    @PostMapping("/admin/login")
    public ResponseEntity<AuthResponse> loginAdmin(
        @Valid @RequestBody ParticipantLoginRequest request,
        HttpServletResponse response
    ) {
        AppUser user = findAndVerifyPassword(request.email(), request.password(), UserRole.ADMIN);
        issueSessionCookie(response, user, request.keepSignedIn());
        return ResponseEntity.ok(new AuthResponse(
            "Signed in to Admin Console.",
            false,
            UserResponse.from(user)
        ));
    }

    @PostMapping("/core-team/register")
    @Transactional
    public ResponseEntity<AuthResponse> registerCoreTeam(
        @Valid @RequestBody CoreTeamRegisterRequest request,
        HttpServletResponse response
    ) {
        String normalizedEmail = request.email().trim().toLowerCase();
        if (userRepository.findByEmailIgnoreCase(normalizedEmail).isPresent()) {
            throw new ApiException(
                HttpStatus.CONFLICT,
                "EMAIL_ALREADY_EXISTS",
                "An account with this email already exists."
            );
        }

        AppUser member = new AppUser();
        member.setFullName(request.fullName().trim());
        member.setEmail(normalizedEmail);
        member.setCoreTeamDomain(request.domain().trim());
        member.setPasswordHash(passwordEncoder.encode(request.password()));
        member.setRole(UserRole.CORE_TEAM);
        member.setAuthProvider(AuthProvider.LOCAL);
        member.setEmailVerified(true);
        member.setAgreedCodeOfConduct(true);
        member.setCoreTeamStatus(CoreTeamStatus.PENDING);

        AppUser saved = userRepository.save(member);
        issueSessionCookie(response, saved, true);
        return ResponseEntity.status(HttpStatus.CREATED).body(new AuthResponse(
            "You are not verified yet. Please wait for Admin approval.",
            false,
            UserResponse.from(saved)
        ));
    }

    @PostMapping("/core-team/login")
    public ResponseEntity<AuthResponse> loginCoreTeam(
        @Valid @RequestBody ParticipantLoginRequest request,
        HttpServletResponse response
    ) {
        AppUser user = findAndVerifyPassword(request.email(), request.password(), UserRole.CORE_TEAM);
        issueSessionCookie(response, user, request.keepSignedIn());

        String message = user.getCoreTeamStatus() == CoreTeamStatus.APPROVED
            ? "Signed in to Core Team Dashboard."
            : user.getCoreTeamStatus() == CoreTeamStatus.REJECTED
                ? "Your Core Team request was rejected by Admin."
                : "You are not verified yet. Please wait.";

        return ResponseEntity.ok(new AuthResponse(
            message,
            false,
            UserResponse.from(user)
        ));
    }

    private AppUser findAndVerifyPassword(String rawEmail, String rawPassword, UserRole expectedRole) {
        String normalizedEmail = rawEmail.trim().toLowerCase();
        AppUser user = userRepository.findByEmailIgnoreCase(normalizedEmail)
            .orElseThrow(() -> new ApiException(
                HttpStatus.UNAUTHORIZED,
                "INVALID_CREDENTIALS",
                "Invalid email or password."
            ));

        if (user.getRole() != expectedRole) {
            throw new ApiException(
                HttpStatus.FORBIDDEN,
                "ROLE_MISMATCH",
                expectedRole == UserRole.ADMIN
                    ? "This account does not have Admin access."
                    : "Please sign in with a Core Team account."
            );
        }

        if (user.getPasswordHash() == null || !passwordEncoder.matches(rawPassword, user.getPasswordHash())) {
            throw new ApiException(
                HttpStatus.UNAUTHORIZED,
                "INVALID_CREDENTIALS",
                "Invalid email or password."
            );
        }

        return user;
    }

    private void issueSessionCookie(HttpServletResponse response, AppUser user, boolean keepSignedIn) {
        String jwt = jwtService.generateUserToken(user, keepSignedIn);
        long maxAgeSeconds = (keepSignedIn
            ? appProperties.getJwt().getRememberMeExpirationMs()
            : appProperties.getJwt().getExpirationMs()) / 1000L;
        ResponseCookie cookie = ResponseCookie.from(appProperties.getJwt().getCookieName(), jwt)
            .httpOnly(true)
            .secure(appProperties.getJwt().isCookieSecure())
            .path("/")
            .sameSite("Lax")
            .maxAge(Duration.ofSeconds(maxAgeSeconds))
            .build();
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }
}
