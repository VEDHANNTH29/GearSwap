package com.gearswap;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.gearswap.model.User;
import com.gearswap.repository.ItemRepository;
import com.gearswap.repository.RequestRepository;
import com.gearswap.repository.UserRepository;
import com.gearswap.service.GoogleTokenVerifierService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class AuthControllerIntegrationTest {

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
    private PasswordEncoder passwordEncoder;

    @MockitoBean
    private GoogleTokenVerifierService googleTokenVerifierService;

    @BeforeEach
    void cleanDatabase() {
        requestRepository.deleteAll();
        itemRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    void healthEndpointReturnsOk() throws Exception {
        mockMvc.perform(get("/api/health"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.status").value("ok"));
    }

    @Test
    void whatsappValidationRejectsDummyAndInvalidNumbers() throws Exception {
        String[] invalidNumbers = {"1234567890", "9999999999", "9876543210", "5123456789", "98765"};

        for (String phone : invalidNumbers) {
            mockMvc.perform(
                    post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                            "name", "Test User",
                            "email", "test@gmail.com",
                            "password", "Password123!",
                            "department", "IT",
                            "whatsappNumber", phone
                        )))
                )
                .andExpect(status().isBadRequest());
        }
    }

    @Test
    void otpRegistrationResendVerifyLoginAndLegacyUserFlow() throws Exception {
        String registerJson = objectMapper.writeValueAsString(Map.of(
            "name", "Aarav Sharma",
            "email", "  Aarav@nitk.edu.in ",
            "password", "Password123!",
            "department", "IT",
            "whatsappNumber", "+91 98765 43211"
        ));

        mockMvc.perform(
                post("/api/auth/register")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(registerJson)
            )
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.requiresOtp").value(true))
            .andExpect(jsonPath("$.email").value("aarav@nitk.edu.in"))
            .andExpect(jsonPath("$.token").doesNotExist());

        User saved = userRepository.findByEmail("aarav@nitk.edu.in").orElseThrow();
        assertThat(saved.isEmailVerified()).isFalse();
        assertThat(saved.isCollegeVerified()).isTrue();
        assertThat(saved.getWhatsappNumber()).isEqualTo("9876543211");
        assertThat(saved.getOtpCode()).matches("^\\d{6}$");
        assertThat(passwordEncoder.matches("Password123!", saved.getPassword())).isTrue();

        // Login before verifying OTP returns 403 { requiresOtp: true, email }
        String loginJson = objectMapper.writeValueAsString(Map.of(
            "email", "aarav@nitk.edu.in",
            "password", "Password123!"
        ));
        mockMvc.perform(
                post("/api/auth/login")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(loginJson)
            )
            .andExpect(status().isForbidden())
            .andExpect(jsonPath("$.requiresOtp").value(true))
            .andExpect(jsonPath("$.email").value("aarav@nitk.edu.in"));

        // Invalid OTP rejected
        mockMvc.perform(
                post("/api/auth/verify-otp")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(Map.of(
                        "email", "aarav@nitk.edu.in",
                        "otp", "000000"
                    )))
            )
            .andExpect(status().isBadRequest());

        // Resend OTP works and updates OTP
        mockMvc.perform(
                post("/api/auth/resend-otp")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(Map.of("email", "aarav@nitk.edu.in")))
            )
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.requiresOtp").value(true));

        User refreshed = userRepository.findByEmail("aarav@nitk.edu.in").orElseThrow();
        MvcResult verifyResult = mockMvc.perform(
                post("/api/auth/verify-otp")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(Map.of(
                        "email", "aarav@nitk.edu.in",
                        "otp", refreshed.getOtpCode()
                    )))
            )
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.token").isNotEmpty())
            .andExpect(jsonPath("$.user.email").value("aarav@nitk.edu.in"))
            .andExpect(jsonPath("$.user.isEmailVerified").value(true))
            .andExpect(jsonPath("$.user.isCollegeVerified").value(true))
            .andExpect(jsonPath("$.user.password").doesNotExist())
            .andReturn();

        String token = objectMapper.readTree(verifyResult.getResponse().getContentAsString()).get("token").asText();

        // Duplicate email returns 409
        mockMvc.perform(
                post("/api/auth/register")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(registerJson)
            )
            .andExpect(status().isConflict());

        // Verified user login returns 200 and JWT
        mockMvc.perform(
                post("/api/auth/login")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(loginJson)
            )
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.token").isNotEmpty())
            .andExpect(jsonPath("$.user.isCollegeVerified").value(true));

        // Protected /api/auth/me without token returns 401
        mockMvc.perform(get("/api/auth/me"))
            .andExpect(status().isUnauthorized());

        // Protected /api/auth/me with valid token returns 200
        mockMvc.perform(
                get("/api/auth/me")
                    .header("Authorization", "Bearer " + token)
            )
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.user.email").value("aarav@nitk.edu.in"))
            .andExpect(jsonPath("$.user.isCollegeVerified").value(true));

        // Legacy migrated user (isEmailVerified=false, otpCode=null, otpExpiry=null) is not locked out
        userRepository.save(User.builder()
            .name("Legacy Student")
            .email("legacy@gmail.com")
            .password(passwordEncoder.encode("Password123!"))
            .department("CSE")
            .whatsappNumber("9876512345")
            .isEmailVerified(false)
            .isCollegeVerified(false)
            .otpCode(null)
            .otpExpiry(null)
            .authProvider("LOCAL")
            .build());

        mockMvc.perform(
                post("/api/auth/login")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(Map.of(
                        "email", "legacy@gmail.com",
                        "password", "Password123!"
                    )))
            )
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.token").isNotEmpty())
            .andExpect(jsonPath("$.user.isCollegeVerified").value(false));
    }

    @Test
    void googleSignInAndCompleteProfileFlow() throws Exception {
        when(googleTokenVerifierService.verify("valid-google-token"))
            .thenReturn(new GoogleTokenVerifierService.GoogleProfile("priya.student@gmail.com", "Priya Nair"));

        MvcResult googleRes = mockMvc.perform(
                post("/api/auth/google")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(Map.of("credential", "valid-google-token")))
            )
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.token").isNotEmpty())
            .andExpect(jsonPath("$.profileComplete").value(false))
            .andExpect(jsonPath("$.user.authProvider").value("GOOGLE"))
            .andExpect(jsonPath("$.user.isEmailVerified").value(true))
            .andExpect(jsonPath("$.user.isCollegeVerified").value(false))
            .andReturn();

        JsonNode googleNode = objectMapper.readTree(googleRes.getResponse().getContentAsString());
        String token = googleNode.get("token").asText();

        // Incomplete Google profile cannot post an item yet
        mockMvc.perform(
                post("/api/items")
                    .header("Authorization", "Bearer " + token)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(Map.of(
                        "title", "Lab Coat",
                        "description", "Clean white coat",
                        "category", "Lab Gear",
                        "listingType", "Borrow",
                        "department", "CSE",
                        "semester", "Sem 3"
                    )))
            )
            .andExpect(status().isBadRequest());

        // Complete profile rejects invalid dummy number
        mockMvc.perform(
                patch("/api/auth/complete-profile")
                    .header("Authorization", "Bearer " + token)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(Map.of(
                        "department", "CSE",
                        "whatsappNumber", "9999999999"
                    )))
            )
            .andExpect(status().isBadRequest());

        // Complete profile succeeds with valid Indian WhatsApp number
        mockMvc.perform(
                patch("/api/auth/complete-profile")
                    .header("Authorization", "Bearer " + token)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(Map.of(
                        "department", "CSE",
                        "whatsappNumber", "+91 98201 11223"
                    )))
            )
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.profileComplete").value(true))
            .andExpect(jsonPath("$.user.department").value("CSE"))
            .andExpect(jsonPath("$.user.whatsappNumber").value("9820111223"))
            .andExpect(jsonPath("$.user.profileComplete").value(true));
    }
}
