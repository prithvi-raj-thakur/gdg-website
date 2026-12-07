package com.example.backend.controller;

import com.example.backend.domain.AppUser;
import com.example.backend.domain.CommunityEvent;
import com.example.backend.domain.CoreTeamStatus;
import com.example.backend.domain.EventCertificate;
import com.example.backend.domain.EventRegistration;
import com.example.backend.domain.UserRole;
import com.example.backend.exception.ApiException;
import com.example.backend.repository.AppUserRepository;
import com.example.backend.repository.CommunityEventRepository;
import com.example.backend.repository.EventCertificateRepository;
import com.example.backend.repository.EventRegistrationRepository;
import com.example.backend.service.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.security.SecureRandom;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/certificates")
public class CertificateController {

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final String CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

    public record IssueCertificatesRequest(
        String templateImage,
        Integer nameX,
        Integer nameY,
        String nameColor,
        Integer fontScale,
        String qrPosition,
        List<UUID> userIds
    ) {}

    public record CertificateDto(
        UUID id,
        String certificateCode,
        UUID eventId,
        UUID userId,
        String recipientName,
        String recipientDepartment,
        String recipientYear,
        String eventTitle,
        String eventCategory,
        String coreTeamDomain,
        Instant eventDate,
        String templateImage,
        int nameX,
        int nameY,
        String nameColor,
        int fontScale,
        String qrPosition,
        Instant issuedAt
    ) {}

    public record IssueCertificatesResponse(
        int issuedCount,
        int attendedCount,
        List<CertificateDto> certificates
    ) {}

    public record CertificateVerificationDto(
        boolean valid,
        String certificateCode,
        String recipientName,
        String recipientDepartment,
        String recipientYear,
        String eventTitle,
        String eventCategory,
        String coreTeamDomain,
        Instant eventDate,
        Instant issuedAt,
        String issuer
    ) {}

    private final EventCertificateRepository certificateRepository;
    private final CommunityEventRepository eventRepository;
    private final EventRegistrationRepository registrationRepository;
    private final AppUserRepository userRepository;

    public CertificateController(
        EventCertificateRepository certificateRepository,
        CommunityEventRepository eventRepository,
        EventRegistrationRepository registrationRepository,
        AppUserRepository userRepository
    ) {
        this.certificateRepository = certificateRepository;
        this.eventRepository = eventRepository;
        this.registrationRepository = registrationRepository;
        this.userRepository = userRepository;
    }

    @GetMapping("/my")
    public ResponseEntity<List<CertificateDto>> myCertificates(Authentication authentication) {
        UUID userId = requireUserId(authentication);
        List<CertificateDto> list = certificateRepository.findAllByUserIdOrderByIssuedAtDesc(userId)
            .stream()
            .map(CertificateController::toDto)
            .toList();
        return ResponseEntity.ok(list);
    }

    @GetMapping("/verify/{code}")
    public ResponseEntity<CertificateVerificationDto> verifyCertificate(@PathVariable String code) {
        String normalized = code != null ? code.trim() : "";
        if (normalized.isEmpty()) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_CODE", "Certificate code is required.");
        }
        EventCertificate cert = certificateRepository.findByCertificateCodeIgnoreCase(normalized)
            .orElseThrow(() -> new ApiException(
                HttpStatus.NOT_FOUND,
                "CERTIFICATE_NOT_FOUND",
                "No verified GDG certificate matches this code."
            ));

