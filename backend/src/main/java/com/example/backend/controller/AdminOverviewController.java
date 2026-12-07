package com.example.backend.controller;

import com.example.backend.domain.UserRole;
import com.example.backend.exception.ApiException;
import com.example.backend.service.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.sql.Timestamp;
import java.time.Instant;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin")
public class AdminOverviewController {

    public record GrowthSeriesDto(
        List<String> labels,
        List<Long> members,
        List<Long> registrations
    ) {}

    public record ParticipationBucketDto(
        long attended,
        long registered,
        long noShow
    ) {}

    public record TopContributorDto(
        UUID id,
        String fullName,
        String department,
        int xp
    ) {}

    public record AdminOverviewStatsDto(
        String period,
        long totalCommunity,
        int communityGrowthPct,
        long eventsConducted,
        int eventsGrowthPct,
        long totalRegistrations,
        int registrationsGrowthPct,
        long certificatesIssued,
        int certificatesGrowthPct,
        GrowthSeriesDto thisYearGrowth,
        GrowthSeriesDto lastYearGrowth,
        ParticipationBucketDto thisMonthParticipation,
        ParticipationBucketDto lastMonthParticipation,
        List<TopContributorDto> topContributors
    ) {}

    private final JdbcTemplate jdbcTemplate;

    public AdminOverviewController(JdbcTemplate jdbcTemplate) {
        this.jdbcTemplate = jdbcTemplate;
    }

    @GetMapping("/overview-stats")
    public ResponseEntity<AdminOverviewStatsDto> getOverviewStats(
        Authentication authentication,
        @RequestParam(defaultValue = "month") String period
    ) {
        requireAdmin(authentication);

        String normalizedPeriod = normalizePeriod(period);
        Instant now = Instant.now();
        Instant monthStart = now.minus(30, ChronoUnit.DAYS);
        Instant prevMonthStart = now.minus(60, ChronoUnit.DAYS);

        // 1. Total community: all website registrations (PARTICIPANT + CORE_TEAM) + monthly growth/degrowth
        long totalCommunity = queryCount(
            "SELECT COUNT(*) FROM app_users WHERE role IN ('PARTICIPANT', 'CORE_TEAM')"
        );
        long currMonthUsers = queryCount(
            "SELECT COUNT(*) FROM app_users WHERE role IN ('PARTICIPANT', 'CORE_TEAM') AND created_at >= ? AND created_at <= ?",
            Timestamp.from(monthStart),
            Timestamp.from(now)
        );
        long prevMonthUsers = queryCount(
            "SELECT COUNT(*) FROM app_users WHERE role IN ('PARTICIPANT', 'CORE_TEAM') AND created_at >= ? AND created_at < ?",
            Timestamp.from(prevMonthStart),
            Timestamp.from(monthStart)
        );
        int communityGrowthPct = computeGrowthPct(currMonthUsers, prevMonthUsers);

        // 2-4. Events conducted, total registrations, certificates issued filtered by period (month | year | lifetime)
        long eventsConducted;
        int eventsGrowthPct;
        long totalRegistrations;
        int registrationsGrowthPct;
        long certificatesIssued;
        int certificatesGrowthPct;

        if ("lifetime".equals(normalizedPeriod)) {
            eventsConducted = queryCount(
                "SELECT COUNT(*) FROM community_events WHERE event_date <= ?",
                Timestamp.from(now)
            );
            long currMonthEvents = queryCount(
                "SELECT COUNT(*) FROM community_events WHERE event_date >= ? AND event_date <= ?",
                Timestamp.from(monthStart),
                Timestamp.from(now)
            );
            long prevMonthEvents = queryCount(
                "SELECT COUNT(*) FROM community_events WHERE event_date >= ? AND event_date < ?",
                Timestamp.from(prevMonthStart),
                Timestamp.from(monthStart)
            );
            eventsGrowthPct = computeGrowthPct(currMonthEvents, prevMonthEvents);

            totalRegistrations = queryCount("SELECT COUNT(*) FROM event_registrations");
            long currMonthRegs = queryCount(
                "SELECT COUNT(*) FROM event_registrations WHERE registered_at >= ? AND registered_at <= ?",
                Timestamp.from(monthStart),
                Timestamp.from(now)
            );
            long prevMonthRegs = queryCount(
                "SELECT COUNT(*) FROM event_registrations WHERE registered_at >= ? AND registered_at < ?",
                Timestamp.from(prevMonthStart),
                Timestamp.from(monthStart)
            );
            registrationsGrowthPct = computeGrowthPct(currMonthRegs, prevMonthRegs);

            certificatesIssued = queryCount("SELECT COUNT(*) FROM event_certificates");
            long currMonthCerts = queryCount(
                "SELECT COUNT(*) FROM event_certificates WHERE issued_at >= ? AND issued_at <= ?",
                Timestamp.from(monthStart),
                Timestamp.from(now)
            );
            long prevMonthCerts = queryCount(
                "SELECT COUNT(*) FROM event_certificates WHERE issued_at >= ? AND issued_at < ?",
                Timestamp.from(prevMonthStart),
                Timestamp.from(monthStart)
            );
            certificatesGrowthPct = computeGrowthPct(currMonthCerts, prevMonthCerts);
        } else {
            long days = "year".equals(normalizedPeriod) ? 365L : 30L;
            Instant since = now.minus(days, ChronoUnit.DAYS);
            Instant prevSince = since.minus(days, ChronoUnit.DAYS);

            eventsConducted = queryCount(
                "SELECT COUNT(*) FROM community_events WHERE event_date >= ? AND event_date <= ?",
                Timestamp.from(since),
                Timestamp.from(now)
            );
            long prevEvents = queryCount(
                "SELECT COUNT(*) FROM community_events WHERE event_date >= ? AND event_date < ?",
                Timestamp.from(prevSince),
                Timestamp.from(since)
            );
            eventsGrowthPct = computeGrowthPct(eventsConducted, prevEvents);

            totalRegistrations = queryCount(
                "SELECT COUNT(*) FROM event_registrations WHERE registered_at >= ? AND registered_at <= ?",
                Timestamp.from(since),
                Timestamp.from(now)
            );
            long prevRegs = queryCount(
                "SELECT COUNT(*) FROM event_registrations WHERE registered_at >= ? AND registered_at < ?",
                Timestamp.from(prevSince),
                Timestamp.from(since)
            );
            registrationsGrowthPct = computeGrowthPct(totalRegistrations, prevRegs);

            certificatesIssued = queryCount(
                "SELECT COUNT(*) FROM event_certificates WHERE issued_at >= ? AND issued_at <= ?",
                Timestamp.from(since),
                Timestamp.from(now)
            );
            long prevCerts = queryCount(
                "SELECT COUNT(*) FROM event_certificates WHERE issued_at >= ? AND issued_at < ?",
                Timestamp.from(prevSince),
                Timestamp.from(since)
            );
            certificatesGrowthPct = computeGrowthPct(certificatesIssued, prevCerts);
        }

        // 5. Community Growth (trailing 7 months for This Year vs 12 months earlier for Last Year)
        ZoneId zone = ZoneId.of("Asia/Kolkata");
        YearMonth currentYm = YearMonth.from(LocalDate.now(zone));
        GrowthSeriesDto thisYearGrowth = buildGrowthSeries(currentYm, 7, zone);
        GrowthSeriesDto lastYearGrowth = buildGrowthSeries(currentYm.minusYears(1), 7, zone);

        // 6. Event Participation (This Month = last 30d, Last Month = 30d..60d ago)
        ParticipationBucketDto thisMonthPart = buildParticipationBucket(monthStart, now);
        ParticipationBucketDto lastMonthPart = buildParticipationBucket(prevMonthStart, monthStart);

        // 7. Top Contributors (Students with highest XP)
        List<TopContributorDto> topContributors = jdbcTemplate.query(
            "SELECT id, full_name, department, total_xp FROM app_users WHERE role = 'PARTICIPANT' ORDER BY total_xp DESC, created_at ASC LIMIT 5",
            (rs, rowNum) -> new TopContributorDto(
                UUID.fromString(rs.getString("id")),
                rs.getString("full_name"),
                rs.getString("department"),
                rs.getInt("total_xp")
            )
        );

        return ResponseEntity.ok(new AdminOverviewStatsDto(
            normalizedPeriod,
            totalCommunity,
            communityGrowthPct,
            eventsConducted,
            eventsGrowthPct,
            totalRegistrations,
            registrationsGrowthPct,
            certificatesIssued,
            certificatesGrowthPct,
            thisYearGrowth,
            lastYearGrowth,
            thisMonthPart,
            lastMonthPart,
            topContributors
        ));
    }

