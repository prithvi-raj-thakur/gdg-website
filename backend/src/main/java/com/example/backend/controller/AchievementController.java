package com.example.backend.controller;

import com.example.backend.domain.AppUser;
import com.example.backend.domain.CustomBadge;
import com.example.backend.domain.UserBadgeAward;
import com.example.backend.domain.XpSourceType;
import com.example.backend.exception.ApiException;
import com.example.backend.repository.AppUserRepository;
import com.example.backend.repository.CustomBadgeRepository;
import com.example.backend.repository.EventCertificateRepository;
import com.example.backend.repository.EventRegistrationRepository;
import com.example.backend.repository.UserBadgeAwardRepository;
import com.example.backend.repository.XpTransactionRepository;
import com.example.backend.service.JwtService;
import com.example.backend.service.LevelCatalog;
import com.example.backend.service.XpService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/achievements")
public class AchievementController {

    public record BadgeDto(
        UUID id,
        String name,
        String description,
        String icon,
        String color,
        String category,
        int xpReward,
        String imageUrl,
        String coreTeamDomain,
        boolean earned,
        Instant awardedAt
    ) {}

    public record XpTransactionDto(
        UUID id,
        XpSourceType sourceType,
        String description,
        int amount,
        Instant createdAt
    ) {}

    public record AchievementsResponse(
        int totalXp,
        int level,
        String levelName,
        String levelTagline,
        int levelMinXp,
        Integer nextLevelXp,
        Integer nextLevel,
        String nextLevelName,
        long earnedBadgesCount,
        long totalBadgesCount,
        long eventsAttendedCount,
        long certificatesCount,
        List<BadgeDto> badges,
        List<XpTransactionDto> transactions
    ) {}

    private final AppUserRepository userRepository;
    private final XpService xpService;
    private final CustomBadgeRepository badgeRepository;
    private final UserBadgeAwardRepository badgeAwardRepository;
    private final EventRegistrationRepository registrationRepository;
    private final EventCertificateRepository certificateRepository;
    private final XpTransactionRepository xpTransactionRepository;

    public AchievementController(
        AppUserRepository userRepository,
        XpService xpService,
        CustomBadgeRepository badgeRepository,
        UserBadgeAwardRepository badgeAwardRepository,
        EventRegistrationRepository registrationRepository,
        EventCertificateRepository certificateRepository,
        XpTransactionRepository xpTransactionRepository
    ) {
        this.userRepository = userRepository;
        this.xpService = xpService;
        this.badgeRepository = badgeRepository;
        this.badgeAwardRepository = badgeAwardRepository;
        this.registrationRepository = registrationRepository;
        this.certificateRepository = certificateRepository;
        this.xpTransactionRepository = xpTransactionRepository;
    }

    @GetMapping
    @Transactional
    public ResponseEntity<AchievementsResponse> getAchievements(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof JwtService.JwtUserClaims claims)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Please sign in to continue.");
        }

        AppUser user = userRepository.findById(claims.userId())
            .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "User session invalid."));
        user = xpService.reconcileProfileXp(user);

        LevelCatalog.LevelProgress progress = LevelCatalog.resolve(user.getTotalXp());

        Map<UUID, UserBadgeAward> awardByBadge = badgeAwardRepository.findAllByUserIdOrderByAwardedAtDesc(user.getId())
            .stream()
            .collect(Collectors.toMap(
                a -> a.getBadge().getId(),
                Function.identity(),
                (a, b) -> a,
                java.util.LinkedHashMap::new
            ));

        List<BadgeDto> badgeDtos = awardByBadge.values().stream().map(award -> {
            CustomBadge b = award.getBadge();
            String img = b.getImageUrl();
            String resolvedImageUrl = (img != null && img.startsWith("data:"))
                ? "/api/core-team/badges/" + b.getId() + "/image"
                : img;
            return new BadgeDto(
                b.getId(),
                b.getName(),
                b.getDescription(),
                b.getIcon(),
                b.getColor(),
                b.getCategory(),
                b.getXpReward(),
                resolvedImageUrl,
                b.getCoreTeamDomain(),
                true,
                award.getAwardedAt()
            );
        }).toList();

        List<XpTransactionDto> txs = xpTransactionRepository.findAllByUserIdOrderByCreatedAtDesc(user.getId())
            .stream()
            .map(tx -> new XpTransactionDto(
                tx.getId(),
                tx.getSourceType(),
                tx.getDescription(),
                tx.getAmount(),
                tx.getCreatedAt()
            ))
            .toList();

        long earnedCount = badgeDtos.stream().filter(BadgeDto::earned).count();
        long eventsAttended = registrationRepository.countByUserIdAndAttendedTrue(user.getId());
        long certificatesCount = certificateRepository.countByUserId(user.getId());

        return ResponseEntity.ok(new AchievementsResponse(
            progress.totalXp(),
            progress.level(),
            progress.name(),
            progress.tagline(),
            progress.minXp(),
            progress.nextLevelXp(),
            progress.nextLevel(),
            progress.nextLevelName(),
            earnedCount,
            badgeDtos.size(),
            eventsAttended,
            certificatesCount,
            badgeDtos,
            txs
        ));
    }
}
