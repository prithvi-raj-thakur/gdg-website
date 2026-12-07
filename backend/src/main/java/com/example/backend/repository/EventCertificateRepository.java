package com.example.backend.repository;

import com.example.backend.domain.EventCertificate;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface EventCertificateRepository extends JpaRepository<EventCertificate, UUID> {
    List<EventCertificate> findAllByUserIdOrderByIssuedAtDesc(UUID userId);
    List<EventCertificate> findAllByEventIdOrderByIssuedAtAsc(UUID eventId);
    Optional<EventCertificate> findByEventIdAndUserIdAndCertificateTypeIgnoreCase(
        UUID eventId,
        UUID userId,
        String certificateType
    );
    Optional<EventCertificate> findByCertificateCodeIgnoreCase(String certificateCode);
    long countByUserId(UUID userId);
}
