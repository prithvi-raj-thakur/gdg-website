package com.example.backend.controller;

import com.example.backend.domain.AppUser;
import com.example.backend.domain.CommunityEvent;
import com.example.backend.domain.EventRegistration;
import com.example.backend.exception.ApiException;
import com.example.backend.repository.AppUserRepository;
import com.example.backend.repository.CommunityEventRepository;
import com.example.backend.repository.EventRegistrationRepository;
import com.example.backend.service.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/events")
public class EventController {

    public record EventItemDto(
        UUID id,
        String title,
        String description,
        String category,
        Instant eventDate,
        String location,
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

    private final CommunityEventRepository eventRepository;
    private final EventRegistrationRepository registrationRepository;
    private final AppUserRepository userRepository;

    public EventController(
        CommunityEventRepository eventRepository,
        EventRegistrationRepository registrationRepository,
        AppUserRepository userRepository
    ) {
        this.eventRepository = eventRepository;
        this.registrationRepository = registrationRepository;
        this.userRepository = userRepository;
    }

    @GetMapping
    public ResponseEntity<EventsResponse> listEvents(Authentication authentication) {
        UUID userId = requireUserId(authentication);
        List<CommunityEvent> events = eventRepository.findAllByOrderByEventDateAsc();
        Map<UUID, EventRegistration> regByEventId = registrationRepository.findAllByUserId(userId).stream()
            .collect(Collectors.toMap(r -> r.getEvent().getId(), Function.identity(), (a, b) -> a));

        List<EventItemDto> items = events.stream().map(ev -> {
            EventRegistration reg = regByEventId.get(ev.getId());
            return new EventItemDto(
                ev.getId(),
                ev.getTitle(),
                ev.getDescription(),
                ev.getCategory(),
                ev.getEventDate(),
                ev.getLocation(),
                ev.getXpReward(),
                ev.getStatus(),
                reg != null,
                reg != null && reg.isAttended(),
                reg != null ? reg.getAttendedAt() : null
            );
        }).toList();

        long upcomingCount = items.stream()
            .filter(e -> "UPCOMING".equalsIgnoreCase(e.status()))
            .count();
        long attendedCount = items.stream()
            .filter(EventItemDto::attended)
            .count();

        return ResponseEntity.ok(new EventsResponse(upcomingCount, attendedCount, items));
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

    private static UUID requireUserId(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof JwtService.JwtUserClaims claims)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Please sign in to continue.");
        }
        return claims.userId();
    }
}
