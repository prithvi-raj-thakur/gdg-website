package com.example.backend.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(
    name = "community_events",
    indexes = {
        @Index(name = "idx_event_date", columnList = "event_date"),
        @Index(name = "idx_event_domain", columnList = "core_team_domain")
    }
)
@Getter
@Setter
@NoArgsConstructor
public class CommunityEvent {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, length = 140)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(nullable = false, length = 40)
    private String category = "Workshop";

    @Column(name = "event_date", nullable = false)
    private Instant eventDate;

    @Column(name = "event_time", length = 20)
    private String eventTime;

    @Column(length = 40)
    private String duration;

    @Column(name = "event_mode", length = 30)
    private String eventMode;

    @Column(length = 140)
    private String location;

    @Column(name = "cover_image", columnDefinition = "TEXT")
    private String coverImage;

    @Column(name = "google_form_url", length = 500)
    private String googleFormUrl;

    @Column(name = "registration_deadline")
    private Instant registrationDeadline;

    @Column(name = "participant_limit")
    private Integer participantLimit;

    @Column(name = "registration_closed", nullable = false, columnDefinition = "boolean default false")
    private boolean registrationClosed = false;

    @Column(name = "key_points", columnDefinition = "TEXT")
    private String keyPoints;

    @Column(name = "speakers_json", columnDefinition = "TEXT")
    private String speakersJson;

    @Column(name = "announcements_json", columnDefinition = "TEXT")
    private String announcementsJson;

    @Column(name = "xp_reward", nullable = false)
    private int xpReward = 0;

    @Column(nullable = false, length = 20)
    private String status = "UPCOMING";

    @Column(name = "core_team_domain", length = 100)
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
