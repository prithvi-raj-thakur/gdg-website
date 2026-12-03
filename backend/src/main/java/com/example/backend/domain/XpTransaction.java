package com.example.backend.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(
    name = "xp_transactions",
    indexes = {
        @Index(name = "idx_xp_award_key", columnList = "award_key", unique = true),
        @Index(name = "idx_xp_user_created", columnList = "user_id, created_at")
    }
)
@Getter
@Setter
@NoArgsConstructor
public class XpTransaction {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @Column(name = "award_key", nullable = false, unique = true, length = 160)
    private String awardKey;

    @Enumerated(EnumType.STRING)
    @Column(name = "source_type", nullable = false, length = 40)
    private XpSourceType sourceType;

    @Column(nullable = false, length = 255)
    private String description;

    @Column(nullable = false)
    private int amount;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        if (this.createdAt == null) {
            this.createdAt = Instant.now();
        }
    }
}
