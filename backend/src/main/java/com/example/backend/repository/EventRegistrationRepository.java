package com.example.backend.repository;

import com.example.backend.domain.EventRegistration;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface EventRegistrationRepository extends JpaRepository<EventRegistration, UUID> {
    Optional<EventRegistration> findByUserIdAndEventId(UUID userId, UUID eventId);
    List<EventRegistration> findAllByUserId(UUID userId);
    long countByUserIdAndAttendedTrue(UUID userId);
}
