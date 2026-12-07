package com.example.backend.repository;

import com.example.backend.domain.UserNotification;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface UserNotificationRepository extends JpaRepository<UserNotification, UUID> {
    List<UserNotification> findAllByUserIdOrderByCreatedAtDesc(UUID userId);
    List<UserNotification> findAllByEventId(UUID eventId);
    Optional<UserNotification> findByIdAndUserId(UUID id, UUID userId);
    Optional<UserNotification> findByUserIdAndCertificateCodeIgnoreCase(UUID userId, String certificateCode);
    long countByUserIdAndReadFalse(UUID userId);
}
