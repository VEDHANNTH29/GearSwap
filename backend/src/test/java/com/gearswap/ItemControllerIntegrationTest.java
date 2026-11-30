package com.gearswap;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.gearswap.model.Item;
import com.gearswap.model.User;
import com.gearswap.repository.ItemRepository;
import com.gearswap.repository.RequestRepository;
import com.gearswap.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.Map;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class ItemControllerIntegrationTest {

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

    private String ownerToken;
    private String otherToken;
    private User ownerUser;

    @BeforeEach
    void setUp() throws Exception {
        requestRepository.deleteAll();
        itemRepository.deleteAll();
        userRepository.deleteAll();

        ownerToken = registerAndGetToken("Owner One", "owner1@campus.edu", "ECE", "919111111111");
        otherToken = registerAndGetToken("Student Two", "student2@campus.edu", "CSE", "919222222222");
        ownerUser = userRepository.findByEmail("owner1@campus.edu").orElseThrow();
    }

    private String registerAndGetToken(String name, String email, String dept, String phone) throws Exception {
        mockMvc.perform(
                post("/api/auth/register")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(Map.of(
                        "name", name,
                        "email", email,
                        "password", "Password123!",
                        "department", dept,
                        "whatsappNumber", phone
                    )))
            )
            .andExpect(status().isCreated());

        User saved = userRepository.findByEmail(email.trim().toLowerCase()).orElseThrow();
        saved.setOtpCode(passwordEncoder.encode("123456"));
        userRepository.save(saved);
        MvcResult verifyRes = mockMvc.perform(
                post("/api/auth/verify-otp")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(Map.of(
                        "email", saved.getEmail(),
                        "otp", "123456"
                    )))
            )
            .andExpect(status().isOk())
            .andReturn();

        return objectMapper.readTree(verifyRes.getResponse().getContentAsString()).get("token").asText();
    }

    @Test
    void createFilterSearchMyItemsAndDeleteAuthorization() throws Exception {
        // Borrow item forces price = 0 and preserves Cloudinary imageUrl
        MvcResult borrowRes = mockMvc.perform(
                post("/api/items")
                    .header("Authorization", "Bearer " + ownerToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(Map.of(
                        "title", "Casio FX-991EX Calculator",
                        "description", "Scientific calculator in great shape",
                        "category", "Calculator",
                        "listingType", "Borrow",
                        "price", 500,
                        "department", "ECE",
                        "semester", "Sem 3",
                        "imageUrl", "https://res.cloudinary.com/demo/image/upload/sample.png"
                    )))
            )
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.success").value(true))
            .andExpect(jsonPath("$.item.price").value(0.0))
            .andExpect(jsonPath("$.item.status").value("Available"))
            .andExpect(jsonPath("$.item.semester").value("Sem 3"))
            .andExpect(jsonPath("$.item._id").isNumber())
            .andExpect(jsonPath("$.item.ownerId._id").value(ownerUser.getId()))
            .andExpect(jsonPath("$.item.ownerId.whatsappNumber").doesNotExist())
            .andReturn();

        long borrowId = objectMapper.readTree(borrowRes.getResponse().getContentAsString())
            .get("item").get("_id").asLong();

        // Create Sell item
        mockMvc.perform(
                post("/api/items")
                    .header("Authorization", "Bearer " + ownerToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(Map.of(
                        "title", "Algorithms Textbook",
                        "description", "CLRS 3rd Edition",
                        "category", "Book",
                        "listingType", "Sell",
                        "price", 350,
                        "department", "CSE",
                        "semester", "Sem 4"
                    )))
            )
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.item.price").value(350.0));

        // Seed a Handed Over item directly to verify public feed excludes non-available items
        Item handedOverItem = itemRepository.save(Item.builder()
            .title("Hidden Lab Coat")
            .description("Already handed over")
            .category("Lab Gear")
            .listingType("Borrow")
            .price(0.0)
            .department("ECE")
            .semester(2)
            .imageUrl("")
            .status("Handed Over")
            .owner(ownerUser)
            .build());

        // Public marketplace shows only 2 Available items and hides whatsappNumber
        mockMvc.perform(get("/api/items"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.items", hasSize(2)))
            .andExpect(jsonPath("$.items[0].ownerId.whatsappNumber").doesNotExist())
            .andExpect(jsonPath("$.pagination.totalItems").value(2));

        // Filters + search work
        mockMvc.perform(get("/api/items")
                .param("category", "Calculator")
                .param("department", "ECE")
                .param("listingType", "Borrow")
                .param("search", "casio"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.items", hasSize(1)))
            .andExpect(jsonPath("$.items[0]._id").value(borrowId));

        // My Listings includes ALL statuses (Available + Handed Over = 3)
        mockMvc.perform(get("/api/items/my-items")
                .header("Authorization", "Bearer " + ownerToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.items", hasSize(3)));

        // Non-owner cannot delete -> 403
        mockMvc.perform(delete("/api/items/" + borrowId)
                .header("Authorization", "Bearer " + otherToken))
            .andExpect(status().isForbidden());

        // Owner can delete -> 200
        mockMvc.perform(delete("/api/items/" + borrowId)
                .header("Authorization", "Bearer " + ownerToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.success").value(true));

        // Clean check
        JsonNode afterDel = objectMapper.readTree(
            mockMvc.perform(get("/api/items")).andReturn().getResponse().getContentAsString()
        );
        assert afterDel.get("items").size() == 1;
        assert handedOverItem.getId() != null;
    }

    @Test
    void createItemAcceptsLabelVariantsLongImageUrlAndRejectsUnauthenticated() throws Exception {
        String longImageUrl = "https://res.cloudinary.com/demo/image/upload/v1234567890/" + "a".repeat(520) + ".jpg";

        mockMvc.perform(
                post("/api/items")
                    .header("Authorization", "Bearer " + ownerToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(Map.of(
                        "title", "Casio calculator",
                        "description", "in good condition",
                        "category", "Calculators",
                        "department", "Information Technology",
                        "semester", "Semester 5",
                        "listingType", "Borrow",
                        "price", 0,
                        "imageUrl", longImageUrl
                    )))
            )
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.success").value(true))
            .andExpect(jsonPath("$.item.title").value("Casio calculator"))
            .andExpect(jsonPath("$.item.category").value("Calculator"))
            .andExpect(jsonPath("$.item.department").value("IT"))
            .andExpect(jsonPath("$.item.semester").value("Sem 5"))
            .andExpect(jsonPath("$.item.imageUrl").value(longImageUrl));

        // Unauthenticated POST returns 401 cleanly
        mockMvc.perform(
                post("/api/items")
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(Map.of(
                        "title", "Casio calculator",
                        "description", "in good condition",
                        "category", "Calculators",
                        "department", "Information Technology",
                        "semester", "Semester 5",
                        "listingType", "Borrow",
                        "price", 0
                    )))
            )
            .andExpect(status().isUnauthorized());
    }
}
