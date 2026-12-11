package com.example.backend;

import com.example.backend.config.AppProperties;
import com.example.backend.config.ProductionConfigValidator;
import com.example.backend.domain.AppUser;
import com.example.backend.domain.AuthProvider;
import com.example.backend.domain.CommunityEvent;
import com.example.backend.domain.CoreTeamStatus;
import com.example.backend.domain.UserRole;
import com.example.backend.repository.AppUserRepository;
import com.example.backend.repository.CommunityEventRepository;
import com.example.backend.repository.EventRegistrationRepository;
import com.example.backend.security.RateLimitService;
import com.example.backend.service.JwtService;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
class ProductionReadinessTests {

    @Autowired private WebApplicationContext context;
    @Autowired private AppUserRepository userRepository;
    @Autowired private CommunityEventRepository eventRepository;
    @Autowired private EventRegistrationRepository registrationRepository;
    @Autowired private RateLimitService rateLimitService;
    @Autowired private JwtService jwtService;

    @Test
    void concurrentEventRegistrationsRespectCapacityWithoutOversubscription() throws Exception {
        MockMvc mockMvc = MockMvcBuilders.webAppContextSetup(context)
            .apply(springSecurity())
            .build();

        CommunityEvent event = new CommunityEvent();
        event.setTitle("Capacity Lock Event");
        event.setDescription("Testing atomic pessimistic lock on event registration.");
        event.setCategory("Workshop");
        event.setEventDate(Instant.now().plus(3, ChronoUnit.DAYS));
        event.setParticipantLimit(2);
        event.setXpReward(20);
        event.setStatus("UPCOMING");
        event.setCoreTeamDomain("Web Development");
        CommunityEvent savedEvent = eventRepository.save(event);

        int totalUsers = 5;
        List<String> tokens = new ArrayList<>();
        for (int i = 0; i < totalUsers; i++) {
            AppUser u = new AppUser();
            u.setEmail("cap-user-" + i + "-" + UUID.randomUUID() + "@nsec.ac.in");
            u.setFullName("Capacity User " + i);
            u.setRole(UserRole.PARTICIPANT);
            u.setAuthProvider(AuthProvider.LOCAL);
            u.setEmailVerified(true);
            AppUser savedUser = userRepository.save(u);
            tokens.add(jwtService.generateUserToken(savedUser, false));
        }

        ExecutorService pool = Executors.newFixedThreadPool(totalUsers);
        CountDownLatch ready = new CountDownLatch(totalUsers);
        CountDownLatch start = new CountDownLatch(1);
        List<Future<Integer>> futures = new ArrayList<>();

        for (String token : tokens) {
            futures.add(pool.submit(() -> {
                ready.countDown();
                start.await(5, TimeUnit.SECONDS);
                return mockMvc.perform(post("/api/events/" + savedEvent.getId() + "/register")
                        .cookie(new Cookie("gdg_token", token)))
                    .andReturn()
                    .getResponse()
                    .getStatus();
            }));
        }

        assertTrue(ready.await(5, TimeUnit.SECONDS));
        start.countDown();

        int okCount = 0;
        int conflictCount = 0;
        for (Future<Integer> f : futures) {
            int status = f.get(10, TimeUnit.SECONDS);
            if (status == 200) okCount++;
            else if (status == 409) conflictCount++;
            else fail("Unexpected registration status: " + status);
        }
        pool.shutdown();

        assertEquals(2, okCount);
        assertEquals(3, conflictCount);
        assertEquals(2L, registrationRepository.countByEventId(savedEvent.getId()));
    }

