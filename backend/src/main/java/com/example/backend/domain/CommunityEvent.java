package com.example.backend.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "community_events")
@Getter
@Setter
@NoArgsConstructor
public class CommunityEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, length = 140)
    private String title;

    @Column(length = 500)
    private String description;

    @Column(nullable = false, length = 40)
    private String category = "workshop";

    @Column(name = "event_date", nullable = false)
    private Instant eventDate;

    @Column(length = 140)
    private String location;

    @Column(name = "xp_reward", nullable = false)
    private int xpReward = 0;

    @Column(nullable = false, length = 20)
    private String status = "UPCOMING";

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        this.createdAt = Instant.now();
    }
}
