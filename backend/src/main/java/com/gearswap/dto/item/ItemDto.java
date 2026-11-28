package com.gearswap.dto.item;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ItemDto {
    private Long id;
    private String title;
    private String description;
    private String category;
    private String listingType;
    private Double price;
    private String department;
    private String semester;
    private String imageUrl;
    private String status;
    @JsonProperty("isUrgent")
    private Boolean isUrgent;
    private OwnerSummaryDto ownerId;
    private LocalDateTime createdAt;

    @JsonProperty("_id")
    public Long getMongoId() {
        return id;
    }
}
