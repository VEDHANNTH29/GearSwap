package com.gearswap.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

/**
 * Per-IP fixed-window rate limiter protecting auth endpoints from brute force
 * and API endpoints from request floods.
 */
@Component
public class RateLimitFilter extends OncePerRequestFilter {

    private static final long WINDOW_MILLIS = 60_000L;
    private static final Set<String> AUTH_LIMITED_PATHS = Set.of(
        "/api/auth/login",
        "/api/auth/register",
        "/api/auth/verify-otp",
        "/api/auth/resend-otp",
        "/api/auth/google"
    );

    private final ObjectMapper objectMapper;
    private final boolean enabled;
    private final int authRequestsPerMinute;
    private final int apiRequestsPerMinute;

    private final Cache<String, WindowCounter> counters = Caffeine.newBuilder()
        .maximumSize(10_000)
        .expireAfterAccess(2, TimeUnit.MINUTES)
        .build();

    public RateLimitFilter(
        ObjectMapper objectMapper,
        @Value("${app.rate-limit.enabled:true}") boolean enabled,
        @Value("${app.rate-limit.auth-per-minute:20}") int authRequestsPerMinute,
        @Value("${app.rate-limit.api-per-minute:120}") int apiRequestsPerMinute
    ) {
        this.objectMapper = objectMapper;
        this.enabled = enabled;
        this.authRequestsPerMinute = Math.max(1, authRequestsPerMinute);
        this.apiRequestsPerMinute = Math.max(1, apiRequestsPerMinute);
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        if (!enabled) {
            return true;
        }
        if (HttpMethod.OPTIONS.matches(request.getMethod())) {
            return true;
        }
        String path = request.getRequestURI();
        if (path == null || !path.startsWith("/api/")) {
            return true;
        }
        return "/api/health".equals(path);
    }

    @Override
    protected void doFilterInternal(
        HttpServletRequest request,
        HttpServletResponse response,
        FilterChain filterChain
    ) throws ServletException, IOException {
        String path = request.getRequestURI();
        boolean isStrictAuth = AUTH_LIMITED_PATHS.contains(path);
        int limit = isStrictAuth ? authRequestsPerMinute : apiRequestsPerMinute;
        String bucketScope = isStrictAuth ? "auth" : "api";
        String key = bucketScope + ":" + extractClientIp(request);

        long now = System.currentTimeMillis();
        WindowCounter counter = counters.get(key, ignored -> new WindowCounter(now));
        int currentCount = counter.incrementAndGet(now);

        if (currentCount > limit) {
            response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
            response.setHeader("Retry-After", "60");
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            objectMapper.writeValue(
                response.getWriter(),
                Map.of(
                    "success", false,
                    "message", "Too many requests. Please slow down and try again shortly."
                )
            );
            return;
        }

        filterChain.doFilter(request, response);
    }

    public void resetCounters() {
        counters.invalidateAll();
    }

    private String extractClientIp(HttpServletRequest request) {
        String forwardedFor = request.getHeader("X-Forwarded-For");
        if (forwardedFor != null && !forwardedFor.isBlank()) {
            int commaIdx = forwardedFor.indexOf(',');
            return (commaIdx > 0 ? forwardedFor.substring(0, commaIdx) : forwardedFor).trim();
        }
        String remoteAddr = request.getRemoteAddr();
        return remoteAddr != null && !remoteAddr.isBlank() ? remoteAddr : "unknown";
    }

    private static final class WindowCounter {
        private volatile long windowStartMs;
        private final AtomicInteger count = new AtomicInteger(0);

        private WindowCounter(long windowStartMs) {
            this.windowStartMs = windowStartMs;
        }

        private synchronized int incrementAndGet(long nowMs) {
            if (nowMs - windowStartMs >= WINDOW_MILLIS) {
                windowStartMs = nowMs;
                count.set(0);
            }
            return count.incrementAndGet();
        }
    }
}
