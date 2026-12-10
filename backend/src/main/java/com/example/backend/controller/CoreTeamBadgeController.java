package com.example.backend.controller;

import com.example.backend.domain.AppUser;
import com.example.backend.domain.CoreTeamStatus;
import com.example.backend.domain.CustomBadge;
import com.example.backend.domain.UserBadgeAward;
import com.example.backend.domain.UserNotification;
import com.example.backend.domain.UserRole;
import com.example.backend.exception.ApiException;
import com.example.backend.repository.AppUserRepository;
import com.example.backend.repository.CustomBadgeRepository;
import com.example.backend.repository.UserBadgeAwardRepository;
import com.example.backend.repository.UserNotificationRepository;
import com.example.backend.service.CloudinaryService;
import com.example.backend.service.JwtService;
import com.example.backend.service.XpService;
import jakarta.transaction.Transactional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Base64;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.TimeUnit;

@RestController
@RequestMapping("/api/core-team/badges")
public class CoreTeamBadgeController {

    private static final Logger log = LoggerFactory.getLogger(CoreTeamBadgeController.class);

    public record CreateCoreTeamBadgeRequest(
        String name,
        String description,
        String icon,
        String color,
        String category,
        Integer xpReward,
        String imageUrl
    ) {}

    public record AwardBadgeRequest(
        List<UUID> userIds
    ) {}

    public record CoreTeamBadgeDto(
        UUID id,
        String name,
        String description,
        String icon,
        String color,
        String category,
        int xpReward,
        String imageUrl,
        String coreTeamDomain,
        Instant createdAt,
        int awardedCount,
        List<UUID> awardedUserIds
    ) {}

    public record StudentOptionDto(
        UUID id,
        String fullName,
        String email,
        String department,
        String year,
        int totalXp
    ) {}

    public record AwardBadgeResponse(
        int newlyAwardedCount,
        int totalAwardedCount,
        List<UUID> awardedUserIds
    ) {}

    private final CustomBadgeRepository badgeRepository;
    private final UserBadgeAwardRepository badgeAwardRepository;
    private final AppUserRepository userRepository;
    private final UserNotificationRepository notificationRepository;
    private final CloudinaryService cloudinaryService;
    private final XpService xpService;
    private final JdbcTemplate jdbcTemplate;

    public CoreTeamBadgeController(
        CustomBadgeRepository badgeRepository,
        UserBadgeAwardRepository badgeAwardRepository,
        AppUserRepository userRepository,
        UserNotificationRepository notificationRepository,
        CloudinaryService cloudinaryService,
        XpService xpService,
        JdbcTemplate jdbcTemplate
    ) {
        this.badgeRepository = badgeRepository;
        this.badgeAwardRepository = badgeAwardRepository;
        this.userRepository = userRepository;
        this.notificationRepository = notificationRepository;
        this.cloudinaryService = cloudinaryService;
        this.xpService = xpService;
        this.jdbcTemplate = jdbcTemplate;
    }

