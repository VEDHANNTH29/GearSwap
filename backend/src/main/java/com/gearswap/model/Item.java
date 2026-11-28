package com.gearswap.model;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(
    name = "items",
    indexes = {
        @Index(name = "idx_items_owner_id", columnList = "owner_id"),
        @Index(name = "idx_items_status", columnList = "status"),
        @Index(name = "idx_items_category", columnList = "category"),
        @Index(name = "idx_items_listing_type", columnList = "listing_type"),
        @Index(name = "idx_items_department", columnList = "department"),
        @Index(name = "idx_items_semester", columnList = "semester")
    }
)
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Item {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @Column(nullable = false, length = 60)
    private String category;

    @Column(name = "listing_type", nullable = false, length = 20)
    private String listingType;

    @Column(nullable = false)
    private Double price;

    @Column(nullable = false, length = 60)
    private String department;

    @Column(nullable = false)
    private Integer semester;

    @Column(name = "image_url", nullable = true, columnDefinition = "TEXT")
    private String imageUrl;

    @Column(nullable = false, length = 30)
    private String status;

    @Builder.Default
    @Column(name = "is_urgent", nullable = true)
    private Boolean isUrgent = false;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "owner_id", nullable = false)
    private User owner;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    public void prePersist() {
        if ("Borrow".equals(this.listingType) || this.price == null) {
            this.price = 0.0;
        }
        if (this.imageUrl == null) {
            this.imageUrl = "";
        }
        if (this.status == null || this.status.isBlank()) {
            this.status = "Available";
        }
        if (this.isUrgent == null) {
            this.isUrgent = false;
        }
        if (this.createdAt == null) {
            this.createdAt = LocalDateTime.now();
        }
    }
}