    @Test
    void registrationAfterDeadlineReturnsConflict() throws Exception {
        MockMvc mockMvc = MockMvcBuilders.webAppContextSetup(context)
            .apply(springSecurity())
            .build();

        CommunityEvent event = new CommunityEvent();
        event.setTitle("Expired Deadline Event");
        event.setDescription("Testing deadline guard.");
        event.setCategory("Workshop");
        event.setEventDate(Instant.now().plus(2, ChronoUnit.DAYS));
        event.setRegistrationDeadline(Instant.now().minus(1, ChronoUnit.HOURS));
        event.setStatus("UPCOMING");
        CommunityEvent savedEvent = eventRepository.save(event);

        AppUser user = new AppUser();
        user.setEmail("deadline-" + UUID.randomUUID() + "@nsec.ac.in");
        user.setFullName("Deadline User");
        user.setRole(UserRole.PARTICIPANT);
        user.setAuthProvider(AuthProvider.LOCAL);
        user.setEmailVerified(true);
        user = userRepository.save(user);
        String token = jwtService.generateUserToken(user, false);

        mockMvc.perform(post("/api/events/" + savedEvent.getId() + "/register")
                .cookie(new Cookie("gdg_token", token)))
            .andExpect(status().isConflict())
            .andExpect(jsonPath("$.code").value("REGISTRATION_CLOSED"));
    }

    @Test
    void actuatorEndpointsAndRoleIsolationWorkCorrectly() throws Exception {
        MockMvc mockMvc = MockMvcBuilders.webAppContextSetup(context)
            .apply(springSecurity())
            .build();

        mockMvc.perform(get("/actuator/health")).andExpect(status().isOk());
        mockMvc.perform(get("/actuator/info")).andExpect(status().isOk());
        mockMvc.perform(get("/actuator/metrics")).andExpect(status().isUnauthorized());

        AppUser student = new AppUser();
        student.setEmail("student-sec-" + UUID.randomUUID() + "@nsec.ac.in");
        student.setFullName("Student Sec");
        student.setRole(UserRole.PARTICIPANT);
        student.setAuthProvider(AuthProvider.LOCAL);
        student.setEmailVerified(true);
        student = userRepository.save(student);
        String studentToken = jwtService.generateUserToken(student, false);

        mockMvc.perform(get("/actuator/metrics").cookie(new Cookie("gdg_token", studentToken)))
            .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/admin/overview-stats").cookie(new Cookie("gdg_token", studentToken)))
            .andExpect(status().isForbidden());

        AppUser admin = new AppUser();
        admin.setEmail("admin-sec-" + UUID.randomUUID() + "@nsec.ac.in");
        admin.setFullName("Admin Sec");
        admin.setRole(UserRole.ADMIN);
        admin.setAuthProvider(AuthProvider.LOCAL);
        admin.setEmailVerified(true);
        admin.setCoreTeamStatus(CoreTeamStatus.APPROVED);
        admin = userRepository.save(admin);
        String adminToken = jwtService.generateUserToken(admin, false);

        mockMvc.perform(get("/actuator/metrics").cookie(new Cookie("gdg_token", adminToken)))
            .andExpect(status().isOk());
    }

    @Test
    void invalidUuidPathParameterReturns400Not500() throws Exception {
        MockMvc mockMvc = MockMvcBuilders.webAppContextSetup(context)
            .apply(springSecurity())
            .build();

        AppUser student = new AppUser();
        student.setEmail("badid-" + UUID.randomUUID() + "@nsec.ac.in");
        student.setFullName("Bad Id User");
        student.setRole(UserRole.PARTICIPANT);
        student.setAuthProvider(AuthProvider.LOCAL);
        student.setEmailVerified(true);
        student = userRepository.save(student);
        String token = jwtService.generateUserToken(student, false);

        mockMvc.perform(post("/api/events/not-a-valid-uuid/register")
                .cookie(new Cookie("gdg_token", token)))
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.code").value("INVALID_PARAMETER"));
    }

    @Test
    void productionConfigValidatorRejectsWeakSecrets() {
        AppProperties props = new AppProperties();
        props.setFrontendUrl("https://gdg-nsec.vercel.app");
        props.getJwt().setSecret("dev-only-change-this-jwt-secret-to-at-least-32-characters");

        MockEnvironment env = new MockEnvironment()
            .withProperty("spring.datasource.url", "jdbc:postgresql://ep-pooler.neon.tech/neondb?sslmode=require");

        ProductionConfigValidator validator = new ProductionConfigValidator(props, env);
        assertThrows(IllegalStateException.class, () -> validator.run(null));

        props.getJwt().setSecret("prod-strong-random-secret-key-at-least-32-bytes-long");
        assertDoesNotThrow(() -> validator.run(null));
    }

