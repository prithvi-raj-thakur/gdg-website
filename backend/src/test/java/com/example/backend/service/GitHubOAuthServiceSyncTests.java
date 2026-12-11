package com.example.backend.service;

import com.example.backend.config.AppProperties;
import com.example.backend.domain.AppUser;
import com.example.backend.repository.AppUserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import java.time.Duration;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

class GitHubOAuthServiceSyncTests {

    private AppProperties appProperties;
    private AppUserRepository userRepository;
    private MockRestServiceServer mockServer;
    private GitHubOAuthService service;

    @BeforeEach
    void setUp() {
        appProperties = new AppProperties();
        appProperties.getGithub().setAutoSyncEnabled(true);
        appProperties.getGithub().setStatsSyncInterval(Duration.ofDays(2));

        userRepository = mock(AppUserRepository.class);
        when(userRepository.save(any(AppUser.class))).thenAnswer(inv -> inv.getArgument(0));

        RestClient.Builder builder = RestClient.builder();
        mockServer = MockRestServiceServer.bindTo(builder).build();
        service = new GitHubOAuthService(appProperties, userRepository, builder.build());
    }

    @Test
    void skipsRefreshWhenSyncedWithinTwoDays() {
        Instant recentSync = Instant.now().minus(24, ChronoUnit.HOURS);
        AppUser user = connectedUser("gho_recent", recentSync, 29, 667, 526);

        AppUser result = service.refreshUserStatsIfStale(user);

        assertEquals(29, result.getGithubRepos());
        assertEquals(667, result.getGithubCommits());
        assertEquals(526, result.getGithubContributions());
        assertEquals(recentSync, result.getGithubSyncedAt());
        verify(userRepository, never()).save(any());
        mockServer.verify();
    }

    @Test
    void refreshesStatsAutomaticallyOnceTwoDaysHaveElapsed() {
        Instant staleSync = Instant.now().minus(49, ChronoUnit.HOURS);
        AppUser user = connectedUser("gho_valid_token", staleSync, 29, 667, 526);

        mockSuccessfulGitHubResponses("gho_valid_token", "octocat", 34, 500, 580, 710);

        AppUser updated = service.refreshUserStatsIfStale(user);

        assertEquals(34, updated.getGithubRepos());
        assertEquals(710, updated.getGithubCommits());
        assertEquals(580, updated.getGithubContributions());
        assertTrue(updated.getGithubSyncedAt().isAfter(staleSync));
        verify(userRepository, times(1)).save(user);
        mockServer.verify();
    }

    @Test
    void scheduledSweepRefreshesDueUsersAndPreservesStatsOnTransientFailure() {
        Instant staleSync = Instant.now().minus(3, ChronoUnit.DAYS);
        AppUser healthyUser = connectedUser("gho_ok", staleSync, 10, 100, 80);
        AppUser failingUser = connectedUser("gho_down", staleSync, 29, 667, 526);

        when(userRepository.findUsersNeedingGithubSync(any(Instant.class)))
            .thenReturn(List.of(healthyUser, failingUser));

        mockSuccessfulGitHubResponses("gho_ok", "dev1", 12, 80, 95, 115);
        mockServer.expect(requestTo("https://api.github.com/user"))
            .andExpect(method(HttpMethod.GET))
            .andExpect(header("Authorization", "Bearer gho_down"))
            .andRespond(withStatus(HttpStatus.BAD_GATEWAY));

        service.refreshDueConnectedUsers();

        assertEquals(12, healthyUser.getGithubRepos());
        assertEquals(115, healthyUser.getGithubCommits());
        assertEquals(95, healthyUser.getGithubContributions());
        assertTrue(healthyUser.getGithubSyncedAt().isAfter(staleSync));

        assertEquals(29, failingUser.getGithubRepos());
        assertEquals(667, failingUser.getGithubCommits());
        assertEquals(526, failingUser.getGithubContributions());
        assertEquals(staleSync, failingUser.getGithubSyncedAt());

        // Immediate follow-up call hits cooldown without making another HTTP call
        service.refreshUserStatsIfStale(failingUser);

        verify(userRepository, times(1)).save(healthyUser);
        verify(userRepository, never()).save(failingUser);
        mockServer.verify();
    }

    @Test
    void unauthorizedGitHubTokenEntersCooldownWithoutThrowingOrClearingStats() {
        Instant staleSync = Instant.now().minus(5, ChronoUnit.DAYS);
        AppUser user = connectedUser("gho_revoked", staleSync, 29, 667, 526);

        mockServer.expect(requestTo("https://api.github.com/user"))
            .andExpect(method(HttpMethod.GET))
            .andExpect(header("Authorization", "Bearer gho_revoked"))
            .andRespond(withStatus(HttpStatus.UNAUTHORIZED));

        AppUser result = assertDoesNotThrow(() -> service.refreshUserStatsIfStale(user));

        assertEquals(29, result.getGithubRepos());
        assertEquals(667, result.getGithubCommits());
        assertEquals(526, result.getGithubContributions());
        assertEquals(staleSync, result.getGithubSyncedAt());

        // Second call respects 401 cooldown and skips HTTP call
        service.refreshUserStatsIfStale(user);

        verify(userRepository, never()).save(any());
        mockServer.verify();
    }

    private AppUser connectedUser(String token, Instant syncedAt, int repos, int commits, int contributions) {
        AppUser user = new AppUser();
        user.setId(UUID.randomUUID());
        user.setFullName("Test Student");
        user.setEmail("student+" + user.getId() + "@nsec.ac.in");
        user.setGithubId("12345");
        user.setGithubUsername("octocat");
        user.setGithubAccessToken(token);
        user.setGithubRepos(repos);
        user.setGithubCommits(commits);
        user.setGithubContributions(contributions);
        user.setGithubSyncedAt(syncedAt);
        return user;
    }

    private void mockSuccessfulGitHubResponses(
        String token,
        String login,
        int repos,
        int commitContributions,
        int calendarContributions,
        int searchCommitCount
    ) {
        mockServer.expect(requestTo("https://api.github.com/user"))
            .andExpect(method(HttpMethod.GET))
            .andExpect(header("Authorization", "Bearer " + token))
            .andRespond(withSuccess("""
                {"id": 12345, "login": "%s", "public_repos": %d, "html_url": "https://github.com/%s"}
                """.formatted(login, repos, login), MediaType.APPLICATION_JSON));

        mockServer.expect(requestTo("https://api.github.com/graphql"))
            .andExpect(method(HttpMethod.POST))
            .andExpect(header("Authorization", "Bearer " + token))
            .andRespond(withSuccess("""
                {
                  "data": {
                    "viewer": {
                      "repositories": {"totalCount": %d},
                      "contributionsCollection": {
                        "totalCommitContributions": %d,
                        "restrictedContributionsCount": 0,
                        "contributionCalendar": {"totalContributions": %d}
                      }
                    }
                  }
                }
                """.formatted(repos, commitContributions, calendarContributions), MediaType.APPLICATION_JSON));

        mockServer.expect(requestTo("https://api.github.com/search/commits?q=author:" + login + "&per_page=1"))
            .andExpect(method(HttpMethod.GET))
            .andExpect(header("Authorization", "Bearer " + token))
            .andRespond(withSuccess("""
                {"total_count": %d}
                """.formatted(searchCommitCount), MediaType.APPLICATION_JSON));
    }
}
