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
import com.example.backend.service.XpService;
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
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.function.Function;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/events")
public class EventController {

    public record SpeakerDto(
        @Size(max = 120) String name,
        @Size(max = 140) String role
    ) {}

    public record EventAnnouncementDto(
        String id,
        String message,
        Instant createdAt
    ) {}

    public record EventParticipantDto(
        int serialNo,
        UUID userId,
        String fullName,
        String email,
        String department,
        String collegeYear,
        String githubUsername,
        String githubUrl,
        String linkedinUrl,
        Instant registeredAt,
        boolean attended
    ) {}

    public record UpdateCommunityEventRequest(
        Instant eventDate,
        @Size(max = 20) String eventTime,
        @Size(max = 40) String duration,
        @Size(max = 30) String eventMode,
        @Size(max = 140) String location,
        Instant registrationDeadline,
        Boolean clearRegistrationDeadline,
        @Min(value = 1, message = "Participant limit must be at least 1.") Integer participantLimit,
        Boolean clearParticipantLimit,
        Boolean registrationClosed,
        List<SpeakerDto> speakers
    ) {}

    public record CreateAnnouncementRequest(
        @NotBlank(message = "Announcement message is required.")
        @Size(max = 1000, message = "Announcement must be under 1000 characters.")
        String message
    ) {}

    public record UpdateAttendanceRequest(
        List<UUID> attendedUserIds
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
        Instant registrationDeadline,
        Integer participantLimit,
        long registeredCount,
        long eventAttendedCount,
        boolean registrationClosed,
        List<String> keyPoints,
        List<SpeakerDto> speakers,
        List<EventAnnouncementDto> announcements,
        int xpReward,
        String status,
        String coreTeamDomain,
        Instant createdAt,
        boolean registered,
        boolean attended,
        Instant attendedAt
    ) {}

    public record EventsResponse(
        long upcomingCount,
        long attendedCount,
        List<EventItemDto> events
    ) {}

    public record RegistrationPointDto(
        String date,
        String label,
        long count,
        long cumulative
    ) {}

    public record TopEventStatDto(
        UUID eventId,
        String title,
        String category,
        long registeredCount,
        long attendedCount
    ) {}

    public record TopStudentStatDto(
        UUID userId,
        String fullName,
        String department,
        String collegeYear,
        long registeredEventsCount,
        long attendedEventsCount
    ) {}

