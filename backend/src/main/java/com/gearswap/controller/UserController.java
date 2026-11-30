package com.gearswap.controller;

import com.gearswap.cache.MarketplaceCacheFacade;
import com.gearswap.exception.UnauthorizedException;
import com.gearswap.model.User;
import com.gearswap.repository.UserRepository;
import com.gearswap.security.UserPrincipal;
import com.gearswap.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;
    private final UserRepository userRepository;
    private final MarketplaceCacheFacade marketplaceCacheFacade;

    @DeleteMapping("/me")
    public ResponseEntity<Map<String, Object>> deleteCurrentUser(Authentication authentication) {
        Long userId = resolveUserId(authentication);
        userService.deleteCurrentUser(userId);
        marketplaceCacheFacade.evictMarketplaceItems();
        marketplaceCacheFacade.evictUserPrincipals();
        return ResponseEntity.ok(Map.of(
            "success", true,
            "message", "Your account and all associated listings and requests have been permanently deleted."
        ));
    }

    private Long resolveUserId(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated() || authentication.getPrincipal() == null) {
            throw new UnauthorizedException("Unauthorized: Please sign in first.");
        }

        Object principal = authentication.getPrincipal();
        if (principal instanceof UserPrincipal userPrincipal && userPrincipal.getId() != null) {
            return userPrincipal.getId();
        }
        if (principal instanceof User user && user.getId() != null) {
            return user.getId();
        }
        if (principal instanceof Number numericId) {
            return numericId.longValue();
        }

        String identifier = principal instanceof UserDetails details
            ? details.getUsername()
            : authentication.getName();

        if (identifier == null || identifier.isBlank() || "anonymousUser".equals(identifier)) {
            throw new UnauthorizedException("Unauthorized: Authentication token missing or invalid.");
        }

        String trimmed = identifier.trim();
        try {
            return Long.parseLong(trimmed);
        } catch (NumberFormatException ignored) {
            return userRepository.findByEmail(trimmed.toLowerCase())
                .map(User::getId)
                .orElseThrow(() -> new UnauthorizedException("Unauthorized: User account not found."));
        }
    }
}
