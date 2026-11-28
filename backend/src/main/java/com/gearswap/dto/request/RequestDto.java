package com.gearswap.dto.request;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RequestDto {
    private Long id;
    private RequestItemSummaryDto itemId;
    private RequestPersonDto requesterId;
    private RequestPersonDto ownerId;
    private String message;
    private String meetupSpot;
    private LocalDate returnDate;
    private String status;
    private Boolean reportedByMe;
    private LocalDateTime createdAt;

    @JsonProperty("_id")
    public Long getMongoId() {
        return id;
    }
}
