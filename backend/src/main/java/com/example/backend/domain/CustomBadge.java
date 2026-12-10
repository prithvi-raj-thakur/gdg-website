package com.example.backend.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "custom_badges")
@Getter
@Setter
@NoArgsConstructor
public class CustomBadge {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, unique = true, length = 100)
    private String name;

    @Column(length = 260)
    private String description;

    @Column(nullable = false, length = 30)
    private String icon = "star";

    @Column(nullable = false, length = 20)
    private String color = "blue";

    @Column(nullable = false, length = 30)
    private String category = "special";

    @Column(name = "xp_reward", nullable = false)
    private int xpReward = 0;

    @Column(name = "image_url", columnDefinition = "TEXT")
    private String imageUrl;

    @Column(name = "core_team_domain", length = 80)
    private String coreTeamDomain;

    @Column(name = "created_by_user_id")
    private UUID createdByUserId;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        this.createdAt = Instant.now();
    }
}
