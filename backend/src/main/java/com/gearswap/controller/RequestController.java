package com.gearswap.controller;

import com.gearswap.cache.MarketplaceCacheFacade;
import com.gearswap.dto.request.*;
import com.gearswap.security.UserPrincipal;
import com.gearswap.service.RequestService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/requests")
@RequiredArgsConstructor
public class RequestController {

    private final RequestService requestService;
    private final MarketplaceCacheFacade marketplaceCacheFacade;

    @PostMapping
    public ResponseEntity<RequestResponse> createRequest(
        @RequestBody(required = false) CreateExchangeRequest request,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        RequestResponse created = requestService.createRequest(request, principal.getId());
        marketplaceCacheFacade.evictMarketplaceItems();
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping("/incoming")
    public ResponseEntity<RequestListResponse> getIncoming(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(requestService.getIncomingRequests(principal.getId()));
    }

    @GetMapping("/outgoing")
    public ResponseEntity<RequestListResponse> getOutgoing(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(requestService.getOutgoingRequests(principal.getId()));
    }

    @PatchMapping("/{id}/respond")
    public ResponseEntity<RequestResponse> respond(
        @PathVariable Long id,
        @RequestBody(required = false) RespondRequest body,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        RequestResponse updated = requestService.respondToRequest(id, body, principal.getId());
        marketplaceCacheFacade.evictMarketplaceItems();
        return ResponseEntity.ok(updated);
    }

    @PatchMapping("/{id}/return")
    public ResponseEntity<RequestResponse> markReturned(
        @PathVariable Long id,
        @AuthenticationPrincipal UserPrincipal principal
    ) {
        RequestResponse updated = requestService.markAsReturned(id, principal.getId());
        marketplaceCacheFacade.evictMarketplaceItems();
        return ResponseEntity.ok(updated);
    }
}
