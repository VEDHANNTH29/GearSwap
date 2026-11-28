package com.gearswap;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.gearswap.model.Item;
import com.gearswap.model.Request;
import com.gearswap.model.User;
import com.gearswap.repository.ItemRepository;
import com.gearswap.repository.RequestRepository;
import com.gearswap.repository.UserRepository;
import com.gearswap.service.GoogleTokenVerifierService;
import com.gearswap.service.OtpEmailService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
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
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;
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

    @MockitoBean
    private OtpEmailService otpEmailService;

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
        assertThat(saved.getOtpCode()).startsWith("$2");
        assertThat(saved.getOtpAttempts()).isEqualTo(0);
        assertThat(passwordEncoder.matches("Password123!", saved.getPassword())).isTrue();

        ArgumentCaptor<String> initialOtpCaptor = ArgumentCaptor.forClass(String.class);
        verify(otpEmailService).sendOtpEmail(eq("aarav@nitk.edu.in"), initialOtpCaptor.capture());
        String firstOtp = initialOtpCaptor.getValue();
        assertThat(firstOtp).matches("^\\d{6}$");
        assertThat(passwordEncoder.matches(firstOtp, saved.getOtpCode())).isTrue();

        // Re-registering with the same unverified email overwrites unverified fields and issues a fresh OTP
        String reregisterJson = objectMapper.writeValueAsString(Map.of(
            "name", "Aarav S.",
            "email", "aarav@nitk.edu.in",
            "password", "Password123!",
            "department", "CSE",
            "whatsappNumber", "+91 98765 43212"
        ));
        mockMvc.perform(
                post("/api/auth/register")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(reregisterJson)
            )
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.requiresOtp").value(true));

        User overwritten = userRepository.findByEmail("aarav@nitk.edu.in").orElseThrow();
        assertThat(overwritten.getName()).isEqualTo("Aarav S.");
        assertThat(overwritten.getDepartment()).isEqualTo("CSE");
        assertThat(overwritten.getWhatsappNumber()).isEqualTo("9876543212");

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

        // 5 invalid OTP guesses lock out and clear the OTP
        for (int attempt = 1; attempt <= 5; attempt++) {
            mockMvc.perform(
                    post("/api/auth/verify-otp")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                            "email", "aarav@nitk.edu.in",
                            "otp", "000000"
                        )))
                )
                .andExpect(status().isBadRequest());
        }

        User lockedUser = userRepository.findByEmail("aarav@nitk.edu.in").orElseThrow();
        assertThat(lockedUser.getOtpCode()).isNull();
        assertThat(lockedUser.getOtpExpiry()).isNull();
        assertThat(lockedUser.getOtpAttempts()).isEqualTo(0);

        // Resend OTP works and updates hashed OTP
        reset(otpEmailService);
        mockMvc.perform(
                post("/api/auth/resend-otp")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(Map.of("email", "aarav@nitk.edu.in")))
            )
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.requiresOtp").value(true));

        ArgumentCaptor<String> resentOtpCaptor = ArgumentCaptor.forClass(String.class);
        verify(otpEmailService).sendOtpEmail(eq("aarav@nitk.edu.in"), resentOtpCaptor.capture());
        String freshOtp = resentOtpCaptor.getValue();
        assertThat(freshOtp).matches("^\\d{6}$");

        MvcResult verifyResult = mockMvc.perform(
                post("/api/auth/verify-otp")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(Map.of(
                        "email", "aarav@nitk.edu.in",
                        "otp", freshOtp
                    )))
            )
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.token").isNotEmpty())
            .andExpect(jsonPath("$.user.email").value("aarav@nitk.edu.in"))
            .andExpect(jsonPath("$.user.isEmailVerified").value(true))
            .andExpect(jsonPath("$.user.isCollegeVerified").value(true))
            .andExpect(jsonPath("$.user.password").doesNotExist())
            .andReturn();

        User verifiedUser = userRepository.findByEmail("aarav@nitk.edu.in").orElseThrow();
        assertThat(verifiedUser.getOtpCode()).isNull();
        assertThat(verifiedUser.getOtpExpiry()).isNull();
        assertThat(verifiedUser.getOtpAttempts()).isEqualTo(0);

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

        // Create an item and a request tied to this user, then permanently delete account
        User googleUser = userRepository.findByEmail("priya.student@gmail.com").orElseThrow();
        User otherUser = userRepository.save(User.builder()
            .name("Other Student")
            .email("other.student@gmail.com")
            .password(passwordEncoder.encode("Password123!"))
            .department("IT")
            .whatsappNumber("9820111224")
            .isEmailVerified(true)
            .authProvider("LOCAL")
            .build());

        Item ownedItem = itemRepository.save(Item.builder()
            .title("Casio Calculator")
            .description("Scientific calculator")
            .category("Calculator")
            .listingType("Borrow")
            .price(0.0)
            .department("CSE")
            .semester(3)
            .owner(googleUser)
            .status("Requested")
            .build());

        requestRepository.save(Request.builder()
            .item(ownedItem)
            .owner(googleUser)
            .requester(otherUser)
            .message("Can I borrow?")
            .status("Pending")
            .build());

        mockMvc.perform(delete("/api/users/me"))
            .andExpect(status().isUnauthorized());

        mockMvc.perform(
                delete("/api/users/me")
                    .header("Authorization", "Bearer " + token)
            )
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.success").value(true));

        assertThat(userRepository.findById(googleUser.getId())).isEmpty();
        assertThat(itemRepository.findByOwnerIdOrderByCreatedAtDesc(googleUser.getId())).isEmpty();
        assertThat(requestRepository.findByOwnerIdOrderByCreatedAtDesc(googleUser.getId())).isEmpty();
        assertThat(userRepository.findById(otherUser.getId())).isPresent();
    }
}
