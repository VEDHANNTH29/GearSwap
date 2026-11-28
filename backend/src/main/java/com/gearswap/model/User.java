package com.gearswap.model;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(
    name = "users",
    indexes = {
        @Index(name = "idx_users_email", columnList = "email", unique = true)
    }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String name;

    @Column(nullable = false, unique = true, length = 190)
    private String email;

    @Column(nullable = true)
    private String password;

    @Column(nullable = true, length = 20)
    private String department;

    @Column(name = "whatsapp_number", nullable = true, length = 30)
    private String whatsappNumber;

    @Builder.Default
    @Column(name = "is_email_verified", nullable = false)
    private boolean isEmailVerified = false;

    @Builder.Default
    @Column(name = "is_college_verified", nullable = false)
    private boolean isCollegeVerified = false;

    @Column(name = "otp_code", length = 100)
    private String otpCode;

    @Column(name = "otp_expiry")
    private LocalDateTime otpExpiry;

    @Builder.Default
    @Column(name = "otp_attempts")
    private Integer otpAttempts = 0;

    @Builder.Default
    @Column(name = "auth_provider", nullable = false, length = 20)
    private String authProvider = "LOCAL";

    @Builder.Default
    @Column(name = "report_count", nullable = true)
    private Integer reportCount = 0;

    @Builder.Default
    @Column(name = "is_flagged", nullable = true)
    private Boolean isFlagged = false;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    public void prePersist() {
        if (this.email != null) {
            this.email = this.email.trim().toLowerCase();
            if (!this.isCollegeVerified && isCollegeDomain(this.email)) {
                this.isCollegeVerified = true;
            }
        }
        if (this.name != null) {
            this.name = this.name.trim();
        }
        if (this.whatsappNumber != null) {
            this.whatsappNumber = this.whatsappNumber.trim();
        }
        if (this.authProvider == null || this.authProvider.isBlank()) {
            this.authProvider = "LOCAL";
        }
        if (this.reportCount == null) {
            this.reportCount = 0;
        }
        if (this.isFlagged == null) {
            this.isFlagged = false;
        }
        if (this.otpAttempts == null) {
            this.otpAttempts = 0;
        }
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
    }

    public static boolean isCollegeDomain(String normalizedEmail) {
        if (normalizedEmail == null) return false;
        return normalizedEmail.endsWith(".ac.in") || normalizedEmail.endsWith(".edu.in");
    }
}