    public record DomainInsightsResponse(
        String domain,
        long totalRegistrations,
        long totalAttended,
        long pastTotalRegistrations,
        long pastTotalAttended,
        List<RegistrationPointDto> registrationTimeline,
        List<TopEventStatDto> topEvents,
        List<TopStudentStatDto> topStudents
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

        Instant registrationDeadline,

        @Min(value = 1, message = "Participant limit must be at least 1.")
        Integer participantLimit,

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
    private final XpService xpService;

    public EventController(
        CommunityEventRepository eventRepository,
        EventRegistrationRepository registrationRepository,
        AppUserRepository userRepository,
        JdbcTemplate jdbcTemplate,
        XpService xpService
    ) {
        this.eventRepository = eventRepository;
        this.registrationRepository = registrationRepository;
        this.userRepository = userRepository;
        this.jdbcTemplate = jdbcTemplate;
        this.xpService = xpService;
    }

    @GetMapping
    public ResponseEntity<EventsResponse> listEvents(Authentication authentication) {
        UUID userId = requireUserId(authentication);
        AppUser caller = userRepository.findById(userId).orElse(null);
        List<CommunityEvent> events = eventRepository.findAllByOrderByEventDateAsc();
        if (caller != null && caller.getRole() == UserRole.CORE_TEAM) {
            String teamDomain = blankToNull(caller.getCoreTeamDomain());
            events = events.stream()
                .filter(ev -> teamDomain != null
                    && ev.getCoreTeamDomain() != null
                    && ev.getCoreTeamDomain().trim().equalsIgnoreCase(teamDomain))
                .toList();
        }
        Map<UUID, EventRegistration> regByEventId = registrationRepository.findAllByUserId(userId).stream()
            .collect(Collectors.toMap(r -> r.getEvent().getId(), Function.identity(), (a, b) -> a));
        Map<UUID, Long> countsByEventId = registrationRepository.countGroupedByEvent().stream()
            .collect(Collectors.toMap(
                row -> (UUID) row[0],
                row -> ((Number) row[1]).longValue(),
                Long::sum
            ));
        Map<UUID, Long> attendedByEventId = registrationRepository.countAttendedGroupedByEvent().stream()
            .collect(Collectors.toMap(
                row -> (UUID) row[0],
                row -> ((Number) row[1]).longValue(),
                Long::sum
            ));

        List<EventItemDto> items = events.stream()
            .map(ev -> toDto(
                ev,
                regByEventId.get(ev.getId()),
                countsByEventId.getOrDefault(ev.getId(), 0L),
                attendedByEventId.getOrDefault(ev.getId(), 0L)
            ))
            .toList();

        long upcomingCount = items.stream()
            .filter(e -> "UPCOMING".equalsIgnoreCase(e.status()))
            .count();
        long attendedCount = items.stream()
            .filter(EventItemDto::attended)
            .count();

        return ResponseEntity.ok(new EventsResponse(upcomingCount, attendedCount, items));
    }

    @GetMapping("/domain-insights")
    public ResponseEntity<DomainInsightsResponse> domainInsights(Authentication authentication) {
        AppUser host = requireVerifiedHost(authentication);
        String scopeDomain = host.getRole() == UserRole.CORE_TEAM
            ? blankToNull(host.getCoreTeamDomain())
            : null;

        List<CommunityEvent> events = eventRepository.findAllByOrderByEventDateAsc();
        if (scopeDomain != null) {
            events = events.stream()
                .filter(ev -> ev.getCoreTeamDomain() != null
                    && ev.getCoreTeamDomain().trim().equalsIgnoreCase(scopeDomain))
                .toList();
        }

        List<EventRegistration> regs = scopeDomain != null
            ? registrationRepository.findAllByDomainWithEventAndUserOrderByRegisteredAtAsc(scopeDomain)
            : registrationRepository.findAllWithEventAndUserOrderByRegisteredAtAsc();

        ZoneId zone = ZoneId.of("Asia/Kolkata");
        DateTimeFormatter labelFmt = DateTimeFormatter.ofPattern("dd MMM", Locale.ENGLISH);

        TreeMap<LocalDate, Long> dailyCounts = new TreeMap<>();
        Map<UUID, Long> regByEvent = new HashMap<>();
        Map<UUID, Long> attendedByEvent = new HashMap<>();
        Map<UUID, AppUser> studentUsers = new HashMap<>();
        Map<UUID, Set<UUID>> studentRegEvents = new HashMap<>();
        Map<UUID, Set<UUID>> studentAttendedEvents = new HashMap<>();

        Instant now = Instant.now();
        Set<UUID> pastEventIds = events.stream()
            .filter(ev -> (ev.getEventDate() != null && !ev.getEventDate().isAfter(now))
                || "PAST".equalsIgnoreCase(ev.getStatus()))
            .map(CommunityEvent::getId)
            .collect(Collectors.toSet());

        long totalAttended = 0L;
        long pastTotalRegistrations = 0L;
        long pastTotalAttended = 0L;
        for (EventRegistration r : regs) {
            UUID evId = r.getEvent().getId();
            regByEvent.merge(evId, 1L, Long::sum);
            boolean isPastEvent = pastEventIds.contains(evId);
            if (isPastEvent) {
                pastTotalRegistrations++;
            }
            if (r.isAttended()) {
                attendedByEvent.merge(evId, 1L, Long::sum);
                totalAttended++;
                if (isPastEvent) {
                    pastTotalAttended++;
                }
            }

            if (r.getRegisteredAt() != null) {
                LocalDate day = r.getRegisteredAt().atZone(zone).toLocalDate();
                dailyCounts.merge(day, 1L, Long::sum);
            }

            AppUser stu = r.getUser();
            if (stu != null) {
                studentUsers.putIfAbsent(stu.getId(), stu);
                studentRegEvents.computeIfAbsent(stu.getId(), k -> new HashSet<>()).add(evId);
                if (r.isAttended()) {
                    studentAttendedEvents.computeIfAbsent(stu.getId(), k -> new HashSet<>()).add(evId);
                }
            }
        }

        // Build clean contiguous daily timeline covering up to last 14 days (or full active range if <= 21 days)
        List<RegistrationPointDto> timeline = new ArrayList<>();
        if (!dailyCounts.isEmpty()) {
            LocalDate today = LocalDate.now(zone);
            LocalDate firstDay = dailyCounts.firstKey();
            LocalDate lastDay = dailyCounts.lastKey().isAfter(today) ? dailyCounts.lastKey() : today;
            LocalDate startDay = firstDay.isBefore(lastDay.minusDays(20))
                ? lastDay.minusDays(13)
                : (firstDay.isAfter(lastDay.minusDays(6)) ? lastDay.minusDays(6) : firstDay);

            long priorCumulative = dailyCounts.headMap(startDay, false)
                .values()
                .stream()
                .mapToLong(Long::longValue)
                .sum();
            long running = priorCumulative;
            for (LocalDate d = startDay; !d.isAfter(lastDay); d = d.plusDays(1)) {
                long c = dailyCounts.getOrDefault(d, 0L);
                running += c;
                timeline.add(new RegistrationPointDto(
                    d.toString(),
                    d.format(labelFmt),
                    c,
                    running
                ));
            }
        }

        List<TopEventStatDto> topEvents = events.stream()
            .map(ev -> new TopEventStatDto(
                ev.getId(),
                ev.getTitle(),
                ev.getCategory(),
                regByEvent.getOrDefault(ev.getId(), 0L),
                attendedByEvent.getOrDefault(ev.getId(), 0L)
            ))
            .sorted(
                Comparator.comparingLong(TopEventStatDto::registeredCount).reversed()
                    .thenComparing(Comparator.comparingLong(TopEventStatDto::attendedCount).reversed())
                    .thenComparing(TopEventStatDto::title, String.CASE_INSENSITIVE_ORDER)
            )
            .limit(5)
            .toList();

        List<TopStudentStatDto> topStudents = studentUsers.entrySet().stream()
            .map(entry -> {
                UUID uid = entry.getKey();
                AppUser u = entry.getValue();
                long regCount = studentRegEvents.getOrDefault(uid, Set.of()).size();
                long attCount = studentAttendedEvents.getOrDefault(uid, Set.of()).size();
                return new TopStudentStatDto(
                    uid,
                    u.getFullName(),
                    blankToNull(u.getDepartment()),
                    blankToNull(u.getCollegeYear()),
                    regCount,
                    attCount
                );
            })
            .sorted(
                Comparator.comparingLong(TopStudentStatDto::registeredEventsCount).reversed()
                    .thenComparing(Comparator.comparingLong(TopStudentStatDto::attendedEventsCount).reversed())
                    .thenComparing(TopStudentStatDto::fullName, String.CASE_INSENSITIVE_ORDER)
            )
            .limit(5)
            .toList();

        return ResponseEntity.ok(new DomainInsightsResponse(
            scopeDomain != null ? scopeDomain : "All Domains",
            regs.size(),
            totalAttended,
            pastTotalRegistrations,
            pastTotalAttended,
            timeline,
            topEvents,
            topStudents
        ));
    }

    @PostMapping
    @Transactional
    public ResponseEntity<EventItemDto> createEvent(
        Authentication authentication,
        @Valid @RequestBody CreateCommunityEventRequest request
    ) {
        AppUser host = requireVerifiedHost(authentication);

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
        event.setRegistrationDeadline(request.registrationDeadline());
        event.setParticipantLimit(request.participantLimit());
        event.setXpReward(Math.max(0, request.xpReward()));
        event.setCreatedByUserId(host.getId());
        event.setCoreTeamDomain(blankToNull(host.getCoreTeamDomain()));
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

        List<SpeakerDto> cleanSpeakers = sanitizeSpeakers(request.speakers());
        event.setSpeakersJson(cleanSpeakers.isEmpty() ? null : MAPPER.writeValueAsString(cleanSpeakers));

        CommunityEvent saved = eventRepository.save(event);
        return ResponseEntity.status(HttpStatus.CREATED).body(toDto(saved, null, 0L, 0L));
    }

    @GetMapping("/{eventId}/participants")
    public ResponseEntity<List<EventParticipantDto>> listEventParticipants(
        Authentication authentication,
        @PathVariable UUID eventId
    ) {
        AppUser host = requireVerifiedHost(authentication);
        CommunityEvent event = findEventOrThrow(eventId);
        verifyHostOwnsEvent(host, event);

        List<EventRegistration> regs =
            registrationRepository.findAllByEventIdWithUserOrderByRegisteredAtAsc(eventId);
        List<UUID> userIds = regs.stream().map(r -> r.getUser().getId()).distinct().toList();
        Map<UUID, AppUser> usersById = userIds.isEmpty()
            ? Map.of()
            : userRepository.findAllById(userIds).stream()
                .collect(Collectors.toMap(AppUser::getId, Function.identity(), (a, b) -> a));

        AtomicInteger counter = new AtomicInteger(1);
        List<EventParticipantDto> rows = regs.stream()
            .map(reg -> {
                AppUser u = usersById.getOrDefault(reg.getUser().getId(), reg.getUser());
                String ghUser = blankToNull(u.getGithubUsername());
                String ghUrl = blankToNull(u.getGithubUrl());
                if (ghUrl == null && ghUser != null) {
                    ghUrl = "https://github.com/" + ghUser;
                }
                return new EventParticipantDto(
                    counter.getAndIncrement(),
                    u.getId(),
                    u.getFullName(),
                    u.getEmail(),
                    blankToNull(u.getDepartment()),
                    blankToNull(u.getCollegeYear()),
                    ghUser,
                    ghUrl,
                    blankToNull(u.getLinkedinUrl()),
                    reg.getRegisteredAt(),
                    reg.isAttended()
                );
            })
            .toList();

        return ResponseEntity.ok(rows);
    }

    @PostMapping("/{eventId}/attendance")
    @Transactional
    public ResponseEntity<List<EventParticipantDto>> updateAttendance(
        Authentication authentication,
        @PathVariable UUID eventId,
        @RequestBody UpdateAttendanceRequest request
    ) {
        AppUser host = requireVerifiedHost(authentication);
        CommunityEvent event = findEventOrThrow(eventId);
        verifyHostOwnsEvent(host, event);

        Set<UUID> attendedIds = request.attendedUserIds() != null
            ? new HashSet<>(request.attendedUserIds())
            : Set.of();
        xpService.syncEventAttendance(eventId, attendedIds);

        return listEventParticipants(authentication, eventId);
    }

    @PatchMapping("/{eventId}")
    @Transactional
    public ResponseEntity<EventItemDto> updateEvent(
        Authentication authentication,
        @PathVariable UUID eventId,
        @Valid @RequestBody UpdateCommunityEventRequest request
    ) {
        AppUser host = requireVerifiedHost(authentication);
        CommunityEvent event = findEventOrThrow(eventId);
        verifyHostOwnsEvent(host, event);

        if (request.eventDate() != null) {
            event.setEventDate(request.eventDate());
            event.setStatus(request.eventDate().isBefore(Instant.now()) ? "PAST" : "UPCOMING");
        }
        if (request.eventTime() != null) {
            event.setEventTime(blankToNull(request.eventTime()));
        }
        if (request.duration() != null) {
            event.setDuration(blankToNull(request.duration()));
        }
        if (request.eventMode() != null) {
            event.setEventMode(blankToNull(request.eventMode()));
        }
        if (request.location() != null) {
            event.setLocation(blankToNull(request.location()));
        }
        if (Boolean.TRUE.equals(request.clearRegistrationDeadline())) {
            event.setRegistrationDeadline(null);
        } else if (request.registrationDeadline() != null) {
            event.setRegistrationDeadline(request.registrationDeadline());
        }
        if (Boolean.TRUE.equals(request.clearParticipantLimit())) {
            event.setParticipantLimit(null);
        } else if (request.participantLimit() != null) {
            event.setParticipantLimit(request.participantLimit());
        }
        if (request.registrationClosed() != null) {
            event.setRegistrationClosed(request.registrationClosed());
        }
        if (request.speakers() != null) {
            List<SpeakerDto> cleanSpeakers = sanitizeSpeakers(request.speakers());
            event.setSpeakersJson(cleanSpeakers.isEmpty() ? null : MAPPER.writeValueAsString(cleanSpeakers));
        }

        CommunityEvent saved = eventRepository.save(event);
        return ResponseEntity.ok(toDto(
            saved,
            null,
            registrationRepository.countByEventId(eventId),
            registrationRepository.countByEventIdAndAttendedTrue(eventId)
        ));
    }

    @PostMapping("/{eventId}/announcements")
    @Transactional
    public ResponseEntity<EventItemDto> createAnnouncement(
        Authentication authentication,
        @PathVariable UUID eventId,
        @Valid @RequestBody CreateAnnouncementRequest request
    ) {
        AppUser host = requireVerifiedHost(authentication);
        CommunityEvent event = findEventOrThrow(eventId);
        verifyHostOwnsEvent(host, event);

        List<EventAnnouncementDto> list = new ArrayList<>(parseAnnouncements(event.getAnnouncementsJson()));
        list.add(0, new EventAnnouncementDto(
            UUID.randomUUID().toString(),
            request.message().trim(),
            Instant.now()
        ));
        event.setAnnouncementsJson(MAPPER.writeValueAsString(list));

        CommunityEvent saved = eventRepository.save(event);
        return ResponseEntity.status(HttpStatus.CREATED).body(
            toDto(
                saved,
                null,
                registrationRepository.countByEventId(eventId),
                registrationRepository.countByEventIdAndAttendedTrue(eventId)
            )
        );
    }

    @DeleteMapping("/{eventId}/announcements/{announcementId}")
    @Transactional
    public ResponseEntity<EventItemDto> deleteAnnouncement(
        Authentication authentication,
        @PathVariable UUID eventId,
        @PathVariable String announcementId
    ) {
        AppUser host = requireVerifiedHost(authentication);
        CommunityEvent event = findEventOrThrow(eventId);
        verifyHostOwnsEvent(host, event);

        List<EventAnnouncementDto> next = parseAnnouncements(event.getAnnouncementsJson()).stream()
            .filter(a -> !a.id().equals(announcementId))
            .toList();
        event.setAnnouncementsJson(next.isEmpty() ? null : MAPPER.writeValueAsString(next));

        CommunityEvent saved = eventRepository.save(event);
        return ResponseEntity.ok(toDto(
            saved,
            null,
            registrationRepository.countByEventId(eventId),
            registrationRepository.countByEventIdAndAttendedTrue(eventId)
        ));
    }

    @DeleteMapping("/{eventId}")
    @Transactional
    public ResponseEntity<Map<String, Object>> deleteEvent(
        Authentication authentication,
        @PathVariable UUID eventId
    ) {
        AppUser host = requireVerifiedHost(authentication);
        CommunityEvent event = findEventOrThrow(eventId);
        verifyHostOwnsEvent(host, event);
        jdbcTemplate.update("DELETE FROM user_notifications WHERE event_id = ?", eventId);
        jdbcTemplate.update("DELETE FROM event_certificates WHERE event_id = ?", eventId);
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
            if (event.isRegistrationClosed()) {
                throw new ApiException(
                    HttpStatus.CONFLICT,
                    "REGISTRATION_CLOSED",
                    "Registration has been closed."
                );
            }
            if (event.getRegistrationDeadline() != null && Instant.now().isAfter(event.getRegistrationDeadline())) {
                throw new ApiException(
                    HttpStatus.CONFLICT,
                    "REGISTRATION_CLOSED",
                    "The registration deadline for this event has passed."
                );
            }
            if (event.getParticipantLimit() != null
                && registrationRepository.countByEventId(eventId) >= event.getParticipantLimit()) {
                throw new ApiException(
                    HttpStatus.CONFLICT,
                    "EVENT_FULL",
                    "This event has reached its total participant limit."
                );
            }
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
                "You can only manage events created by your Core Team."
            );
        }
    }

    private static List<SpeakerDto> sanitizeSpeakers(List<SpeakerDto> raw) {
        if (raw == null) return List.of();
        return raw.stream()
            .map(s -> new SpeakerDto(
                s.name() != null ? s.name().trim() : "",
                s.role() != null ? s.role().trim() : ""
            ))
            .filter(s -> !s.name().isEmpty() || !s.role().isEmpty())
            .toList();
    }

    private static EventItemDto toDto(
        CommunityEvent ev,
        EventRegistration reg,
        long registeredCount,
        long eventAttendedCount
    ) {
        String effectiveStatus = (ev.getEventDate() != null && ev.getEventDate().isBefore(Instant.now()))
            ? "PAST"
            : ("PAST".equalsIgnoreCase(ev.getStatus()) ? "PAST" : "UPCOMING");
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
            ev.getRegistrationDeadline(),
            ev.getParticipantLimit(),
            registeredCount,
            eventAttendedCount,
            ev.isRegistrationClosed(),
            parseStringList(ev.getKeyPoints()),
            parseSpeakers(ev.getSpeakersJson()),
            parseAnnouncements(ev.getAnnouncementsJson()),
            ev.getXpReward(),
            effectiveStatus,
            ev.getCoreTeamDomain(),
            ev.getCreatedAt(),
            reg != null,
            reg != null && reg.isAttended(),
            reg != null ? reg.getAttendedAt() : null
        );
    }

    private static List<EventAnnouncementDto> parseAnnouncements(String raw) {
        if (raw == null || raw.isBlank()) return List.of();
        try {
            List<EventAnnouncementDto> list = MAPPER.readValue(raw, new TypeReference<>() {});
            return list != null ? list : List.of();
        } catch (Exception ex) {
            return List.of();
        }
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
