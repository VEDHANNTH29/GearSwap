package com.gearswap.dto.request;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RequestItemSummaryDto {
    private Long id;
    private String title;
    private String category;
    private String listingType;
    private Double price;
    private String imageUrl;
    private String status;

    @JsonProperty("_id")
    public Long getMongoId() {
        return id;
    }
}
