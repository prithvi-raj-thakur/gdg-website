package com.example.backend.controller;

import com.example.backend.domain.UserNotification;
import com.example.backend.exception.ApiException;
import com.example.backend.repository.UserNotificationRepository;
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

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    public record NotificationDto(
        UUID id,
        String title,
        String message,
        String linkRoute,
        UUID eventId,
        String certificateCode,
        boolean read,
        Instant createdAt
    ) {}

    public record NotificationsResponse(
        long unreadCount,
        List<NotificationDto> items
    ) {}

    private final UserNotificationRepository notificationRepository;

    public NotificationController(UserNotificationRepository notificationRepository) {
        this.notificationRepository = notificationRepository;
    }

    @GetMapping("/my")
    public ResponseEntity<NotificationsResponse> myNotifications(Authentication authentication) {
        UUID userId = requireUserId(authentication);
        List<UserNotification> list = notificationRepository.findAllByUserIdOrderByCreatedAtDesc(userId);
        long unread = notificationRepository.countByUserIdAndReadFalse(userId);
        return ResponseEntity.ok(new NotificationsResponse(
            unread,
            list.stream().map(NotificationController::toDto).toList()
        ));
    }

    @PostMapping("/{notificationId}/read")
    @Transactional
    public ResponseEntity<NotificationDto> markRead(
        Authentication authentication,
        @PathVariable UUID notificationId
    ) {
        UUID userId = requireUserId(authentication);
        UserNotification notif = notificationRepository.findByIdAndUserId(notificationId, userId)
            .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Notification not found."));
        if (!notif.isRead()) {
            notif.setRead(true);
            notif = notificationRepository.save(notif);
        }
        return ResponseEntity.ok(toDto(notif));
    }

    @PostMapping("/read-all")
    @Transactional
    public ResponseEntity<Map<String, Object>> markAllRead(Authentication authentication) {
        UUID userId = requireUserId(authentication);
        List<UserNotification> unread = notificationRepository.findAllByUserIdOrderByCreatedAtDesc(userId)
            .stream()
            .filter(n -> !n.isRead())
            .toList();
        unread.forEach(n -> n.setRead(true));
        if (!unread.isEmpty()) {
            notificationRepository.saveAll(unread);
        }
        return ResponseEntity.ok(Map.of("markedRead", unread.size()));
    }

    private static UUID requireUserId(Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof JwtService.JwtUserClaims claims)) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "UNAUTHORIZED", "Please sign in to continue.");
        }
        return claims.userId();
    }

    private static NotificationDto toDto(UserNotification n) {
        return new NotificationDto(
            n.getId(),
            n.getTitle(),
            n.getMessage(),
            n.getLinkRoute(),
            n.getEventId(),
            n.getCertificateCode(),
            n.isRead(),
            n.getCreatedAt()
        );
    }
}
