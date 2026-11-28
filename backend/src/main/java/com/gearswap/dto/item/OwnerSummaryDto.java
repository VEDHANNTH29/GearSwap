package com.gearswap.dto.item;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OwnerSummaryDto {
    private Long id;
    private String name;
    private String department;
    @JsonProperty("isCollegeVerified")
    private boolean isCollegeVerified;

    @JsonProperty("_id")
    public Long getMongoId() {
        return id;
    }
}
