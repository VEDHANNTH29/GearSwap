package com.gearswap.dto.report;

import lombok.Data;

@Data
public class CreateReportRequest {
    private Long requestId;
    private Long targetUserId;
    private String reason;
    private String details;
}
