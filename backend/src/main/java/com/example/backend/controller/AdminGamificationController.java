package com.example.backend.controller;

import com.example.backend.domain.AppUser;
import com.example.backend.domain.CommunityEvent;
import com.example.backend.domain.CustomBadge;
import com.example.backend.domain.UserRole;
import com.example.backend.dto.UserResponse;
import com.example.backend.exception.ApiException;
import com.example.backend.repository.CommunityEventRepository;
import com.example.backend.repository.CustomBadgeRepository;
import com.example.backend.service.JwtService;
import com.example.backend.service.XpService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.UUID;

@RestController
@RequestMapping("/api/admin")
public class AdminGamificationController {

    public record CreateEventRequest(
        @NotBlank @Size(max = 140) String title,
        @Size(max = 10000) String description,
        @Size(max = 40) String category,
        @NotNull Instant eventDate,
        @Size(max = 140) String location,
        @Min(0) int xpReward,
        @Size(max = 20) String status
    ) {}

    public record CreateBadgeRequest(
        @NotBlank @Size(max = 100) String name,
        @Size(max = 260) String description,
        @Size(max = 30) String icon,
        @Size(max = 20) String color,
        @Size(max = 30) String category,
        @Min(0) int xpReward
    ) {}

    private final CommunityEventRepository eventRepository;
    private final CustomBadgeRepository badgeRepository;
    private final XpService xpService;

    public AdminGamificationController(
        CommunityEventRepository eventRepository,
        CustomBadgeRepository badgeRepository,
        XpService xpService
    ) {
        this.eventRepository = eventRepository;
        this.badgeRepository = badgeRepository;
        this.xpService = xpService;
    }

    @PostMapping("/events")
    public ResponseEntity<CommunityEvent> createEvent(
        Authentication authentication,
        @Valid @RequestBody CreateEventRequest request
    ) {
        requireAdmin(authentication);
        CommunityEvent event = new CommunityEvent();
        event.setTitle(request.title().trim());
        event.setDescription(request.description() != null ? request.description().trim() : null);
        event.setCategory((request.category() != null && !request.category().isBlank())
            ? request.category().trim()
            : "workshop");
        event.setEventDate(request.eventDate());
        event.setLocation(request.location() != null ? request.location().trim() : null);
        event.setXpReward(Math.max(0, request.xpReward()));
        event.setStatus((request.status() != null && !request.status().isBlank())
            ? request.status().trim().toUpperCase()
            : "UPCOMING");
        return ResponseEntity.status(HttpStatus.CREATED).body(eventRepository.save(event));
    }

    @PostMapping("/events/{eventId}/attend/{userId}")
    public ResponseEntity<UserResponse> markEventAttendance(
        Authentication authentication,
        @PathVariable UUID eventId,
        @PathVariable UUID userId
    ) {
        requireAdmin(authentication);
        AppUser updated = xpService.awardEventAttendance(eventId, userId);
        return ResponseEntity.ok(UserResponse.from(updated));
    }

    @PostMapping("/badges")
    public ResponseEntity<CustomBadge> createBadge(
        Authentication authentication,
        @Valid @RequestBody CreateBadgeRequest request
    ) {
        requireAdmin(authentication);
        String trimmedName = request.name().trim();
        if (badgeRepository.findByNameIgnoreCase(trimmedName).isPresent()) {
            throw new ApiException(HttpStatus.CONFLICT, "BADGE_EXISTS", "A badge with this name already exists.");
        }
        CustomBadge badge = new CustomBadge();
        badge.setName(trimmedName);
        badge.setDescription(request.description() != null ? request.description().trim() : null);
        badge.setIcon((request.icon() != null && !request.icon().isBlank()) ? request.icon().trim() : "star");
        badge.setColor((request.color() != null && !request.color().isBlank()) ? request.color().trim() : "blue");
        badge.setCategory((request.category() != null && !request.category().isBlank())
            ? request.category().trim()
            : "special");
        badge.setXpReward(Math.max(0, request.xpReward()));
        return ResponseEntity.status(HttpStatus.CREATED).body(badgeRepository.save(badge));
    }

    @PostMapping("/badges/{badgeId}/award/{userId}")
    public ResponseEntity<UserResponse> awardBadge(
        Authentication authentication,
        @PathVariable UUID badgeId,
        @PathVariable UUID userId
    ) {
        requireAdmin(authentication);
        AppUser updated = xpService.awardBadge(badgeId, userId);
        return ResponseEntity.ok(UserResponse.from(updated));
    }

    private static void requireAdmin(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof JwtService.JwtUserClaims claims)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Please sign in to continue.");
        }
        if (claims.role() != UserRole.ADMIN) {
            throw new ApiException(HttpStatus.FORBIDDEN, "FORBIDDEN", "Admin privileges required.");
        }
    }
}
