package com.example.backend.service;

import com.example.backend.config.AppProperties;
import com.example.backend.domain.AppUser;
import com.example.backend.domain.AuthProvider;
import com.example.backend.domain.UserRole;
import com.example.backend.exception.ApiException;
import com.example.backend.repository.AppUserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.util.UriComponentsBuilder;

import java.util.Map;

@Service
public class GoogleOAuthService {

    private static final Logger log = LoggerFactory.getLogger(GoogleOAuthService.class);
    private static final String GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth";
    private static final String GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
    private static final String GOOGLE_USERINFO_URL = "https://openidconnect.googleapis.com/v1/userinfo";

    private final AppProperties appProperties;
    private final AppUserRepository userRepository;
    private final RestClient restClient;

    public GoogleOAuthService(AppProperties appProperties, AppUserRepository userRepository) {
        this.appProperties = appProperties;
        this.userRepository = userRepository;
        this.restClient = RestClient.create();
    }

    public boolean isConfigured() {
        AppProperties.Google google = appProperties.getGoogle();
        return google.getClientId() != null && !google.getClientId().isBlank()
            && google.getClientSecret() != null && !google.getClientSecret().isBlank();
    }

    public String buildAuthorizationUrl(String state) {
        if (!isConfigured()) {
            throw new ApiException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "GOOGLE_OAUTH_NOT_CONFIGURED",
                "Google OAuth is not configured yet. Please set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET."
            );
        }

        AppProperties.Google google = appProperties.getGoogle();
        return UriComponentsBuilder.fromUriString(GOOGLE_AUTH_URL)
            .queryParam("client_id", google.getClientId())
            .queryParam("redirect_uri", google.getRedirectUri())
            .queryParam("response_type", "code")
            .queryParam("scope", "openid email profile")
            .queryParam("state", state)
            .queryParam("prompt", "select_account")
            .build()
            .encode()
            .toUriString();
    }

    @Transactional
    public AppUser authenticateWithCode(String code) {
        if (!isConfigured()) {
            throw new ApiException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "GOOGLE_OAUTH_NOT_CONFIGURED",
                "Google OAuth is not configured yet."
            );
        }

        String accessToken = exchangeCodeForAccessToken(code);
        GoogleUserInfo profile = fetchUserInfo(accessToken);

        if (!profile.emailVerified()) {
            throw new ApiException(
                HttpStatus.BAD_REQUEST,
                "GOOGLE_EMAIL_UNVERIFIED",
                "Your Google account email is not verified."
            );
        }

        String normalizedEmail = profile.email().trim().toLowerCase();

        AppUser user = userRepository.findByGoogleId(profile.sub())
            .or(() -> userRepository.findByEmailIgnoreCase(normalizedEmail))
            .orElse(null);

        if (user != null) {
            if (user.getRole() != UserRole.PARTICIPANT) {
                throw new ApiException(
                    HttpStatus.FORBIDDEN,
                    "FORBIDDEN_ROLE",
                    "Admin / Core Team Google login is not enabled yet."
                );
            }

            user.setGoogleId(profile.sub());
            user.setEmailVerified(true);
            if (user.getAuthProvider() == AuthProvider.LOCAL) {
                user.setAuthProvider(AuthProvider.BOTH);
            }
            if ((user.getFullName() == null || user.getFullName().isBlank()) && profile.name() != null) {
                user.setFullName(profile.name());
            }
            if (profile.picture() != null && !profile.picture().isBlank()) {
                user.setAvatarUrl(profile.picture());
            }
            return userRepository.save(user);
        }

        AppUser newUser = new AppUser();
        newUser.setFullName(
            profile.name() != null && !profile.name().isBlank()
                ? profile.name().trim()
                : normalizedEmail.split("@")[0]
        );
        newUser.setEmail(normalizedEmail);
        newUser.setGoogleId(profile.sub());
        newUser.setAvatarUrl(profile.picture());
        newUser.setRole(UserRole.PARTICIPANT);
        newUser.setAuthProvider(AuthProvider.GOOGLE);
        newUser.setEmailVerified(true);
        newUser.setAgreedCodeOfConduct(true);

        return userRepository.save(newUser);
    }

    private String exchangeCodeForAccessToken(String code) {
        AppProperties.Google google = appProperties.getGoogle();
        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("code", code);
        form.add("client_id", google.getClientId());
        form.add("client_secret", google.getClientSecret());
        form.add("redirect_uri", google.getRedirectUri());
        form.add("grant_type", "authorization_code");

        try {
            Map<String, Object> tokenResponse = restClient.post()
                .uri(GOOGLE_TOKEN_URL)
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .body(form)
                .retrieve()
                .body(new ParameterizedTypeReference<>() {});

            if (tokenResponse == null || tokenResponse.get("access_token") == null) {
                throw new ApiException(
                    HttpStatus.BAD_GATEWAY,
                    "GOOGLE_TOKEN_ERROR",
                    "Failed to retrieve access token from Google."
                );
            }
            return tokenResponse.get("access_token").toString();
        } catch (RestClientException ex) {
            log.error("Google token exchange failed", ex);
            throw new ApiException(
                HttpStatus.BAD_GATEWAY,
                "GOOGLE_TOKEN_ERROR",
                "Could not verify authorization with Google."
            );
        }
    }

    private GoogleUserInfo fetchUserInfo(String accessToken) {
        try {
            Map<String, Object> info = restClient.get()
                .uri(GOOGLE_USERINFO_URL)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken)
                .retrieve()
                .body(new ParameterizedTypeReference<>() {});

            if (info == null || info.get("sub") == null || info.get("email") == null) {
                throw new ApiException(
                    HttpStatus.BAD_GATEWAY,
                    "GOOGLE_PROFILE_ERROR",
                    "Could not read profile information from Google."
                );
            }

            boolean emailVerified = Boolean.TRUE.equals(info.get("email_verified"))
                || "true".equalsIgnoreCase(String.valueOf(info.get("email_verified")));

            return new GoogleUserInfo(
                info.get("sub").toString(),
                info.get("email").toString(),
                info.get("name") != null ? info.get("name").toString() : null,
                info.get("picture") != null ? info.get("picture").toString() : null,
                emailVerified
            );
        } catch (RestClientException ex) {
            log.error("Google userinfo fetch failed", ex);
            throw new ApiException(
                HttpStatus.BAD_GATEWAY,
                "GOOGLE_PROFILE_ERROR",
                "Could not load Google profile."
            );
        }
    }

    private record GoogleUserInfo(
        String sub,
        String email,
        String name,
        String picture,
        boolean emailVerified
    ) {}
}

