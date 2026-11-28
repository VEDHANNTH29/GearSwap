package com.gearswap;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.gearswap.model.Item;
import com.gearswap.model.Request;
import com.gearswap.model.User;
import com.gearswap.repository.ItemRepository;
import com.gearswap.repository.RequestRepository;
import com.gearswap.repository.TrustReportRepository;
import com.gearswap.repository.UserRepository;
import com.gearswap.security.JwtUtil;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.LocalDate;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class TrustFeaturesIntegrationTest {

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
    private TrustReportRepository trustReportRepository;

    @Autowired
    private JwtUtil jwtUtil;

    private User owner;
    private User studentA;
    private User studentB;
    private User studentC;
    private String ownerToken;
    private String tokenA;
    private String tokenB;
    private String tokenC;

    @BeforeEach
    void setUp() {
        trustReportRepository.deleteAll();
        requestRepository.deleteAll();
        itemRepository.deleteAll();
        userRepository.deleteAll();

        owner = createVerifiedUser("Owner Priya", "priya.owner@nitk.edu.in", "ECE", "9811111112");
        studentA = createVerifiedUser("Student A", "a.student@gmail.com", "CSE", "9822222223");
        studentB = createVerifiedUser("Student B", "b.student@gmail.com", "IT", "9833333334");
        studentC = createVerifiedUser("Student C", "c.student@gmail.com", "Mech", "9844444445");

        ownerToken = jwtUtil.generateToken(owner.getId());
        tokenA = jwtUtil.generateToken(studentA.getId());
        tokenB = jwtUtil.generateToken(studentB.getId());
        tokenC = jwtUtil.generateToken(studentC.getId());
    }

    private User createVerifiedUser(String name, String email, String dept, String phone) {
        return userRepository.save(User.builder()
            .name(name)
            .email(email)
            .password("encoded-pass")
            .department(dept)
            .whatsappNumber(phone)
            .isEmailVerified(true)
            .authProvider("LOCAL")
            .build());
    }

    @Test
    void examReadyTagFilterAndBackwardCompatibleItemCreation() throws Exception {
        // Urgent item with isUrgent=true
        mockMvc.perform(
                post("/api/items")
                    .header("Authorization", "Bearer " + ownerToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(Map.of(
                        "title", "Casio FX-991EX",
                        "description", "Exam approved calculator",
                        "category", "Calculator",
                        "listingType", "Borrow",
                        "department", "ECE",
                        "semester", "Sem 3",
                        "isUrgent", true
                    )))
            )
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.item.isUrgent").value(true));

        // Regular item without isUrgent field (defaults to false)
        mockMvc.perform(
                post("/api/items")
                    .header("Authorization", "Bearer " + ownerToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(Map.of(
                        "title", "Signals Book",
                        "description", "Standard textbook",
                        "category", "Book",
                        "listingType", "Sell",
                        "price", 300,
                        "department", "ECE",
                        "semester", "Sem 4"
                    )))
            )
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.item.isUrgent").value(false));

        // All items returns 2
        mockMvc.perform(get("/api/items"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.items", hasSize(2)));

        // urgentOnly=true returns only the Exam Ready item
        mockMvc.perform(get("/api/items").param("urgentOnly", "true"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.items", hasSize(1)))
            .andExpect(jsonPath("$.items[0].title").value("Casio FX-991EX"))
            .andExpect(jsonPath("$.items[0].isUrgent").value(true));
    }

    @Test
    void meetupSpotAndTrustReportWorkflowWithThresholdFlagging() throws Exception {
        Item item1 = itemRepository.save(Item.builder()
            .title("Mini Drafter")
            .description("Clean set")
            .category("Other")
            .listingType("Borrow")
            .price(0.0)
            .department("Mech")
            .semester(2)
            .imageUrl("")
            .status("Available")
            .owner(owner)
            .build());

        String futureDate = LocalDate.now().plusDays(4).toString();

        // Create request with custom meetupSpot
        MvcResult reqRes = mockMvc.perform(
                post("/api/requests")
                    .header("Authorization", "Bearer " + tokenA)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(Map.of(
                        "itemId", item1.getId(),
                        "message", "Need tomorrow morning",
                        "meetupSpot", "  Main Library Lobby ",
                        "returnDate", futureDate
                    )))
            )
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.request.meetupSpot").value("Main Library Lobby"))
            .andReturn();

        long reqId = objectMapper.readTree(reqRes.getResponse().getContentAsString())
            .get("request").get("_id").asLong();

        // Cannot report while Pending -> 400
        mockMvc.perform(
                post("/api/reports")
                    .header("Authorization", "Bearer " + tokenA)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(Map.of(
                        "requestId", reqId,
                        "targetUserId", owner.getId(),
                        "reason", "No-show at meetup"
                    )))
            )
            .andExpect(status().isBadRequest());

        // Self-reporting blocked -> 400
        mockMvc.perform(
                post("/api/reports")
                    .header("Authorization", "Bearer " + tokenA)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(Map.of(
                        "requestId", reqId,
                        "targetUserId", studentA.getId(),
                        "reason", "No-show at meetup"
                    )))
            )
            .andExpect(status().isBadRequest());

        // Owner approves and refines meetupSpot -> meetupSpot preserved on incoming & outgoing
        mockMvc.perform(
                patch("/api/requests/" + reqId + "/respond")
                    .header("Authorization", "Bearer " + ownerToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(Map.of(
                        "action", "Approved",
                        "meetupSpot", "IT Block Entrance"
                    )))
            )
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.request.meetupSpot").value("IT Block Entrance"));

        // Student A reports Owner -> 201, reportCount = 1, isFlagged = false
        mockMvc.perform(
                post("/api/reports")
                    .header("Authorization", "Bearer " + tokenA)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(Map.of(
                        "requestId", reqId,
                        "targetUserId", owner.getId(),
                        "reason", "No-show at meetup",
                        "details", "Waited 20 minutes"
                    )))
            )
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.reportCount").value(1))
            .andExpect(jsonPath("$.isFlagged").value(false));

        // Duplicate report on same request -> 409
        mockMvc.perform(
                post("/api/reports")
                    .header("Authorization", "Bearer " + tokenA)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(Map.of(
                        "requestId", reqId,
                        "targetUserId", owner.getId(),
                        "reason", "Invalid WhatsApp number"
                    )))
            )
            .andExpect(status().isConflict());

        // Outgoing request list reflects reportedByMe = true and meetupSpot after reload
        mockMvc.perform(get("/api/requests/outgoing").header("Authorization", "Bearer " + tokenA))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.requests[0].meetupSpot").value("IT Block Entrance"))
            .andExpect(jsonPath("$.requests[0].reportedByMe").value(true));

        // Two more distinct approved requests reported by Student B and Student C flag Owner (reportCount=3, isFlagged=true)
        Request reqB = requestRepository.save(Request.builder()
            .item(item1).requester(studentB).owner(owner).status("Returned").build());
        Request reqC = requestRepository.save(Request.builder()
            .item(item1).requester(studentC).owner(owner).status("Approved").build());

        mockMvc.perform(
                post("/api/reports")
                    .header("Authorization", "Bearer " + tokenB)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(Map.of(
                        "requestId", reqB.getId(),
                        "targetUserId", owner.getId(),
                        "reason", "Invalid WhatsApp number"
                    )))
            )
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.reportCount").value(2))
            .andExpect(jsonPath("$.isFlagged").value(false));

        mockMvc.perform(
                post("/api/reports")
                    .header("Authorization", "Bearer " + tokenC)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(Map.of(
                        "requestId", reqC.getId(),
                        "targetUserId", owner.getId(),
                        "reason", "Item not returned"
                    )))
            )
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.reportCount").value(3))
            .andExpect(jsonPath("$.isFlagged").value(true));

        User updatedOwner = userRepository.findById(owner.getId()).orElseThrow();
        assertThat(updatedOwner.getReportCount()).isEqualTo(3);
        assertThat(updatedOwner.getIsFlagged()).isTrue();
    }
}
