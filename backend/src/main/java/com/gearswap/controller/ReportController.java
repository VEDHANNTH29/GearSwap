package com.gearswap.controller;

import com.gearswap.cache.MarketplaceCacheFacade;
import com.gearswap.dto.report.CreateReportRequest;
import com.gearswap.dto.report.ReportResponse;
import com.gearswap.security.UserPrincipal;
import com.gearswap.service.ReportService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/reports")
@RequiredArgsConstructor
public class ReportController {

    private final ReportService reportService;
    private final MarketplaceCacheFacade marketplaceCacheFacade;

    @PostMapping
    public ResponseEntity<ReportResponse> createReport(
        @RequestBody(required = false) CreateReportRequest request,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        ReportResponse created = reportService.createReport(request, principal.getId());
        marketplaceCacheFacade.evictMarketplaceItems();
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }
}
