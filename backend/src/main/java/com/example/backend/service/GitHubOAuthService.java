package com.example.backend.service;

import com.example.backend.config.AppProperties;
import com.example.backend.domain.AppUser;
import com.example.backend.exception.ApiException;
import com.example.backend.repository.AppUserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.util.UriComponentsBuilder;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class GitHubOAuthService {

    private static final Logger log = LoggerFactory.getLogger(GitHubOAuthService.class);
    private static final String GITHUB_AUTH_URL = "https://github.com/login/oauth/authorize";
    private static final String GITHUB_TOKEN_URL = "https://github.com/login/oauth/access_token";
    private static final String GITHUB_USER_URL = "https://api.github.com/user";
    private static final String GITHUB_GRAPHQL_URL = "https://api.github.com/graphql";
    private static final String GITHUB_COMMIT_SEARCH_URL = "https://api.github.com/search/commits";
    private static final String USER_AGENT = "gdg-nsec-backend/1.0";
    private static final Duration TRANSIENT_FAILURE_COOLDOWN = Duration.ofHours(1);
    private static final Duration UNAUTHORIZED_FAILURE_COOLDOWN = Duration.ofHours(12);

    private final AppProperties appProperties;
    private final AppUserRepository userRepository;
    private final RestClient restClient;
    private final ConcurrentHashMap<UUID, Instant> failedSyncCooldowns = new ConcurrentHashMap<>();
    private final Set<UUID> inFlightSyncs = ConcurrentHashMap.newKeySet();

    @Autowired
    public GitHubOAuthService(AppProperties appProperties, AppUserRepository userRepository) {
        this(appProperties, userRepository, RestClient.create());
    }

    GitHubOAuthService(AppProperties appProperties, AppUserRepository userRepository, RestClient restClient) {
        this.appProperties = appProperties;
        this.userRepository = userRepository;
        this.restClient = restClient;
    }

    public boolean isConfigured() {
        AppProperties.Github cfg = appProperties.getGithub();
        return cfg.getClientId() != null && !cfg.getClientId().isBlank()
            && cfg.getClientSecret() != null && !cfg.getClientSecret().isBlank();
    }

    public String buildAuthorizationUrl(String state) {
        if (!isConfigured()) {
            throw new ApiException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "GITHUB_OAUTH_NOT_CONFIGURED",
                "GitHub OAuth is not configured yet. Please set GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET."
            );
        }

        AppProperties.Github cfg = appProperties.getGithub();
        return UriComponentsBuilder.fromUriString(GITHUB_AUTH_URL)
            .queryParam("client_id", cfg.getClientId())
            .queryParam("redirect_uri", cfg.getRedirectUri())
            .queryParam("scope", "read:user")
            .queryParam("state", state)
            .build()
            .encode()
            .toUriString();
    }

    public void connectUserWithCode(AppUser user, String code) {
        if (!isConfigured()) {
            throw new ApiException(
                HttpStatus.SERVICE_UNAVAILABLE,
                "GITHUB_OAUTH_NOT_CONFIGURED",
                "GitHub OAuth is not configured yet."
            );
        }

        String accessToken = exchangeCodeForAccessToken(code);
        GitHubProfile profile;
        try {
            profile = fetchProfile(accessToken);
        } catch (GitHubUnauthorizedException ex) {
            throw new ApiException(
                HttpStatus.BAD_GATEWAY,
                "GITHUB_PROFILE_ERROR",
                "Could not load GitHub profile."
            );
        }
        GitHubStats stats = fetchStats(accessToken, profile.login(), profile.publicRepos(), null, null);

        applyGithubSnapshot(user, accessToken, profile, stats, Instant.now());
        if (user.getId() != null) {
            failedSyncCooldowns.remove(user.getId());
        }
    }

    public void disconnectUser(AppUser user) {
        user.setGithubId(null);
        user.setGithubUsername(null);
        user.setGithubAccessToken(null);
        user.setGithubRepos(null);
        user.setGithubCommits(null);
        user.setGithubContributions(null);
        user.setGithubSyncedAt(null);
        if (user.getId() != null) {
            failedSyncCooldowns.remove(user.getId());
        }
    }

    /**
     * Refreshes connected GitHub stats when at least {@code app.github.stats-sync-interval}
     * (default 48 hours / 2 days) has elapsed since the last sync. Safe for request paths
     * such as {@code /api/auth/me} (never throws on GitHub outages or revoked tokens).
     */
    public AppUser refreshUserStatsIfStale(AppUser user) {
        if (user == null || user.getId() == null) {
            return user;
        }
        Instant now = Instant.now();
        if (!isStatsStale(user, now)) {
            return user;
        }
        Instant cooldownUntil = failedSyncCooldowns.get(user.getId());
        if (cooldownUntil != null) {
            if (now.isBefore(cooldownUntil)) {
                return user;
            }
            failedSyncCooldowns.remove(user.getId(), cooldownUntil);
        }
        if (!inFlightSyncs.add(user.getId())) {
            return user;
        }

        try {
            String accessToken = user.getGithubAccessToken();
            GitHubProfile profile = fetchProfile(accessToken);
            GitHubStats stats = fetchStats(
                accessToken,
                profile.login(),
                profile.publicRepos(),
                user.getGithubCommits(),
                user.getGithubContributions()
            );
            applyGithubSnapshot(user, accessToken, profile, stats, Instant.now());
            failedSyncCooldowns.remove(user.getId());
            return userRepository.save(user);
        } catch (GitHubUnauthorizedException ex) {
            log.warn("Stored GitHub token rejected (401) for user {}; postponing auto-sync.", user.getId());
            failedSyncCooldowns.put(user.getId(), Instant.now().plus(UNAUTHORIZED_FAILURE_COOLDOWN));
            return user;
        } catch (Exception ex) {
            log.warn("Could not auto-refresh GitHub stats for user {}: {}", user.getId(), ex.getMessage());
            failedSyncCooldowns.put(user.getId(), Instant.now().plus(TRANSIENT_FAILURE_COOLDOWN));
            return user;
        } finally {
            inFlightSyncs.remove(user.getId());
        }
    }

    /**
     * Periodically syncs GitHub stats for all connected users whose snapshot is at least
     * 2 days old so profiles stay up to date even without user visits while awake.
     */
    @Scheduled(
        fixedDelayString = "${app.github.sync-check-interval-ms:21600000}",
        initialDelayString = "${app.github.sync-initial-delay-ms:120000}"
    )
    public void refreshDueConnectedUsers() {
        AppProperties.Github cfg = appProperties.getGithub();
        if (!cfg.isAutoSyncEnabled() || cfg.getStatsSyncInterval() == null
            || cfg.getStatsSyncInterval().isZero() || cfg.getStatsSyncInterval().isNegative()) {
            return;
        }

        Instant now = Instant.now();
        failedSyncCooldowns.entrySet().removeIf(entry -> !entry.getValue().isAfter(now));

        Instant staleBefore = now.minus(cfg.getStatsSyncInterval());
        List<AppUser> dueUsers = userRepository.findUsersNeedingGithubSync(staleBefore);
        int refreshed = 0;
        for (AppUser user : dueUsers) {
            Instant previousSync = user.getGithubSyncedAt();
            AppUser updated = refreshUserStatsIfStale(user);
            if (updated.getGithubSyncedAt() != null && !updated.getGithubSyncedAt().equals(previousSync)) {
                refreshed++;
            }
        }
        if (refreshed > 0) {
            log.info("Auto-synced GitHub stats for {} connected user(s).", refreshed);
        }
    }

    boolean isStatsStale(AppUser user, Instant now) {
        AppProperties.Github cfg = appProperties.getGithub();
        if (!cfg.isAutoSyncEnabled()) {
            return false;
        }
        if (user.getGithubAccessToken() == null || user.getGithubAccessToken().isBlank()) {
            return false;
        }
        Duration interval = cfg.getStatsSyncInterval();
        if (interval == null || interval.isZero() || interval.isNegative()) {
            return false;
        }
        Instant syncedAt = user.getGithubSyncedAt();
        return syncedAt == null || !syncedAt.isAfter(now.minus(interval));
    }

    private void applyGithubSnapshot(
        AppUser user,
        String accessToken,
        GitHubProfile profile,
        GitHubStats stats,
        Instant syncedAt
    ) {
        user.setGithubId(profile.id());
        user.setGithubUsername(profile.login());
        user.setGithubAccessToken(accessToken);
        user.setGithubRepos(stats.repos());
        user.setGithubCommits(stats.commits());
        user.setGithubContributions(stats.contributions());
        user.setGithubSyncedAt(syncedAt);

        if ((user.getGithubUrl() == null || user.getGithubUrl().isBlank()) && profile.htmlUrl() != null) {
            user.setGithubUrl(profile.htmlUrl());
        }
    }

    private String exchangeCodeForAccessToken(String code) {
        AppProperties.Github cfg = appProperties.getGithub();
        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("client_id", cfg.getClientId());
        form.add("client_secret", cfg.getClientSecret());
        form.add("code", code);
        form.add("redirect_uri", cfg.getRedirectUri());

        try {
            Map<String, Object> tokenResponse = restClient.post()
                .uri(GITHUB_TOKEN_URL)
                .header(HttpHeaders.ACCEPT, MediaType.APPLICATION_JSON_VALUE)
                .header(HttpHeaders.USER_AGENT, USER_AGENT)
                .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                .body(form)
                .retrieve()
                .body(new ParameterizedTypeReference<>() {});

            if (tokenResponse == null || tokenResponse.get("access_token") == null) {
                throw new ApiException(
                    HttpStatus.BAD_GATEWAY,
                    "GITHUB_TOKEN_ERROR",
                    "Failed to retrieve access token from GitHub."
                );
            }
            return tokenResponse.get("access_token").toString();
        } catch (RestClientException ex) {
            log.error("GitHub token exchange failed", ex);
            throw new ApiException(
                HttpStatus.BAD_GATEWAY,
                "GITHUB_TOKEN_ERROR",
                "Could not verify authorization with GitHub."
            );
        }
    }

    private GitHubProfile fetchProfile(String accessToken) {
        try {
            Map<String, Object> info = restClient.get()
                .uri(GITHUB_USER_URL)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken)
                .header(HttpHeaders.ACCEPT, "application/vnd.github+json")
                .header(HttpHeaders.USER_AGENT, USER_AGENT)
                .retrieve()
                .body(new ParameterizedTypeReference<>() {});

            if (info == null || info.get("id") == null || info.get("login") == null) {
                throw new ApiException(
                    HttpStatus.BAD_GATEWAY,
                    "GITHUB_PROFILE_ERROR",
                    "Could not read GitHub profile details."
                );
            }

            int publicRepos = info.get("public_repos") instanceof Number n ? n.intValue() : 0;
            String htmlUrl = info.get("html_url") != null ? info.get("html_url").toString() : null;
            return new GitHubProfile(info.get("id").toString(), info.get("login").toString(), publicRepos, htmlUrl);
        } catch (HttpClientErrorException.Unauthorized ex) {
            log.warn("GitHub token unauthorized while loading profile");
            throw new GitHubUnauthorizedException();
        } catch (RestClientException ex) {
            log.error("GitHub profile fetch failed", ex);
            throw new ApiException(
                HttpStatus.BAD_GATEWAY,
                "GITHUB_PROFILE_ERROR",
                "Could not load GitHub profile."
            );
        }
    }

    @SuppressWarnings("unchecked")
    private GitHubStats fetchStats(
        String accessToken,
        String login,
        int fallbackPublicRepos,
        Integer existingCommits,
        Integer existingContributions
    ) {
        int repos = fallbackPublicRepos;
        int graphCommits = 0;
        int contributions = 0;
        boolean graphSucceeded = false;

        String query = """
            query {
              viewer {
                repositories(privacy: PUBLIC, ownerAffiliations: OWNER) {
                  totalCount
                }
                contributionsCollection {
                  totalCommitContributions
                  restrictedContributionsCount
                  contributionCalendar {
                    totalContributions
                  }
                }
              }
            }
            """;

        try {
            Map<String, Object> graphRes = restClient.post()
                .uri(GITHUB_GRAPHQL_URL)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken)
                .header(HttpHeaders.USER_AGENT, USER_AGENT)
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("query", query))
                .retrieve()
                .body(new ParameterizedTypeReference<>() {});

            if (graphRes != null && graphRes.get("data") instanceof Map<?, ?> dataMap) {
                Object viewerObj = dataMap.get("viewer");
                if (viewerObj instanceof Map<?, ?> viewer) {
                    graphSucceeded = true;
                    if (viewer.get("repositories") instanceof Map<?, ?> reposMap
                        && reposMap.get("totalCount") instanceof Number rc) {
                        repos = rc.intValue();
                    }
                    if (viewer.get("contributionsCollection") instanceof Map<?, ?> cc) {
                        if (cc.get("totalCommitContributions") instanceof Number tc) {
                            graphCommits += tc.intValue();
                        }
                        if (cc.get("restrictedContributionsCount") instanceof Number rcc) {
                            graphCommits += rcc.intValue();
                        }
                        if (cc.get("contributionCalendar") instanceof Map<?, ?> cal
                            && cal.get("totalContributions") instanceof Number tot) {
                            contributions = tot.intValue();
                        }
                    }
                }
            }
        } catch (Exception ex) {
            log.warn("GitHub GraphQL stats query failed for {}", login, ex);
        }

        int searchCommits = fetchPublicCommitSearchCount(accessToken, login);
        int totalCommits = Math.max(searchCommits, graphCommits);
        int totalContributions = Math.max(contributions, graphCommits);
        if (!graphSucceeded) {
            if (existingCommits != null) {
                totalCommits = Math.max(totalCommits, existingCommits);
            }
            if (existingContributions != null) {
                totalContributions = existingContributions;
            }
        }
        return new GitHubStats(repos, totalCommits, totalContributions);
    }

    private int fetchPublicCommitSearchCount(String accessToken, String login) {
        try {
            String uri = UriComponentsBuilder.fromUriString(GITHUB_COMMIT_SEARCH_URL)
                .queryParam("q", "author:" + login)
                .queryParam("per_page", 1)
                .build()
                .encode()
                .toUriString();

            Map<String, Object> searchRes = restClient.get()
                .uri(uri)
                .header(HttpHeaders.AUTHORIZATION, "Bearer " + accessToken)
                .header(HttpHeaders.ACCEPT, "application/vnd.github+json")
                .header(HttpHeaders.USER_AGENT, USER_AGENT)
                .retrieve()
                .body(new ParameterizedTypeReference<>() {});

            if (searchRes != null && searchRes.get("total_count") instanceof Number tc) {
                return tc.intValue();
            }
        } catch (Exception ex) {
            log.debug("GitHub commit search fallback skipped for {}", login, ex);
        }
        return 0;
    }

    private static final class GitHubUnauthorizedException extends RuntimeException {}

    private record GitHubProfile(String id, String login, int publicRepos, String htmlUrl) {}

    private record GitHubStats(int repos, int commits, int contributions) {}
}