    @Test
    void rateLimitingEnforcesLoginLimitAndSkipsOptionsPreflight() throws Exception {
        rateLimitService.clearBuckets();
        MockMvc mockMvc = MockMvcBuilders.webAppContextSetup(context)
            .apply(springSecurity())
            .build();

        String ip = "198.51.100.210";
        String body = "{\"email\":\"nobody@nsec.ac.in\",\"password\":\"wrongpass123\"}";
        for (int i = 0; i < 5; i++) {
            mockMvc.perform(post("/api/auth/participant/login")
                    .contentType("application/json")
                    .content(body)
                    .with(req -> {
                        req.setRemoteAddr(ip);
                        return req;
                    }))
                .andExpect(status().isUnauthorized())
                .andExpect(header().string("X-RateLimit-Limit", "5"));
        }

        mockMvc.perform(post("/api/auth/participant/login")
                .contentType("application/json")
                .content(body)
                .with(req -> {
                    req.setRemoteAddr(ip);
                    return req;
                }))
            .andExpect(status().isTooManyRequests())
            .andExpect(header().exists("Retry-After"))
            .andExpect(header().string("X-RateLimit-Remaining", "0"))
            .andExpect(jsonPath("$.status").value(429));

        mockMvc.perform(options("/api/auth/participant/login")
                .header("Origin", "http://localhost:3000")
                .header("Access-Control-Request-Method", "POST")
                .with(req -> {
                    req.setRemoteAddr(ip);
                    return req;
                }))
            .andExpect(status().isOk())
            .andExpect(header().doesNotExist("X-RateLimit-Limit"));
    }

    @Test
    void findUsersNeedingGithubSyncSelectsOnlyStaleConnectedUsersAndAuthMeReturnsCachedStatsWhenFresh() throws Exception {
        MockMvc mockMvc = MockMvcBuilders.webAppContextSetup(context)
            .apply(springSecurity())
            .build();

        AppUser stale = new AppUser();
        stale.setFullName("Stale GitHub User");
        stale.setEmail("stale-gh-" + UUID.randomUUID() + "@nsec.ac.in");
        stale.setRole(UserRole.PARTICIPANT);
        stale.setAuthProvider(AuthProvider.LOCAL);
        stale.setEmailVerified(true);
        stale.setGithubId("101");
        stale.setGithubUsername("stale-dev");
        stale.setGithubAccessToken("gho_stale_token");
        stale.setGithubRepos(10);
        stale.setGithubCommits(200);
        stale.setGithubContributions(150);
        stale.setGithubSyncedAt(Instant.now().minus(49, ChronoUnit.HOURS));
        stale = userRepository.save(stale);

        AppUser fresh = new AppUser();
        fresh.setFullName("Fresh GitHub User");
        fresh.setEmail("fresh-gh-" + UUID.randomUUID() + "@nsec.ac.in");
        fresh.setRole(UserRole.PARTICIPANT);
        fresh.setAuthProvider(AuthProvider.LOCAL);
        fresh.setEmailVerified(true);
        fresh.setGithubId("102");
        fresh.setGithubUsername("fresh-dev");
        fresh.setGithubAccessToken("gho_fresh_token");
        fresh.setGithubRepos(29);
        fresh.setGithubCommits(667);
        fresh.setGithubContributions(526);
        fresh.setGithubSyncedAt(Instant.now().minus(6, ChronoUnit.HOURS));
        fresh = userRepository.save(fresh);

        List<UUID> dueIds = userRepository.findUsersNeedingGithubSync(Instant.now().minus(48, ChronoUnit.HOURS))
            .stream()
            .map(AppUser::getId)
            .toList();
        assertTrue(dueIds.contains(stale.getId()));
        assertFalse(dueIds.contains(fresh.getId()));

        String freshToken = jwtService.generateUserToken(fresh, false);
        mockMvc.perform(get("/api/auth/me")
                .cookie(new Cookie("gdg_token", freshToken)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.githubRepos").value(29))
            .andExpect(jsonPath("$.githubCommits").value(667))
            .andExpect(jsonPath("$.githubContributions").value(526));
    }
}
