package com.gearswap.dto.report;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ReportResponse {
    private boolean success;
    private String message;
    private Integer reportCount;
    @JsonProperty("isFlagged")
    private Boolean isFlagged;
}
