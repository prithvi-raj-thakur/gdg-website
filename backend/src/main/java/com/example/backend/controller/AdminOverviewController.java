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
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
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

    public record CoreTeamLeaderboardItemDto(
        String domain,
        long eventsCount,
        long totalRegistrations,
        long totalAttended
    ) {}

    public record IssuedCertificateTemplateDto(
        UUID eventId,
        String eventTitle,
        String eventCategory,
        String coreTeamDomain,
        String certificateType,
        String templateImage,
        long issuedCount,
        Instant lastIssuedAt,
        int nameX,
        int nameY,
        String nameColor,
        int fontScale,
        String qrPosition
    ) {}

    public record CoreTeamCertificateLeaderboardItemDto(
        String domain,
        long certificatesIssued,
        long eventsCount
    ) {}

    public record AdminCertificatesOverviewDto(
        List<IssuedCertificateTemplateDto> issuedTemplates,
        List<CoreTeamCertificateLeaderboardItemDto> coreTeamLeaderboard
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
        GrowthSeriesDto thisMonthGrowth,
        GrowthSeriesDto thisYearGrowth,
        GrowthSeriesDto lifetimeGrowth,
        ParticipationBucketDto thisMonthParticipation,
        ParticipationBucketDto thisYearParticipation,
        ParticipationBucketDto lifetimeParticipation,
        long lifetimeRegistrations,
        List<TopContributorDto> topContributors,
        List<CoreTeamLeaderboardItemDto> coreTeamLeaderboard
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

        // 5. Community Growth (This Month = last 7 days, This Year = trailing 7 months, Lifetime = earliest month to now)
        ZoneId zone = ZoneId.of("Asia/Kolkata");
        LocalDate today = LocalDate.now(zone);
        YearMonth currentYm = YearMonth.from(today);
        GrowthSeriesDto thisMonthGrowth = buildDailyGrowthSeries(today, 7, zone);
        GrowthSeriesDto thisYearGrowth = buildGrowthSeries(currentYm, 7, zone);
        GrowthSeriesDto lifetimeGrowth = buildLifetimeGrowthSeries(currentYm, zone);

        // 6. Event Participation (only conducted/past events, excluding upcoming events)
        Instant yearStart = now.minus(365, ChronoUnit.DAYS);
        ParticipationBucketDto thisMonthPart = buildParticipationBucket(monthStart, now);
        ParticipationBucketDto thisYearPart = buildParticipationBucket(yearStart, now);
        ParticipationBucketDto lifetimePart = buildLifetimeParticipationBucket(now);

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

        // 8. Core Team Leaderboard (only real Core Team domains, ranked by max total event registrations)
        List<CoreTeamLeaderboardItemDto> coreTeamLeaderboard = jdbcTemplate.query(
            "SELECT COALESCE(NULLIF(TRIM(e.core_team_domain), ''), NULLIF(TRIM(u.core_team_domain), '')) AS domain, " +
            "COUNT(DISTINCT e.id) AS events_count, " +
            "COUNT(r.id) AS total_registrations, " +
            "COALESCE(SUM(CASE WHEN r.attended = TRUE THEN 1 ELSE 0 END), 0) AS total_attended " +
            "FROM community_events e " +
            "LEFT JOIN app_users u ON u.id = e.created_by_user_id " +
            "LEFT JOIN event_registrations r ON r.event_id = e.id " +
            "WHERE COALESCE(NULLIF(TRIM(e.core_team_domain), ''), NULLIF(TRIM(u.core_team_domain), '')) IS NOT NULL " +
            "GROUP BY COALESCE(NULLIF(TRIM(e.core_team_domain), ''), NULLIF(TRIM(u.core_team_domain), '')) " +
            "ORDER BY total_registrations DESC, events_count DESC, domain ASC LIMIT 5",
            (rs, rowNum) -> new CoreTeamLeaderboardItemDto(
                rs.getString("domain"),
                rs.getLong("events_count"),
                rs.getLong("total_registrations"),
                rs.getLong("total_attended")
            )
        );

        long lifetimeRegistrations = queryCount("SELECT COUNT(*) FROM event_registrations");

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
            thisMonthGrowth,
            thisYearGrowth,
            lifetimeGrowth,
            thisMonthPart,
            thisYearPart,
            lifetimePart,
            lifetimeRegistrations,
            topContributors,
            coreTeamLeaderboard
        ));
    }

    @GetMapping("/certificates-overview")
    public ResponseEntity<AdminCertificatesOverviewDto> getCertificatesOverview(Authentication authentication) {
        requireAdmin(authentication);

        final class TemplateAcc {
            final UUID eventId;
            final String eventTitle;
            final String eventCategory;
            final String coreTeamDomain;
            final String certificateType;
            String templateImage;
            long issuedCount;
            final Instant lastIssuedAt;
            final int nameX;
            final int nameY;
            final String nameColor;
            final int fontScale;
            final String qrPosition;

            TemplateAcc(
                UUID eventId,
                String eventTitle,
                String eventCategory,
                String coreTeamDomain,
                String certificateType,
                String templateImage,
                Instant lastIssuedAt,
                int nameX,
                int nameY,
                String nameColor,
                int fontScale,
                String qrPosition
            ) {
                this.eventId = eventId;
                this.eventTitle = eventTitle;
                this.eventCategory = eventCategory;
                this.coreTeamDomain = coreTeamDomain;
                this.certificateType = certificateType;
                this.templateImage = templateImage;
                this.issuedCount = 1L;
                this.lastIssuedAt = lastIssuedAt;
                this.nameX = nameX;
                this.nameY = nameY;
                this.nameColor = nameColor;
                this.fontScale = fontScale;
                this.qrPosition = qrPosition;
            }
        }

        Map<String, TemplateAcc> grouped = new LinkedHashMap<>();
        jdbcTemplate.query(
            "SELECT c.event_id, " +
            "COALESCE(NULLIF(TRIM(e.title), ''), c.event_title) AS event_title, " +
            "COALESCE(NULLIF(TRIM(e.category), ''), c.event_category) AS event_category, " +
            "COALESCE(NULLIF(TRIM(e.core_team_domain), ''), NULLIF(TRIM(c.core_team_domain), ''), NULLIF(TRIM(u.core_team_domain), ''), 'GDG') AS domain, " +
            "c.certificate_type, c.template_image, c.name_x, c.name_y, c.name_color, c.font_scale, c.qr_position, c.issued_at " +
            "FROM event_certificates c " +
            "LEFT JOIN community_events e ON e.id = c.event_id " +
            "LEFT JOIN app_users u ON u.id = e.created_by_user_id " +
            "ORDER BY c.issued_at DESC",
            (rs) -> {
                UUID eventId = rs.getObject("event_id", UUID.class);
                String certType = rs.getString("certificate_type");
                String key = eventId + "::" + (certType != null ? certType.trim().toLowerCase(Locale.ROOT) : "participation");
                String img = rs.getString("template_image");
                if (img != null && img.isBlank()) img = null;
                TemplateAcc existing = grouped.get(key);
                if (existing == null) {
                    Timestamp ts = rs.getTimestamp("issued_at");
                    grouped.put(key, new TemplateAcc(
                        eventId,
                        rs.getString("event_title"),
                        rs.getString("event_category"),
                        rs.getString("domain"),
                        certType != null && !certType.isBlank() ? certType : "Participation",
                        img,
                        ts != null ? ts.toInstant() : Instant.now(),
                        rs.getInt("name_x"),
                        rs.getInt("name_y"),
                        rs.getString("name_color"),
                        rs.getInt("font_scale"),
                        rs.getString("qr_position")
                    ));
                } else {
                    existing.issuedCount++;
                    if (existing.templateImage == null && img != null) {
                        existing.templateImage = img;
                    }
                }
            }
        );

        List<IssuedCertificateTemplateDto> issuedTemplates = grouped.values().stream()
            .map(t -> new IssuedCertificateTemplateDto(
                t.eventId,
                t.eventTitle,
                t.eventCategory,
                t.coreTeamDomain,
                t.certificateType,
                t.templateImage,
                t.issuedCount,
                t.lastIssuedAt,
                t.nameX,
                t.nameY,
                t.nameColor,
                t.fontScale,
                t.qrPosition
            ))
            .toList();

        List<CoreTeamCertificateLeaderboardItemDto> coreTeamLeaderboard = jdbcTemplate.query(
            "SELECT COALESCE(NULLIF(TRIM(e.core_team_domain), ''), NULLIF(TRIM(c.core_team_domain), ''), NULLIF(TRIM(u.core_team_domain), '')) AS domain, " +
            "COUNT(c.id) AS certificates_issued, " +
            "COUNT(DISTINCT c.event_id) AS events_count " +
            "FROM event_certificates c " +
            "LEFT JOIN community_events e ON e.id = c.event_id " +
            "LEFT JOIN app_users u ON u.id = e.created_by_user_id " +
            "WHERE COALESCE(NULLIF(TRIM(e.core_team_domain), ''), NULLIF(TRIM(c.core_team_domain), ''), NULLIF(TRIM(u.core_team_domain), '')) IS NOT NULL " +
            "GROUP BY COALESCE(NULLIF(TRIM(e.core_team_domain), ''), NULLIF(TRIM(c.core_team_domain), ''), NULLIF(TRIM(u.core_team_domain), '')) " +
            "ORDER BY certificates_issued DESC, events_count DESC, domain ASC LIMIT 10",
            (rs, rowNum) -> new CoreTeamCertificateLeaderboardItemDto(
                rs.getString("domain"),
                rs.getLong("certificates_issued"),
                rs.getLong("events_count")
            )
        );

        return ResponseEntity.ok(new AdminCertificatesOverviewDto(issuedTemplates, coreTeamLeaderboard));
    }

    private GrowthSeriesDto buildDailyGrowthSeries(LocalDate endDate, int daysCount, ZoneId zone) {
        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("dd MMM", Locale.ENGLISH);
        List<String> labels = new ArrayList<>();
        List<Long> members = new ArrayList<>();
        List<Long> registrations = new ArrayList<>();

        for (int i = daysCount - 1; i >= 0; i--) {
            LocalDate day = endDate.minusDays(i);
            Instant dayStart = day.atStartOfDay(zone).toInstant();
            Instant dayEnd = day.plusDays(1).atStartOfDay(zone).toInstant();

            labels.add(day.format(fmt));
            members.add(queryCount(
                "SELECT COUNT(*) FROM app_users WHERE role IN ('PARTICIPANT', 'CORE_TEAM') AND created_at < ?",
                Timestamp.from(dayEnd)
            ));
            registrations.add(queryCount(
                "SELECT COUNT(*) FROM event_registrations WHERE registered_at >= ? AND registered_at < ?",
                Timestamp.from(dayStart),
                Timestamp.from(dayEnd)
            ));
        }
        return new GrowthSeriesDto(labels, members, registrations);
    }

    private GrowthSeriesDto buildLifetimeGrowthSeries(YearMonth currentYm, ZoneId zone) {
        Timestamp minUserTs = jdbcTemplate.queryForObject(
            "SELECT MIN(created_at) FROM app_users WHERE role IN ('PARTICIPANT', 'CORE_TEAM')",
            Timestamp.class
        );
        Timestamp minRegTs = jdbcTemplate.queryForObject(
            "SELECT MIN(registered_at) FROM event_registrations",
            Timestamp.class
        );
        Instant earliest = null;
        if (minUserTs != null) earliest = minUserTs.toInstant();
        if (minRegTs != null && (earliest == null || minRegTs.toInstant().isBefore(earliest))) {
            earliest = minRegTs.toInstant();
        }
        YearMonth startYm = earliest != null
            ? YearMonth.from(earliest.atZone(zone).toLocalDate())
            : currentYm.minusMonths(5);
        long totalMonths = ChronoUnit.MONTHS.between(startYm, currentYm) + 1;
        int count = (int) Math.max(6, Math.min(12, totalMonths));
        return buildGrowthSeries(currentYm, count, zone);
    }

    private ParticipationBucketDto buildLifetimeParticipationBucket(Instant now) {
        long registered = queryCount(
            "SELECT COUNT(*) FROM event_registrations r JOIN community_events e ON e.id = r.event_id " +
            "WHERE e.event_date <= ? OR UPPER(e.status) = 'PAST'",
            Timestamp.from(now)
        );
        long attended = queryCount(
            "SELECT COUNT(*) FROM event_registrations r JOIN community_events e ON e.id = r.event_id " +
            "WHERE r.attended = TRUE AND (e.event_date <= ? OR UPPER(e.status) = 'PAST')",
            Timestamp.from(now)
        );
        return new ParticipationBucketDto(attended, registered, Math.max(0L, registered - attended));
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
            "SELECT COUNT(*) FROM event_registrations r JOIN community_events e ON e.id = r.event_id " +
            "WHERE e.event_date >= ? AND e.event_date <= ?",
            Timestamp.from(from),
            Timestamp.from(to)
        );
        long attended = queryCount(
            "SELECT COUNT(*) FROM event_registrations r JOIN community_events e ON e.id = r.event_id " +
            "WHERE r.attended = TRUE AND e.event_date >= ? AND e.event_date <= ?",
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
