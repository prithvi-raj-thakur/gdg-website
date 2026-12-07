package com.example.backend;

import com.example.backend.controller.LeaderboardController;
import com.example.backend.domain.AppUser;
import com.example.backend.domain.CommunityEvent;
import com.example.backend.domain.CustomBadge;
import com.example.backend.domain.UserRole;
import com.example.backend.repository.AppUserRepository;
import com.example.backend.repository.CommunityEventRepository;
import com.example.backend.repository.CustomBadgeRepository;
import com.example.backend.repository.EventCertificateRepository;
import com.example.backend.repository.EventRegistrationRepository;
import com.example.backend.repository.UserBadgeAwardRepository;
import com.example.backend.repository.UserNotificationRepository;
import com.example.backend.repository.XpTransactionRepository;
import com.example.backend.service.JwtService;
import com.example.backend.service.LevelCatalog;
import com.example.backend.service.XpService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;

import java.time.Instant;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
class XpAndLeaderboardIntegrationTests {

    @Autowired private AppUserRepository userRepository;
    @Autowired private XpTransactionRepository xpTransactionRepository;
    @Autowired private CommunityEventRepository eventRepository;
    @Autowired private EventRegistrationRepository registrationRepository;
    @Autowired private EventCertificateRepository certificateRepository;
    @Autowired private UserNotificationRepository notificationRepository;
    @Autowired private CustomBadgeRepository badgeRepository;
    @Autowired private UserBadgeAwardRepository badgeAwardRepository;
    @Autowired private XpService xpService;
    @Autowired private LeaderboardController leaderboardController;

