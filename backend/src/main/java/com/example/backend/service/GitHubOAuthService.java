package com.example.backend.service;

import com.example.backend.config.AppProperties;
import com.example.backend.domain.AppUser;
import com.example.backend.exception.ApiException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.util.UriComponentsBuilder;

import java.time.Instant;
import java.util.Map;

@Service
public class GitHubOAuthService {

    private static final Logger log = LoggerFactory.getLogger(GitHubOAuthService.class);
    private static final String GITHUB_AUTH_URL = "https://github.com/login/oauth/authorize";
    private static final String GITHUB_TOKEN_URL = "https://github.com/login/oauth/access_token";
    private static final String GITHUB_USER_URL = "https://api.github.com/user";
    private static final String GITHUB_GRAPHQL_URL = "https://api.github.com/graphql";
    private static final String GITHUB_COMMIT_SEARCH_URL = "https://api.github.com/search/commits";
    private static final String USER_AGENT = "gdg-nsec-backend/1.0";

    private final AppProperties appProperties;
    private final RestClient restClient;

    public GitHubOAuthService(AppProperties appProperties) {
        this.appProperties = appProperties;
        this.restClient = RestClient.create();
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
        GitHubProfile profile = fetchProfile(accessToken);
        GitHubStats stats = fetchStats(accessToken, profile.login(), profile.publicRepos());

        user.setGithubId(profile.id());
        user.setGithubUsername(profile.login());
        user.setGithubAccessToken(accessToken);
        user.setGithubRepos(stats.repos());
        user.setGithubCommits(stats.commits());
        user.setGithubContributions(stats.contributions());
        user.setGithubSyncedAt(Instant.now());

        if ((user.getGithubUrl() == null || user.getGithubUrl().isBlank()) && profile.htmlUrl() != null) {
            user.setGithubUrl(profile.htmlUrl());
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
    private GitHubStats fetchStats(String accessToken, String login, int fallbackPublicRepos) {
        int repos = fallbackPublicRepos;
        int graphCommits = 0;
        int contributions = 0;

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
        return new GitHubStats(repos, totalCommits, Math.max(contributions, graphCommits));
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

    private record GitHubProfile(String id, String login, int publicRepos, String htmlUrl) {}

    private record GitHubStats(int repos, int commits, int contributions) {}
}