    private GrowthSeriesDto buildGrowthSeries(YearMonth endMonth, int count, ZoneId zone) {
        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("MMM", Locale.ENGLISH);
        List<String> labels = new ArrayList<>();
        List<Long> members = new ArrayList<>();
        List<Long> registrations = new ArrayList<>();

        for (int i = count - 1; i >= 0; i--) {
            YearMonth ym = endMonth.minusMonths(i);
            Instant monthEnd = ym.plusMonths(1).atDay(1).atStartOfDay(zone).toInstant();
            Instant monthBegin = ym.atDay(1).atStartOfDay(zone).toInstant();

            labels.add(ym.atDay(1).format(fmt));
            members.add(queryCount(
                "SELECT COUNT(*) FROM app_users WHERE role IN ('PARTICIPANT', 'CORE_TEAM') AND created_at < ?",
                Timestamp.from(monthEnd)
            ));
            registrations.add(queryCount(
                "SELECT COUNT(*) FROM event_registrations WHERE registered_at >= ? AND registered_at < ?",
                Timestamp.from(monthBegin),
                Timestamp.from(monthEnd)
            ));
        }

        return new GrowthSeriesDto(labels, members, registrations);
    }

    private ParticipationBucketDto buildParticipationBucket(Instant from, Instant to) {
        long registered = queryCount(
            "SELECT COUNT(*) FROM event_registrations WHERE registered_at >= ? AND registered_at <= ?",
            Timestamp.from(from),
            Timestamp.from(to)
        );
        long attended = queryCount(
            "SELECT COUNT(*) FROM event_registrations WHERE attended = TRUE AND registered_at >= ? AND registered_at <= ?",
            Timestamp.from(from),
            Timestamp.from(to)
        );
        long noShow = Math.max(0L, registered - attended);
        return new ParticipationBucketDto(attended, registered, noShow);
    }

    private long queryCount(String sql, Object... args) {
        Long count = jdbcTemplate.queryForObject(sql, Long.class, args);
        return count != null ? count : 0L;
    }

    private static int computeGrowthPct(long current, long previous) {
        if (previous <= 0) {
            return current > 0 ? 100 : 0;
        }
        return (int) Math.round(((current - previous) * 100.0) / previous);
    }

    private static String normalizePeriod(String raw) {
        if (raw == null) return "month";
        String lower = raw.trim().toLowerCase();
        if ("year".equals(lower)) return "year";
        if ("lifetime".equals(lower)) return "lifetime";
        return "month";
    }

    private static void requireAdmin(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof JwtService.JwtUserClaims claims)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Please sign in as Admin.");
        }
        if (claims.role() != UserRole.ADMIN) {
            throw new ApiException(HttpStatus.FORBIDDEN, "FORBIDDEN", "Only Admin can access this resource.");
        }
    }
}
