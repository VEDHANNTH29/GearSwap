package com.gearswap.model;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(
    name = "trust_reports",
    uniqueConstraints = {
        @UniqueConstraint(
            name = "uk_trust_reports_reporter_request",
            columnNames = {"reporter_id", "request_id"}
        )
    },
    indexes = {
        @Index(name = "idx_trust_reports_target_user_id", columnList = "target_user_id"),
        @Index(name = "idx_trust_reports_request_id", columnList = "request_id")
    }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TrustReport {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "reporter_id", nullable = false)
    private Long reporterId;

    @Column(name = "target_user_id", nullable = false)
    private Long targetUserId;

    @Column(name = "request_id", nullable = false)
    private Long requestId;

    @Column(nullable = false, length = 100)
    private String reason;

    @Column(nullable = true, length = 300)
    private String details;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    public void prePersist() {
        if (this.reason != null) {
            this.reason = this.reason.trim();
        }
        if (this.details != null) {
            this.details = this.details.trim();
        }
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
    }
}
