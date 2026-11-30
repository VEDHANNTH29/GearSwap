package com.gearswap;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.gearswap.exception.GlobalExceptionHandler;
import com.gearswap.model.User;
import com.gearswap.repository.ItemRepository;
import com.gearswap.repository.RequestRepository;
import com.gearswap.repository.UserRepository;
import com.gearswap.security.JwtUtil;
import com.gearswap.security.RateLimitFilter;
import com.gearswap.service.ItemService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource(properties = {
    "app.cache.enabled=true",
    "app.rate-limit.enabled=true",
    "app.rate-limit.auth-per-minute=3",
    "app.rate-limit.api-per-minute=20"
})
class HardeningAndCacheIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private ItemRepository itemRepository;

    @Autowired
    private RequestRepository requestRepository;

    @Autowired
    private JwtUtil jwtUtil;

    @Autowired
    private RateLimitFilter rateLimitFilter;

    @MockitoSpyBean
    private ItemService itemService;

    private String ownerToken;

    @BeforeEach
    void setUp() {
        rateLimitFilter.resetCounters();
        requestRepository.deleteAll();
        itemRepository.deleteAll();
        userRepository.deleteAll();

        User owner = userRepository.save(User.builder()
            .name("Cache Tester")
            .email("cache.tester@campus.edu")
            .password("encoded-pass")
            .department("CSE")
            .whatsappNumber("9811111119")
            .isEmailVerified(true)
            .authProvider("LOCAL")
            .build());

        ownerToken = jwtUtil.generateToken(owner.getId());
    }

    @Test
    void marketplaceCacheServesRepeatReadsAndEvictsOnCreateAndDelete() throws Exception {
        mockMvc.perform(get("/api/items"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.items").isEmpty());

        // Second identical read should hit Caffeine cache instead of ItemService
        mockMvc.perform(get("/api/items"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.items").isEmpty());

        verify(itemService, times(1))
            .getMarketplaceItems(any(), any(), any(), any(), any(), any(), any(), any());

        // Creating an item evicts the marketplace cache
        MvcResult created = mockMvc.perform(
                post("/api/items")
                    .header("Authorization", "Bearer " + ownerToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(Map.of(
                        "title", "Cached Drafter",
                        "description", "Precision mini drafter",
                        "category", "Lab Gear",
                        "listingType", "Borrow",
                        "price", 0,
                        "department", "Mech",
                        "semester", "Sem 2"
                    )))
            )
            .andExpect(status().isCreated())
            .andReturn();

        long itemId = objectMapper.readTree(created.getResponse().getContentAsString())
            .get("item").get("_id").asLong();

        mockMvc.perform(get("/api/items"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.items[0].title").value("Cached Drafter"));

        verify(itemService, times(2))
            .getMarketplaceItems(any(), any(), any(), any(), any(), any(), any(), any());

        // Deleting an item also evicts cache cleanly
        mockMvc.perform(delete("/api/items/" + itemId)
                .header("Authorization", "Bearer " + ownerToken))
            .andExpect(status().isOk());

        mockMvc.perform(get("/api/items"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.items").isEmpty());
    }

    @Test
    void rateLimitBlocksExcessiveAuthAttemptsWith429() throws Exception {
        String payload = objectMapper.writeValueAsString(Map.of(
            "email", "nobody@campus.edu",
            "password", "wrongpass"
        ));

        for (int i = 0; i < 3; i++) {
            mockMvc.perform(post("/api/auth/login")
                    .header("X-Forwarded-For", "203.0.113.55")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(payload))
                .andExpect(status().isUnauthorized());
        }

        mockMvc.perform(post("/api/auth/login")
                .header("X-Forwarded-For", "203.0.113.55")
                .contentType(MediaType.APPLICATION_JSON)
                .content(payload))
            .andExpect(status().isTooManyRequests())
            .andExpect(header().exists("Retry-After"))
            .andExpect(jsonPath("$.success").value(false));
    }

    @Test
    void actuatorHealthIsPublicAndMetricsRequireAuth() throws Exception {
        mockMvc.perform(get("/actuator/health"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("UP"));

        mockMvc.perform(get("/actuator/metrics"))
            .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/actuator/metrics")
                .header("Authorization", "Bearer " + ownerToken))
            .andExpect(status().isOk());
    }

    @Test
    void genericErrorHandlerMasksInternalExceptionDetails() {
        GlobalExceptionHandler handler = new GlobalExceptionHandler();
        ResponseEntity<Map<String, Object>> response = handler.handleGeneric(
            new RuntimeException("Internal SQL host secret-db.internal:3306 unreachable")
        );

        assertThat(response.getStatusCode().value()).isEqualTo(500);
        assertThat(response.getBody()).containsEntry("success", false);
        assertThat(String.valueOf(response.getBody().get("message")))
            .doesNotContain("secret-db.internal")
            .contains("unexpected server error");
    }
}
