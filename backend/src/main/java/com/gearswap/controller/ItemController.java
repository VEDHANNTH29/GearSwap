package com.gearswap.controller;

import com.gearswap.cache.MarketplaceCacheFacade;
import com.gearswap.dto.item.*;
import com.gearswap.exception.UnauthorizedException;
import com.gearswap.model.User;
import com.gearswap.repository.UserRepository;
import com.gearswap.security.UserPrincipal;
import com.gearswap.service.ItemService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/items")
@RequiredArgsConstructor
public class ItemController {

    private final ItemService itemService;
    private final UserRepository userRepository;
    private final MarketplaceCacheFacade marketplaceCacheFacade;

    @PostMapping
    public ResponseEntity<ItemResponse> createItem(
        @RequestBody(required = false) CreateItemRequest request,
        Authentication authentication
    ) {
        ItemResponse created = itemService.createItem(request, resolveUserId(authentication));
        marketplaceCacheFacade.evictMarketplaceItems();
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping
    public ResponseEntity<ItemListResponse> getMarketplaceItems(
        @RequestParam(required = false) String category,
        @RequestParam(required = false) String listingType,
        @RequestParam(required = false) String department,
        @RequestParam(required = false) String semester,
        @RequestParam(required = false) String search,
        @RequestParam(required = false) Boolean urgentOnly,
        @RequestParam(required = false) String page,
        @RequestParam(required = false) String limit
    ) {
        return ResponseEntity.ok(
            marketplaceCacheFacade.getMarketplaceItems(category, listingType, department, semester, search, urgentOnly, page, limit)
        );
    }

    @GetMapping("/my-items")
    public ResponseEntity<MyItemsResponse> getMyItems(Authentication authentication) {
        return ResponseEntity.ok(itemService.getMyItems(resolveUserId(authentication)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Map<String, Object>> deleteItem(
        @PathVariable Long id,
        Authentication authentication
    ) {
        itemService.deleteItem(id, resolveUserId(authentication));
        marketplaceCacheFacade.evictMarketplaceItems();
        return ResponseEntity.ok(Map.of(
            "success", true,
            "message", "Item deleted successfully."
        ));
    }

    private Long resolveUserId(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new UnauthorizedException("Unauthorized: Please sign in to continue.");
        }
        Object principal = authentication.getPrincipal();
        if (principal instanceof UserPrincipal userPrincipal && userPrincipal.getId() != null) {
            return userPrincipal.getId();
        }
        if (principal instanceof User user && user.getId() != null) {
            return user.getId();
        }
        if (principal instanceof Number num) {
            return num.longValue();
        }
        if (principal instanceof UserDetails userDetails && userDetails.getUsername() != null) {
            return userRepository.findByEmail(userDetails.getUsername().trim().toLowerCase())
                .map(User::getId)
                .orElseThrow(() -> new UnauthorizedException("Authenticated user not found. Please sign in again."));
        }
        if (principal instanceof String text && !text.isBlank() && !"anonymousUser".equals(text)) {
            String trimmed = text.trim();
            if (trimmed.matches("^\\d+$")) {
                return Long.parseLong(trimmed);
            }
            return userRepository.findByEmail(trimmed.toLowerCase())
                .map(User::getId)
                .orElseThrow(() -> new UnauthorizedException("Authenticated user not found. Please sign in again."));
        }
        throw new UnauthorizedException("Unauthorized: Please sign in to continue.");
    }
}
