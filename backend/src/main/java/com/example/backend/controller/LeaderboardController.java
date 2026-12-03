package com.example.backend.controller;

import com.example.backend.domain.AppUser;
import com.example.backend.domain.UserRole;
import com.example.backend.exception.ApiException;
import com.example.backend.repository.AppUserRepository;
import com.example.backend.repository.XpTransactionRepository;
import com.example.backend.service.JwtService;
import com.example.backend.service.LevelCatalog;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.time.ZoneOffset;
import java.time.ZonedDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/leaderboard")
public class LeaderboardController {

    public record LeaderboardEntryDto(
        UUID userId,
        int rank,
        String fullName,
        String avatarUrl,
        String department,
        String collegeYear,
        String headline,
        int xp,
        int totalXp,
        int level,
        String levelName,
        boolean isCurrentUser
    ) {}

    public record LeaderboardResponse(
        String period,
        UUID currentUserId,
        Integer currentUserRank,
        int currentUserXp,
        int totalParticipants,
        List<LeaderboardEntryDto> entries
    ) {}

    private final AppUserRepository userRepository;
    private final XpTransactionRepository xpTransactionRepository;

    public LeaderboardController(
        AppUserRepository userRepository,
        XpTransactionRepository xpTransactionRepository
    ) {
        this.userRepository = userRepository;
        this.xpTransactionRepository = xpTransactionRepository;
    }

    @GetMapping
    public ResponseEntity<LeaderboardResponse> getLeaderboard(
        Authentication authentication,
        @RequestParam(defaultValue = "all") String period
    ) {
        if (authentication == null || !(authentication.getPrincipal() instanceof JwtService.JwtUserClaims claims)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Please sign in to continue.");
        }

        String normalizedPeriod = normalizePeriod(period);
        UUID currentUserId = claims.userId();
        List<AppUser> participants = userRepository.findByRoleOrderByTotalXpDescCreatedAtAsc(UserRole.PARTICIPANT);

        Map<UUID, Integer> periodXpMap = computePeriodXpMap(normalizedPeriod);

        List<AppUser> sorted = new ArrayList<>(participants);
        if (!"all".equals(normalizedPeriod)) {
            sorted.sort(
                Comparator.comparingInt((AppUser u) -> periodXpMap.getOrDefault(u.getId(), 0)).reversed()
                    .thenComparing(Comparator.comparingInt(AppUser::getTotalXp).reversed())
                    .thenComparing(AppUser::getCreatedAt)
            );
        }

        List<LeaderboardEntryDto> entries = new ArrayList<>(sorted.size());
        Integer currentUserRank = null;
        int currentUserXp = 0;

        for (int i = 0; i < sorted.size(); i++) {
            AppUser u = sorted.get(i);
            int rank = i + 1;
            int displayXp = "all".equals(normalizedPeriod)
                ? Math.max(0, u.getTotalXp())
                : periodXpMap.getOrDefault(u.getId(), 0);
            LevelCatalog.LevelProgress levelInfo = LevelCatalog.resolve(u.getTotalXp());
            String avatar = (u.getAvatarData() != null && !u.getAvatarData().isBlank())
                ? u.getAvatarData()
                : u.getAvatarUrl();
            boolean isSelf = u.getId().equals(currentUserId);
            if (isSelf) {
                currentUserRank = rank;
                currentUserXp = displayXp;
            }
            entries.add(new LeaderboardEntryDto(
                u.getId(),
                rank,
                u.getFullName(),
                avatar,
                u.getDepartment(),
                u.getCollegeYear(),
                u.getHeadline(),
                displayXp,
                Math.max(0, u.getTotalXp()),
                levelInfo.level(),
                levelInfo.name(),
                isSelf
            ));
        }

        return ResponseEntity.ok(new LeaderboardResponse(
            normalizedPeriod,
            currentUserId,
            currentUserRank,
            currentUserXp,
            entries.size(),
            entries
        ));
    }

    private Map<UUID, Integer> computePeriodXpMap(String period) {
        if ("all".equals(period)) {
            return Map.of();
        }
        ZonedDateTime nowUtc = ZonedDateTime.now(ZoneOffset.UTC);
        Instant since = "month".equals(period)
            ? nowUtc.withDayOfMonth(1).toLocalDate().atStartOfDay(ZoneOffset.UTC).toInstant()
            : nowUtc.withDayOfYear(1).toLocalDate().atStartOfDay(ZoneOffset.UTC).toInstant();

        List<Object[]> rows = xpTransactionRepository.sumXpByUserSince(since);
        Map<UUID, Integer> totals = new HashMap<>(rows.size());
        for (Object[] row : rows) {
            if (row != null && row.length >= 2 && row[0] instanceof UUID uid && row[1] instanceof Number num) {
                totals.put(uid, Math.max(0, num.intValue()));
            }
        }
        return totals;
    }

    private static String normalizePeriod(String raw) {
        if (raw == null) {
            return "all";
        }
        return switch (raw.trim().toLowerCase(Locale.ROOT)) {
            case "month" -> "month";
            case "year" -> "year";
            default -> "all";
        };
    }
}
