package com.example.backend.controller;

import com.example.backend.domain.AppUser;
import com.example.backend.domain.CommunityEvent;
import com.example.backend.domain.CoreTeamStatus;
import com.example.backend.domain.EventRegistration;
import com.example.backend.domain.UserRole;
import com.example.backend.exception.ApiException;
import com.example.backend.repository.AppUserRepository;
import com.example.backend.repository.CommunityEventRepository;
import com.example.backend.repository.EventRegistrationRepository;
import com.example.backend.service.JwtService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/events")
public class EventController {

    public record SpeakerDto(
        @Size(max = 120) String name,
        @Size(max = 140) String role
    ) {}

    public record EventItemDto(
        UUID id,
        String title,
        String description,
        String category,
        Instant eventDate,
        String eventTime,
        String duration,
        String eventMode,
        String location,
        String coverImage,
        String googleFormUrl,
        List<String> keyPoints,
        List<SpeakerDto> speakers,
        int xpReward,
        String status,
        boolean registered,
        boolean attended,
        Instant attendedAt
    ) {}

    public record EventsResponse(
        long upcomingCount,
        long attendedCount,
        List<EventItemDto> events
    ) {}

    public record CreateCommunityEventRequest(
        @NotBlank(message = "Event name is required.")
        @Size(min = 3, max = 140, message = "Event name must be between 3 and 140 characters.")
        String title,

        @NotBlank(message = "Description is required.")
        @Size(min = 10, max = 10000, message = "Description must be between 10 and 10,000 characters.")
        String description,

        @Size(max = 40)
        String category,

        @NotNull(message = "Event date is required.")
        Instant eventDate,

        @Size(max = 20)
        String eventTime,

        @Size(max = 40)
        String duration,

        @Size(max = 30)
        String eventMode,

        @Size(max = 140)
        String location,

        String coverImage,

        @Size(max = 500)
        String googleFormUrl,

        List<String> keyPoints,

        List<SpeakerDto> speakers,

        @Min(0)
        int xpReward,

        @Size(max = 20)
        String status
    ) {}

    private static final ObjectMapper MAPPER = new ObjectMapper();

    private final CommunityEventRepository eventRepository;
    private final EventRegistrationRepository registrationRepository;
    private final AppUserRepository userRepository;
    private final JdbcTemplate jdbcTemplate;

    public EventController(
        CommunityEventRepository eventRepository,
        EventRegistrationRepository registrationRepository,
        AppUserRepository userRepository,
        JdbcTemplate jdbcTemplate
    ) {
        this.eventRepository = eventRepository;
        this.registrationRepository = registrationRepository;
        this.userRepository = userRepository;
        this.jdbcTemplate = jdbcTemplate;
    }

    @GetMapping
    public ResponseEntity<EventsResponse> listEvents(Authentication authentication) {
        UUID userId = requireUserId(authentication);
        List<CommunityEvent> events = eventRepository.findAllByOrderByEventDateAsc();
        Map<UUID, EventRegistration> regByEventId = registrationRepository.findAllByUserId(userId).stream()
            .collect(Collectors.toMap(r -> r.getEvent().getId(), Function.identity(), (a, b) -> a));

        List<EventItemDto> items = events.stream()
            .map(ev -> toDto(ev, regByEventId.get(ev.getId())))
            .toList();

        long upcomingCount = items.stream()
            .filter(e -> "UPCOMING".equalsIgnoreCase(e.status()))
            .count();
        long attendedCount = items.stream()
            .filter(EventItemDto::attended)
            .count();

        return ResponseEntity.ok(new EventsResponse(upcomingCount, attendedCount, items));
    }

    @PostMapping
    @Transactional
    public ResponseEntity<EventItemDto> createEvent(
        Authentication authentication,
        @Valid @RequestBody CreateCommunityEventRequest request
    ) {
        requireVerifiedHost(authentication);

        CommunityEvent event = new CommunityEvent();
        event.setTitle(request.title().trim());
        event.setDescription(request.description().trim());
        event.setCategory(normalizeCategory(request.category()));
        event.setEventDate(request.eventDate());
        event.setEventTime(blankToNull(request.eventTime()));
        event.setDuration(blankToNull(request.duration()));
        event.setEventMode(blankToNull(request.eventMode()));
        event.setLocation(blankToNull(request.location()));
        event.setCoverImage(blankToNull(request.coverImage()));
        event.setGoogleFormUrl(sanitizeFormUrl(request.googleFormUrl()));
        event.setXpReward(Math.max(0, request.xpReward()));
        event.setStatus(
            (request.status() != null && !request.status().isBlank())
                ? request.status().trim().toUpperCase()
                : (request.eventDate().isBefore(Instant.now()) ? "PAST" : "UPCOMING")
        );

        List<String> cleanPoints = request.keyPoints() == null
            ? List.of()
            : request.keyPoints().stream()
                .map(EventController::blankToNull)
                .filter(s -> s != null)
                .toList();
        event.setKeyPoints(cleanPoints.isEmpty() ? null : MAPPER.writeValueAsString(cleanPoints));

        List<SpeakerDto> cleanSpeakers = request.speakers() == null
            ? List.of()
            : request.speakers().stream()
                .map(s -> new SpeakerDto(
                    s.name() != null ? s.name().trim() : "",
                    s.role() != null ? s.role().trim() : ""
                ))
                .filter(s -> !s.name().isEmpty() || !s.role().isEmpty())
                .toList();
        event.setSpeakersJson(cleanSpeakers.isEmpty() ? null : MAPPER.writeValueAsString(cleanSpeakers));

        CommunityEvent saved = eventRepository.save(event);
        return ResponseEntity.status(HttpStatus.CREATED).body(toDto(saved, null));
    }

