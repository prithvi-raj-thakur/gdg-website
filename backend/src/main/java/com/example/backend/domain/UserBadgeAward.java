package com.example.backend.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(
    name = "user_badge_awards",
    uniqueConstraints = {
        @UniqueConstraint(name = "uk_user_badge_award", columnNames = {"user_id", "badge_id"})
    },
    indexes = {
        @Index(name = "idx_badge_award_badge", columnList = "badge_id")
    }
)
@Getter
@Setter
@NoArgsConstructor
public class UserBadgeAward {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "badge_id", nullable = false)
    private CustomBadge badge;

    @Column(name = "awarded_at", nullable = false, updatable = false)
    private Instant awardedAt;

    @PrePersist
    void onCreate() {
        this.awardedAt = Instant.now();
    }
}