        return ResponseEntity.ok(new CertificateVerificationDto(
            true,
            cert.getCertificateCode(),
            cert.getRecipientName(),
            cert.getRecipientDepartment(),
            cert.getRecipientYear(),
            cert.getEventTitle(),
            cert.getEventCategory(),
            cert.getCoreTeamDomain(),
            cert.getEventDate(),
            cert.getIssuedAt(),
            "GDG on Campus NSEC"
        ));
    }

    @GetMapping("/event/{eventId}")
    public ResponseEntity<List<CertificateDto>> listEventCertificates(
        Authentication authentication,
        @PathVariable UUID eventId
    ) {
        AppUser host = requireVerifiedHost(authentication);
        CommunityEvent event = findEventOrThrow(eventId);
        verifyHostOwnsEvent(host, event);

        List<CertificateDto> list = certificateRepository.findAllByEventIdOrderByIssuedAtAsc(eventId)
            .stream()
            .map(CertificateController::toDto)
            .toList();
        return ResponseEntity.ok(list);
    }

    @PostMapping("/event/{eventId}/issue")
    @Transactional
    public ResponseEntity<IssueCertificatesResponse> issueEventCertificates(
        Authentication authentication,
        @PathVariable UUID eventId,
        @RequestBody(required = false) IssueCertificatesRequest request
    ) {
        AppUser host = requireVerifiedHost(authentication);
        CommunityEvent event = findEventOrThrow(eventId);
        verifyHostOwnsEvent(host, event);

        List<EventRegistration> attendedRegs = registrationRepository
            .findAllByEventIdWithUserOrderByRegisteredAtAsc(eventId)
            .stream()
            .filter(EventRegistration::isAttended)
            .toList();

        if (attendedRegs.isEmpty()) {
            throw new ApiException(
                HttpStatus.BAD_REQUEST,
                "NO_ATTENDED_PARTICIPANTS",
                "Mark at least one participant as Attended before sending certificates."
            );
        }

        Set<UUID> targetUserIds = (request != null && request.userIds() != null && !request.userIds().isEmpty())
            ? new HashSet<>(request.userIds())
            : null;

        List<EventRegistration> targets = targetUserIds == null
            ? attendedRegs
            : attendedRegs.stream().filter(r -> targetUserIds.contains(r.getUser().getId())).toList();

        if (targets.isEmpty()) {
            throw new ApiException(
                HttpStatus.BAD_REQUEST,
                "NO_ATTENDED_PARTICIPANTS",
                "Selected participants must be verified as Attended first."
            );
        }

        String sanitizedTemplate = sanitizeTemplateImage(request != null ? request.templateImage() : null);
        int nameX = clampInt(request != null ? request.nameX() : null, 5, 95, 50);
        int nameY = clampInt(request != null ? request.nameY() : null, 8, 92, 52);
        String nameColor = sanitizeColor(request != null ? request.nameColor() : null);
        int fontScale = clampInt(request != null ? request.fontScale() : null, 50, 180, 100);
        String qrPosition = sanitizeQrPosition(request != null ? request.qrPosition() : null);

        Map<UUID, EventCertificate> existingByUser = certificateRepository
            .findAllByEventIdOrderByIssuedAtAsc(eventId)
            .stream()
            .collect(Collectors.toMap(c -> c.getUser().getId(), Function.identity(), (a, b) -> a));

        Instant now = Instant.now();
        List<EventCertificate> saved = new ArrayList<>();
        for (EventRegistration reg : targets) {
            AppUser recipient = reg.getUser();
            EventCertificate cert = existingByUser.get(recipient.getId());
            if (cert == null) {
                cert = new EventCertificate();
                cert.setCertificateCode(generateUniqueCode());
                cert.setEvent(event);
                cert.setUser(recipient);
            }
            cert.setRecipientName(recipient.getFullName());
            cert.setRecipientDepartment(blankToNull(recipient.getDepartment()));
            cert.setRecipientYear(blankToNull(recipient.getCollegeYear()));
            cert.setEventTitle(event.getTitle());
            cert.setEventCategory(event.getCategory());
            cert.setCoreTeamDomain(blankToNull(event.getCoreTeamDomain()));
            cert.setEventDate(event.getEventDate());
            cert.setTemplateImage(sanitizedTemplate);
            cert.setNameX(nameX);
            cert.setNameY(nameY);
            cert.setNameColor(nameColor);
            cert.setFontScale(fontScale);
            cert.setQrPosition(qrPosition);
            cert.setIssuedByUserId(host.getId());
            cert.setIssuedAt(now);
            saved.add(certificateRepository.save(cert));
        }

        List<CertificateDto> allForEvent = certificateRepository.findAllByEventIdOrderByIssuedAtAsc(eventId)
            .stream()
            .map(CertificateController::toDto)
            .toList();

        return ResponseEntity.ok(new IssueCertificatesResponse(
            saved.size(),
            attendedRegs.size(),
            allForEvent
        ));
    }

    private String generateUniqueCode() {
        for (int attempt = 0; attempt < 20; attempt++) {
            StringBuilder sb = new StringBuilder("GDG-");
            for (int i = 0; i < 8; i++) {
                sb.append(CODE_ALPHABET.charAt(RANDOM.nextInt(CODE_ALPHABET.length())));
            }
            String candidate = sb.toString();
            if (certificateRepository.findByCertificateCodeIgnoreCase(candidate).isEmpty()) {
                return candidate;
            }
        }
        return "GDG-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
    }

    private AppUser requireVerifiedHost(Authentication authentication) {
        UUID userId = requireUserId(authentication);
        AppUser user = userRepository.findById(userId)
            .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "User session invalid."));
        if (user.getRole() == UserRole.ADMIN) {
            return user;
        }
        if (user.getRole() == UserRole.CORE_TEAM && user.getCoreTeamStatus() == CoreTeamStatus.APPROVED) {
            return user;
        }
        throw new ApiException(
            HttpStatus.FORBIDDEN,
            "FORBIDDEN",
            "Only verified Core Team members or Admin can issue certificates."
        );
    }

    private CommunityEvent findEventOrThrow(UUID eventId) {
        return eventRepository.findById(eventId)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "EVENT_NOT_FOUND", "Event not found."));
    }

    private static void verifyHostOwnsEvent(AppUser host, CommunityEvent event) {
        if (host.getRole() != UserRole.CORE_TEAM) return;
        String hostDomain = blankToNull(host.getCoreTeamDomain());
        String evDomain = blankToNull(event.getCoreTeamDomain());
        if (hostDomain == null || evDomain == null || !hostDomain.equalsIgnoreCase(evDomain)) {
            throw new ApiException(
                HttpStatus.FORBIDDEN,
                "FORBIDDEN",
                "You can only issue certificates for events created by your Core Team."
            );
        }
    }

    private static UUID requireUserId(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof JwtService.JwtUserClaims claims)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Please sign in to continue.");
        }
        return claims.userId();
    }

    private static String sanitizeTemplateImage(String raw) {
        String trimmed = blankToNull(raw);
        if (trimmed == null) return null;
        String lower = trimmed.toLowerCase();
        boolean valid = lower.startsWith("data:image/png;base64,")
            || lower.startsWith("data:image/jpeg;base64,")
            || lower.startsWith("data:image/jpg;base64,")
            || lower.startsWith("data:image/webp;base64,")
            || lower.startsWith("https://")
            || lower.startsWith("http://");
        if (!valid) {
            throw new ApiException(
                HttpStatus.BAD_REQUEST,
                "INVALID_TEMPLATE_IMAGE",
                "Certificate template must be a valid PNG, JPG, or WebP image."
            );
        }
        return trimmed;
    }

    private static int clampInt(Integer val, int min, int max, int fallback) {
        if (val == null) return fallback;
        return Math.max(min, Math.min(max, val));
    }

    private static String sanitizeColor(String raw) {
        String trimmed = blankToNull(raw);
        if (trimmed != null && trimmed.matches("^#[0-9a-fA-F]{6}$")) {
            return trimmed;
        }
        return "#0f172a";
    }

    private static String sanitizeQrPosition(String raw) {
        String trimmed = blankToNull(raw);
        if ("bottom-left".equals(trimmed) || "bottom-center".equals(trimmed) || "top-right".equals(trimmed)) {
            return trimmed;
        }
        return "bottom-right";
    }

    private static String blankToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private static CertificateDto toDto(EventCertificate cert) {
        return new CertificateDto(
            cert.getId(),
            cert.getCertificateCode(),
            cert.getEvent().getId(),
            cert.getUser().getId(),
            cert.getRecipientName(),
            cert.getRecipientDepartment(),
            cert.getRecipientYear(),
            cert.getEventTitle(),
            cert.getEventCategory(),
            cert.getCoreTeamDomain(),
            cert.getEventDate(),
            cert.getTemplateImage(),
            cert.getNameX(),
            cert.getNameY(),
            cert.getNameColor(),
            cert.getFontScale(),
            cert.getQrPosition(),
            cert.getIssuedAt()
        );
    }
}