    @DeleteMapping("/{eventId}")
    @Transactional
    public ResponseEntity<Map<String, Object>> deleteEvent(
        Authentication authentication,
        @PathVariable UUID eventId
    ) {
        requireVerifiedHost(authentication);
        CommunityEvent event = eventRepository.findById(eventId)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "EVENT_NOT_FOUND", "Event not found."));
        jdbcTemplate.update("DELETE FROM event_registrations WHERE event_id = ?", eventId);
        eventRepository.delete(event);
        return ResponseEntity.ok(Map.of("deleted", true, "eventId", eventId));
    }

    @PostMapping("/{eventId}/register")
    @Transactional
    public ResponseEntity<Map<String, Object>> register(
        Authentication authentication,
        @PathVariable UUID eventId
    ) {
        UUID userId = requireUserId(authentication);
        CommunityEvent event = eventRepository.findById(eventId)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "EVENT_NOT_FOUND", "Event not found."));
        AppUser user = userRepository.findById(userId)
            .orElseThrow(() -> new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "User session invalid."));

        registrationRepository.findByUserIdAndEventId(userId, eventId).orElseGet(() -> {
            EventRegistration reg = new EventRegistration();
            reg.setUser(user);
            reg.setEvent(event);
            return registrationRepository.save(reg);
        });

        return ResponseEntity.ok(Map.of("registered", true, "eventId", eventId));
    }

    @DeleteMapping("/{eventId}/register")
    @Transactional
    public ResponseEntity<Map<String, Object>> unregister(
        Authentication authentication,
        @PathVariable UUID eventId
    ) {
        UUID userId = requireUserId(authentication);
        registrationRepository.findByUserIdAndEventId(userId, eventId).ifPresent(reg -> {
            if (reg.isAttended()) {
                throw new ApiException(
                    HttpStatus.CONFLICT,
                    "ALREADY_ATTENDED",
                    "Cannot unregister from an event you already attended."
                );
            }
            registrationRepository.delete(reg);
        });
        return ResponseEntity.ok(Map.of("registered", false, "eventId", eventId));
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
            "Only verified Core Team members or Admin can publish or delete events."
        );
    }

    private static EventItemDto toDto(CommunityEvent ev, EventRegistration reg) {
        return new EventItemDto(
            ev.getId(),
            ev.getTitle(),
            ev.getDescription(),
            ev.getCategory(),
            ev.getEventDate(),
            ev.getEventTime(),
            ev.getDuration(),
            ev.getEventMode(),
            ev.getLocation(),
            ev.getCoverImage(),
            ev.getGoogleFormUrl(),
            parseStringList(ev.getKeyPoints()),
            parseSpeakers(ev.getSpeakersJson()),
            ev.getXpReward(),
            ev.getStatus(),
            reg != null,
            reg != null && reg.isAttended(),
            reg != null ? reg.getAttendedAt() : null
        );
    }

    private static List<String> parseStringList(String raw) {
        if (raw == null || raw.isBlank()) return List.of();
        try {
            List<String> list = MAPPER.readValue(raw, new TypeReference<>() {});
            return list != null ? list : List.of();
        } catch (Exception ex) {
            return List.of();
        }
    }

    private static List<SpeakerDto> parseSpeakers(String raw) {
        if (raw == null || raw.isBlank()) return List.of();
        try {
            List<SpeakerDto> list = MAPPER.readValue(raw, new TypeReference<>() {});
            return list != null ? list : List.of();
        } catch (Exception ex) {
            return List.of();
        }
    }

    private static String normalizeCategory(String raw) {
        if (raw == null || raw.isBlank()) return "Workshop";
        String lower = raw.trim().toLowerCase();
        if (lower.contains("hack")) return "Hackathon";
        if (lower.contains("semi")) return "Seminar";
        if (lower.contains("chall")) return "Challenges";
        return "Workshop";
    }

    private static String sanitizeFormUrl(String raw) {
        String trimmed = blankToNull(raw);
        if (trimmed == null) return null;
        String lower = trimmed.toLowerCase();
        if (lower.startsWith("javascript:") || lower.startsWith("data:") || lower.startsWith("vbscript:")) {
            throw new ApiException(HttpStatus.BAD_REQUEST, "INVALID_URL", "Please enter a valid http or https URL.");
        }
        return (!lower.startsWith("http://") && !lower.startsWith("https://"))
            ? "https://" + trimmed
            : trimmed;
    }

    private static String blankToNull(String value) {
        if (value == null) return null;
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private static UUID requireUserId(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof JwtService.JwtUserClaims claims)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Please sign in to continue.");
        }
        return claims.userId();
    }
}