    @BeforeEach
    void cleanup() {
        notificationRepository.deleteAll();
        certificateRepository.deleteAll();
        badgeAwardRepository.deleteAll();
        registrationRepository.deleteAll();
        xpTransactionRepository.deleteAll();
        badgeRepository.deleteAll();
        eventRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    void awardsProfileXpWithoutDuplicatesOnEditsOrReconnect() {
        AppUser user = createParticipant("Alice", "alice@nsec.ac.in");

        user.setGithubId("gh-101");
        user.setGithubUsername("alice-dev");
        user.setGithubUrl("https://github.com/alice-dev");
        user.setLinkedinUrl("https://linkedin.com/in/alice");
        user = userRepository.save(user);
        user = xpService.reconcileProfileXp(user);
        assertEquals(30, user.getTotalXp());

        // Disconnect GitHub and edit/clear links -> XP must not disappear or increase when edited
        user.setGithubId(null);
        user.setGithubUsername(null);
        user.setGithubUrl("https://github.com/alice-updated");
        user.setLinkedinUrl(null);
        user = userRepository.save(user);
        user = xpService.reconcileProfileXp(user);
        assertEquals(30, user.getTotalXp());

        // Reconnect GitHub and re-add LinkedIn -> still 30 XP; adding Instagram/YouTube/Website adds +15
        user.setGithubId("gh-101");
        user.setGithubUsername("alice-dev");
        user.setLinkedinUrl("https://linkedin.com/in/alice-2");
        user.setInstagramUrl("https://instagram.com/alice");
        user.setYoutubeUrl("https://youtube.com/@alice");
        user.setWebsiteUrl("https://alice.dev");
        user = userRepository.save(user);
        user = xpService.reconcileProfileXp(user);
        assertEquals(45, user.getTotalXp());
        assertEquals(6, xpTransactionRepository.findAllByUserIdOrderByCreatedAtDesc(user.getId()).size());
    }

    @Test
    void awardsCustomEventAndBadgeXpOnce() {
        AppUser user = createParticipant("Bob", "bob@nsec.ac.in");

        CommunityEvent event = new CommunityEvent();
        event.setTitle("Build with Gemini");
        event.setCategory("workshop");
        event.setEventDate(Instant.now());
        event.setXpReward(75);
        event = eventRepository.save(event);

        CustomBadge badge = new CustomBadge();
        badge.setName("Cloud Pioneer");
        badge.setXpReward(40);
        badge = badgeRepository.save(badge);

        user = xpService.awardEventAttendance(event.getId(), user.getId());
        user = xpService.awardEventAttendance(event.getId(), user.getId());
        user = xpService.awardBadge(badge.getId(), user.getId());
        user = xpService.awardBadge(badge.getId(), user.getId());

        assertEquals(115, user.getTotalXp());
        assertEquals(1L, registrationRepository.countByUserIdAndAttendedTrue(user.getId()));
        assertEquals(1L, badgeAwardRepository.countByUserId(user.getId()));
        assertEquals(2, xpTransactionRepository.findAllByUserIdOrderByCreatedAtDesc(user.getId()).size());
    }

    @Test
    void resolvesSevenLevelsAcrossBoundaries() {
        assertEquals(1, LevelCatalog.resolve(0).level());
        assertEquals("Curious Spark", LevelCatalog.resolve(0).name());
        assertEquals(100, LevelCatalog.resolve(0).nextLevelXp());
        assertEquals(1, LevelCatalog.resolve(99).level());

        assertEquals(2, LevelCatalog.resolve(100).level());
        assertEquals("Code Tinkerer", LevelCatalog.resolve(100).name());

        assertEquals(3, LevelCatalog.resolve(250).level());
        assertEquals("Stack Builder", LevelCatalog.resolve(250).name());

        assertEquals(4, LevelCatalog.resolve(500).level());
        assertEquals("Open Contributor", LevelCatalog.resolve(500).name());

        assertEquals(5, LevelCatalog.resolve(850).level());
        assertEquals("Cloud Pathfinder", LevelCatalog.resolve(850).name());

        assertEquals(6, LevelCatalog.resolve(1300).level());
        assertEquals("GDG Trailblazer", LevelCatalog.resolve(1300).name());

        LevelCatalog.LevelProgress max = LevelCatalog.resolve(2000);
        assertEquals(7, max.level());
        assertEquals("Campus Legend", max.name());
        assertNull(max.nextLevelXp());
    }

    @Test
    void computesRealLeaderboardExcludingAdmins() {
        AppUser first = createParticipant("Diya", "diya@nsec.ac.in");
        first.setGithubId("gh-diya");
        first = userRepository.save(first);
        first = xpService.reconcileProfileXp(first); // 20 XP

        AppUser second = createParticipant("Rohan", "rohan@nsec.ac.in");
        second.setGithubId("gh-rohan");
        second.setLinkedinUrl("https://linkedin.com/in/rohan");
        second = userRepository.save(second);
        second = xpService.reconcileProfileXp(second); // 25 XP

        AppUser admin = new AppUser();
        admin.setFullName("Admin User");
        admin.setEmail("admin@nsec.ac.in");
        admin.setRole(UserRole.ADMIN);
        admin.setTotalXp(9999);
        userRepository.save(admin);

        var auth = new UsernamePasswordAuthenticationToken(
            new JwtService.JwtUserClaims(first.getId(), first.getEmail(), first.getRole()),
            null,
            List.of()
        );

        var allBoard = leaderboardController.getLeaderboard(auth, "all").getBody();
        assertNotNull(allBoard);
        assertEquals(2, allBoard.entries().size());
        assertEquals("Rohan", allBoard.entries().get(0).fullName());
        assertEquals(25, allBoard.entries().get(0).xp());
        assertEquals("Diya", allBoard.entries().get(1).fullName());
        assertEquals(2, allBoard.currentUserRank());

        var monthBoard = leaderboardController.getLeaderboard(auth, "month").getBody();
        assertNotNull(monthBoard);
        assertEquals(2, monthBoard.entries().size());
        assertEquals(25, monthBoard.entries().get(0).xp());
    }

    private AppUser createParticipant(String name, String email) {
        AppUser user = new AppUser();
        user.setFullName(name);
        user.setEmail(email);
        user.setRole(UserRole.PARTICIPANT);
        return userRepository.save(user);
    }
}