    @GetMapping
    public ResponseEntity<List<CoreTeamBadgeDto>> listMyTeamBadges(Authentication authentication) {
        AppUser host = requireVerifiedCoreTeam(authentication);
        String domain = blankToNull(host.getCoreTeamDomain());
        if (domain == null) {
            return ResponseEntity.ok(List.of());
        }

        Map<UUID, List<UUID>> awardedByBadge = new HashMap<>();
        jdbcTemplate.query(
            "SELECT a.badge_id, a.user_id " +
            "FROM user_badge_awards a " +
            "JOIN custom_badges b ON b.id = a.badge_id " +
            "WHERE LOWER(TRIM(COALESCE(b.core_team_domain, ''))) = LOWER(?)",
            (rs) -> {
                UUID bId = rs.getObject("badge_id", UUID.class);
                UUID uId = rs.getObject("user_id", UUID.class);
                if (bId != null && uId != null) {
                    awardedByBadge.computeIfAbsent(bId, k -> new ArrayList<>()).add(uId);
                }
            },
            domain
        );

        List<CoreTeamBadgeDto> dtos = jdbcTemplate.query(
            "SELECT id, name, description, icon, color, category, xp_reward, core_team_domain, created_at, " +
            "CASE WHEN image_url IS NOT NULL AND TRIM(image_url) <> '' THEN TRUE ELSE FALSE END AS has_image, " +
            "CASE WHEN image_url LIKE 'http://%' OR image_url LIKE 'https://%' THEN image_url ELSE NULL END AS remote_url " +
            "FROM custom_badges " +
            "WHERE LOWER(TRIM(COALESCE(core_team_domain, ''))) = LOWER(?) " +
            "ORDER BY created_at DESC",
            (rs, rowNum) -> {
                UUID id = rs.getObject("id", UUID.class);
                boolean hasImage = rs.getBoolean("has_image");
                String remoteUrl = rs.getString("remote_url");
                String resolvedImageUrl = remoteUrl != null
                    ? remoteUrl
                    : (hasImage ? "/api/core-team/badges/" + id + "/image" : null);
                Timestamp ts = rs.getTimestamp("created_at");
                List<UUID> awardedUserIds = awardedByBadge.getOrDefault(id, List.of());
                return new CoreTeamBadgeDto(
                    id,
                    rs.getString("name"),
                    rs.getString("description"),
                    rs.getString("icon"),
                    rs.getString("color"),
                    rs.getString("category"),
                    rs.getInt("xp_reward"),
                    resolvedImageUrl,
                    rs.getString("core_team_domain"),
                    ts != null ? ts.toInstant() : Instant.now(),
                    awardedUserIds.size(),
                    awardedUserIds
                );
            },
            domain
        );
        return ResponseEntity.ok(dtos);
    }

    @GetMapping("/{badgeId}/image")
    public ResponseEntity<byte[]> getBadgeImage(
        Authentication authentication,
        @PathVariable UUID badgeId
    ) {
        if (authentication == null || !(authentication.getPrincipal() instanceof JwtService.JwtUserClaims)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Authentication required.");
        }
        String rawImage = jdbcTemplate.query(
            "SELECT image_url FROM custom_badges WHERE id = ?",
            (rs) -> rs.next() ? rs.getString("image_url") : null,
            badgeId
        );
        if (rawImage == null || rawImage.isBlank()) {
            return ResponseEntity.notFound().build();
        }
        if (rawImage.startsWith("http://") || rawImage.startsWith("https://")) {
            return ResponseEntity.status(HttpStatus.FOUND)
                .location(URI.create(rawImage))
                .build();
        }
        if (rawImage.startsWith("data:image/")) {
            int commaIdx = rawImage.indexOf(',');
            if (commaIdx > 0) {
                String meta = rawImage.substring(5, commaIdx).toLowerCase();
                MediaType mediaType = MediaType.IMAGE_PNG;
                if (meta.contains("jpeg") || meta.contains("jpg")) {
                    mediaType = MediaType.IMAGE_JPEG;
                } else if (meta.contains("webp")) {
                    mediaType = MediaType.parseMediaType("image/webp");
                } else if (meta.contains("gif")) {
                    mediaType = MediaType.IMAGE_GIF;
                }
                byte[] bytes = Base64.getDecoder().decode(rawImage.substring(commaIdx + 1));
                return ResponseEntity.ok()
                    .contentType(mediaType)
                    .cacheControl(CacheControl.maxAge(1, TimeUnit.HOURS).cachePrivate())
                    .body(bytes);
            }
        }
        return ResponseEntity.notFound().build();
    }

