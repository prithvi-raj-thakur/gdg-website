package com.example.backend.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(
    name = "event_registrations",
    uniqueConstraints = {
        @UniqueConstraint(name = "uk_event_reg_user_event", columnNames = {"user_id", "event_id"})
    },
    indexes = {
        @Index(name = "idx_event_reg_event", columnList = "event_id"),
        @Index(name = "idx_event_reg_registered_at", columnList = "registered_at")
    }
)
@Getter
@Setter
@NoArgsConstructor
public class EventRegistration {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "event_id", nullable = false)
    private CommunityEvent event;

    @Column(name = "registered_at", nullable = false, updatable = false)
    private Instant registeredAt;

    @Column(nullable = false)
    private boolean attended = false;

    @Column(name = "attended_at")
    private Instant attendedAt;

    @PrePersist
    void onCreate() {
        this.registeredAt = Instant.now();
    }
}
