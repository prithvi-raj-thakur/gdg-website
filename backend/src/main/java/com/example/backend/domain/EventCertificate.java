package com.example.backend.domain;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(
    name = "event_certificates",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uk_event_cert_event_user_type",
            columnNames = {"event_id", "user_id", "certificate_type"}
        )
    },
    indexes = {
        @Index(name = "idx_event_cert_user", columnList = "user_id"),
        @Index(name = "idx_event_cert_code", columnList = "certificate_code")
    }
)
@Getter
@Setter
@NoArgsConstructor
public class EventCertificate {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "certificate_code", nullable = false, unique = true, length = 32)
    private String certificateCode;

    @Column(name = "certificate_type", nullable = false, length = 60, columnDefinition = "varchar(60) default 'Participation'")
    private String certificateType = "Participation";

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "event_id", nullable = false)
    private CommunityEvent event;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private AppUser user;

    @Column(name = "recipient_name", nullable = false, length = 140)
    private String recipientName;

    @Column(name = "recipient_department", length = 100)
    private String recipientDepartment;

    @Column(name = "recipient_year", length = 40)
    private String recipientYear;

    @Column(name = "event_title", nullable = false, length = 160)
    private String eventTitle;

    @Column(name = "event_category", length = 40)
    private String eventCategory;

    @Column(name = "core_team_domain", length = 100)
    private String coreTeamDomain;

    @Column(name = "event_date", nullable = false)
    private Instant eventDate;

    @Column(name = "template_image", columnDefinition = "TEXT")
    private String templateImage;

    @Column(name = "name_x", nullable = false)
    private int nameX = 50;

    @Column(name = "name_y", nullable = false)
    private int nameY = 52;

    @Column(name = "name_color", nullable = false, length = 24)
    private String nameColor = "#0f172a";

    @Column(name = "font_scale", nullable = false)
    private int fontScale = 100;

    @Column(name = "qr_position", nullable = false, length = 24)
    private String qrPosition = "bottom-right";

    @Column(name = "issued_by_user_id")
    private UUID issuedByUserId;

    @Column(name = "issued_at", nullable = false)
    private Instant issuedAt;

    @PrePersist
    void onCreate() {
        if (this.issuedAt == null) {
            this.issuedAt = Instant.now();
        }
    }
}