    @PostMapping
    @Transactional
    public ResponseEntity<CoreTeamBadgeDto> uploadBadge(
        Authentication authentication,
        @RequestBody CreateCoreTeamBadgeRequest request
    ) {
        AppUser host = requireVerifiedCoreTeam(authentication);
        String domain = blankToNull(host.getCoreTeamDomain());
        if (domain == null) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "DOMAIN_REQUIRED", "Your Core Team domain is not configured.");
        }
        String name = request != null && request.name() != null ? request.name().trim() : "";
        if (name.isBlank()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_NAME", "Badge name is required.");
        }
        if (name.length() > 100) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_NAME", "Badge name must be 100 characters or fewer.");
        }
        if (badgeRepository.findByNameIgnoreCase(name).isPresent()) {
            throw new ApiException(HttpStatus.CONFLICT, "BADGE_EXISTS", "A badge with this name already exists.");
        }

        String rawImage = request.imageUrl() != null && !request.imageUrl().isBlank() ? request.imageUrl().trim() : null;
        if (rawImage != null) {
            if (rawImage.length() > 7_000_000) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "FILE_TOO_LARGE", "Badge image must be 5 MB or smaller.");
            }
            String lower = rawImage.toLowerCase();
            boolean validImg = lower.startsWith("data:image/png;base64,")
                || lower.startsWith("data:image/jpeg;base64,")
                || lower.startsWith("data:image/jpg;base64,")
                || lower.startsWith("data:image/webp;base64,")
                || lower.startsWith("data:image/gif;base64,")
                || lower.startsWith("https://")
                || lower.startsWith("http://");
            if (!validImg) {
                throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_IMAGE_TYPE", "Badge artwork must be a valid PNG, JPG, WebP, or GIF image.");
            }
        }
        String storedImage = rawImage;
        if (rawImage != null && rawImage.startsWith("data:image/") && cloudinaryService.isConfigured()) {
            try {
                storedImage = cloudinaryService.uploadCertificateTemplateDataUrl(UUID.randomUUID(), rawImage);
            } catch (Exception ex) {
                log.warn("Cloudinary badge upload failed; falling back to inline image: {}", ex.getMessage());
                storedImage = rawImage;
            }
        }

        String rawDesc = request.description() != null ? request.description().trim() : "";
        if (rawDesc.length() > 260) {
            rawDesc = rawDesc.substring(0, 260);
        }

        CustomBadge badge = new CustomBadge();
        badge.setName(name);
        badge.setDescription(rawDesc.isEmpty() ? null : rawDesc);
        badge.setIcon(request.icon() != null && !request.icon().isBlank() ? request.icon().trim() : "star");
        badge.setColor(request.color() != null && !request.color().isBlank() ? request.color().trim() : "blue");
        badge.setCategory(request.category() != null && !request.category().isBlank()
            ? request.category().trim().toLowerCase()
            : "special");
        badge.setXpReward(request.xpReward() != null ? Math.max(0, request.xpReward()) : 0);
        badge.setImageUrl(storedImage);
        badge.setCoreTeamDomain(domain);
        badge.setCreatedByUserId(host.getId());

        CustomBadge saved = badgeRepository.save(badge);
        return ResponseEntity.status(HttpStatus.CREATED).body(toDto(saved));
    }

    @DeleteMapping("/{badgeId}")
    @Transactional
    public ResponseEntity<Void> deleteBadge(
        Authentication authentication,
        @PathVariable UUID badgeId
    ) {
        AppUser host = requireVerifiedCoreTeam(authentication);
        CustomBadge badge = findTeamBadgeOrThrow(host, badgeId);
        badgeAwardRepository.deleteAllByBadgeId(badge.getId());
        badgeRepository.delete(badge);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/students")
    public ResponseEntity<List<StudentOptionDto>> listAllRegisteredStudents(Authentication authentication) {
        requireVerifiedCoreTeam(authentication);
        List<StudentOptionDto> students = userRepository
            .findByRoleOrderByTotalXpDescCreatedAtAsc(UserRole.PARTICIPANT)
            .stream()
            .sorted((a, b) -> a.getFullName().compareToIgnoreCase(b.getFullName()))
            .map(u -> new StudentOptionDto(
                u.getId(),
                u.getFullName(),
                u.getEmail(),
                u.getDepartment(),
                u.getCollegeYear(),
                u.getTotalXp()
            ))
            .toList();
        return ResponseEntity.ok(students);
    }

    @PostMapping("/{badgeId}/award")
    @Transactional
    public ResponseEntity<AwardBadgeResponse> awardBadgeToStudents(
        Authentication authentication,
        @PathVariable UUID badgeId,
        @RequestBody AwardBadgeRequest request
    ) {
        AppUser host = requireVerifiedCoreTeam(authentication);
        CustomBadge badge = findTeamBadgeOrThrow(host, badgeId);

        List<UUID> userIds = request != null && request.userIds() != null ? request.userIds() : List.of();
        if (userIds.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "NO_STUDENTS_SELECTED", "Select at least one student.");
        }

        int newlyAwarded = 0;
        List<UserNotification> notifications = new ArrayList<>();
        for (UUID userId : new java.util.LinkedHashSet<>(userIds)) {
            if (userId == null) continue;
            boolean alreadyAwarded = badgeAwardRepository.existsByUserIdAndBadgeId(userId, badge.getId());
            if (!alreadyAwarded) {
                AppUser awardedUser = xpService.awardBadge(badge.getId(), userId);
                newlyAwarded++;
                UserNotification notif = new UserNotification();
                notif.setUser(awardedUser);
                notif.setLinkRoute("achievements");
                notif.setTitle("New Badge Awarded: " + badge.getName());
                String xpPart = badge.getXpReward() > 0 ? " (+" + badge.getXpReward() + " XP)" : "";
                notif.setMessage(
                    "You received the \"" + badge.getName() + "\" badge from " +
                    badge.getCoreTeamDomain() + " Team" + xpPart + ". Check your Achievements page!"
                );
                notifications.add(notif);
            }
        }
        if (!notifications.isEmpty()) {
            notificationRepository.saveAll(notifications);
        }

        List<UUID> awardedUserIds = badgeAwardRepository.findAllByBadgeId(badge.getId())
            .stream()
            .map(a -> a.getUser().getId())
            .toList();

        return ResponseEntity.ok(new AwardBadgeResponse(newlyAwarded, awardedUserIds.size(), awardedUserIds));
    }

    private CoreTeamBadgeDto toDto(CustomBadge badge) {
        List<UUID> awardedUserIds = badgeAwardRepository.findAllByBadgeId(badge.getId())
            .stream()
            .map(a -> a.getUser().getId())
            .toList();
        String img = badge.getImageUrl();
        String resolvedImageUrl = (img != null && img.startsWith("data:"))
            ? "/api/core-team/badges/" + badge.getId() + "/image"
            : img;
        return new CoreTeamBadgeDto(
            badge.getId(),
            badge.getName(),
            badge.getDescription(),
            badge.getIcon(),
            badge.getColor(),
            badge.getCategory(),
            badge.getXpReward(),
            resolvedImageUrl,
            badge.getCoreTeamDomain(),
            badge.getCreatedAt(),
            awardedUserIds.size(),
            awardedUserIds
        );
    }

    private CustomBadge findTeamBadgeOrThrow(AppUser host, UUID badgeId) {
        CustomBadge badge = badgeRepository.findById(badgeId)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "BADGE_NOT_FOUND", "Badge not found."));
        String hostDomain = blankToNull(host.getCoreTeamDomain());
        String badgeDomain = blankToNull(badge.getCoreTeamDomain());
        if (hostDomain == null || badgeDomain == null || !hostDomain.equalsIgnoreCase(badgeDomain)) {
            throw new ApiException(HttpStatus.FORBIDDEN, "FORBIDDEN", "You can only manage badges uploaded by your Core Team.");
        }
        return badge;
    }

    private AppUser requireVerifiedCoreTeam(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof JwtService.JwtUserClaims claims)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Authentication required.");
        }
        AppUser user = userRepository.findById(claims.userId())
            .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "User session invalid."));
        if (user.getRole() == UserRole.CORE_TEAM && user.getCoreTeamStatus() == CoreTeamStatus.APPROVED) {
            return user;
        }
        throw new ApiException(HttpStatus.FORBIDDEN, "FORBIDDEN", "Only verified Core Team members can manage badges.");
    }

    private static String blankToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
