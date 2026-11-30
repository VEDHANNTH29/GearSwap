package com.gearswap;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.gearswap.dto.request.CreateExchangeRequest;
import com.gearswap.exception.ConflictException;
import com.gearswap.model.Item;
import com.gearswap.model.User;
import com.gearswap.repository.ItemRepository;
import com.gearswap.repository.RequestRepository;
import com.gearswap.repository.UserRepository;
import com.gearswap.service.RequestService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.LocalDate;
import java.util.Map;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class RequestWorkflowIntegrationTest {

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
    private RequestService requestService;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private String ownerToken;
    private String reqAToken;
    private String reqBToken;
    private User owner;
    private User studentA;
    private User studentB;

    @BeforeEach
    void setUp() throws Exception {
        requestRepository.deleteAll();
        itemRepository.deleteAll();
        userRepository.deleteAll();

        ownerToken = register("Owner Rohan", "owner.r@campus.edu", "ECE", "919777000111");
        reqAToken = register("Requester Meera", "meera.a@campus.edu", "IT", "919888000222");
        reqBToken = register("Requester Vikram", "vikram.b@campus.edu", "CSE", "919999000333");

        owner = userRepository.findByEmail("owner.r@campus.edu").orElseThrow();
        studentA = userRepository.findByEmail("meera.a@campus.edu").orElseThrow();
        studentB = userRepository.findByEmail("vikram.b@campus.edu").orElseThrow();
    }

    private String register(String name, String email, String dept, String phone) throws Exception {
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

    private Item createListing(String title, String listingType, double price) {
        return itemRepository.save(Item.builder()
            .title(title)
            .description("Test item description")
            .category("Lab Gear")
            .listingType(listingType)
            .price(price)
            .department("ECE")
            .semester(4)
            .imageUrl("")
            .status("Available")
            .owner(owner)
            .build());
    }

    @Test
    void fullWorkflowPrivacyApprovalRejectionAndReturn() throws Exception {
        Item rentItem = createListing("Oscilloscope Probe", "Rent", 100.0);
        Item borrowItem = createListing("Mini Drafter", "Borrow", 0.0);
        Item sellItem = createListing("Physics Book", "Sell", 250.0);

        String futureDate = LocalDate.now().plusDays(4).toString();
        String pastDate = LocalDate.now().minusDays(1).toString();

        // Self-request rejected -> 400
        mockMvc.perform(
                post("/api/requests")
                    .header("Authorization", "Bearer " + ownerToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(Map.of(
                        "itemId", rentItem.getId(),
                        "returnDate", futureDate
                    )))
            )
            .andExpect(status().isBadRequest())
            .andExpect(jsonPath("$.message").value("You cannot request your own item"));

        // Past returnDate rejected -> 400
        mockMvc.perform(
                post("/api/requests")
                    .header("Authorization", "Bearer " + reqAToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(Map.of(
                        "itemId", rentItem.getId(),
                        "returnDate", pastDate
                    )))
            )
            .andExpect(status().isBadRequest());

        // Valid Rent request -> 201, item becomes Requested & disappears from public feed
        MvcResult rentReqRes = mockMvc.perform(
                post("/api/requests")
                    .header("Authorization", "Bearer " + reqAToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(Map.of(
                        "itemId", rentItem.getId(),
                        "returnDate", futureDate,
                        "message", "Need for lab"
                    )))
            )
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.request.status").value("Pending"))
            .andExpect(jsonPath("$.request.ownerId.whatsappNumber").doesNotExist())
            .andReturn();

        long rentReqId = objectMapper.readTree(rentReqRes.getResponse().getContentAsString())
            .get("request").get("_id").asLong();

        assertThat(itemRepository.findById(rentItem.getId()).orElseThrow().getStatus()).isEqualTo("Requested");

        // Duplicate pending request -> 409
        mockMvc.perform(
                post("/api/requests")
                    .header("Authorization", "Bearer " + reqAToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(Map.of(
                        "itemId", rentItem.getId(),
                        "returnDate", futureDate
                    )))
            )
            .andExpect(status().isConflict());

        // Unavailable item request by another student -> 409
        mockMvc.perform(
                post("/api/requests")
                    .header("Authorization", "Bearer " + reqBToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(Map.of(
                        "itemId", rentItem.getId(),
                        "returnDate", futureDate
                    )))
            )
            .andExpect(status().isConflict());

        // WhatsApp hidden while Pending on both incoming & outgoing
        mockMvc.perform(get("/api/requests/incoming").header("Authorization", "Bearer " + ownerToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.requests[0].requesterId.whatsappNumber").doesNotExist());

        mockMvc.perform(get("/api/requests/outgoing").header("Authorization", "Bearer " + reqAToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.requests[0].ownerId.whatsappNumber").doesNotExist());

        // Non-owner cannot approve -> 403
        mockMvc.perform(
                patch("/api/requests/" + rentReqId + "/respond")
                    .header("Authorization", "Bearer " + reqAToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(Map.of("action", "Approved")))
            )
            .andExpect(status().isForbidden());

        // Owner approves -> Approved + Handed Over + WhatsApp unlocked
        mockMvc.perform(
                patch("/api/requests/" + rentReqId + "/respond")
                    .header("Authorization", "Bearer " + ownerToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(Map.of("action", "Approved")))
            )
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.request.status").value("Approved"))
            .andExpect(jsonPath("$.request.requesterId.whatsappNumber").value("9888000222"));

        assertThat(itemRepository.findById(rentItem.getId()).orElseThrow().getStatus()).isEqualTo("Handed Over");

        mockMvc.perform(get("/api/requests/outgoing").header("Authorization", "Bearer " + reqAToken))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.requests[0].ownerId.whatsappNumber").value("9777000111"));

        // Owner confirms return -> Returned + Available + WhatsApp hidden again
        mockMvc.perform(
                patch("/api/requests/" + rentReqId + "/return")
                    .header("Authorization", "Bearer " + ownerToken)
            )
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.request.status").value("Returned"))
            .andExpect(jsonPath("$.request.requesterId.whatsappNumber").doesNotExist());

        assertThat(itemRepository.findById(rentItem.getId()).orElseThrow().getStatus()).isEqualTo("Available");

        // Rejection flow on Borrow item restores Available to marketplace
        MvcResult borrowReqRes = mockMvc.perform(
                post("/api/requests")
                    .header("Authorization", "Bearer " + reqAToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(Map.of(
                        "itemId", borrowItem.getId(),
                        "returnDate", futureDate
                    )))
            )
            .andExpect(status().isCreated())
            .andReturn();
        long borrowReqId = objectMapper.readTree(borrowReqRes.getResponse().getContentAsString())
            .get("request").get("_id").asLong();

        mockMvc.perform(
                patch("/api/requests/" + borrowReqId + "/respond")
                    .header("Authorization", "Bearer " + ownerToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(Map.of("action", "Rejected")))
            )
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.request.status").value("Rejected"));

        assertThat(itemRepository.findById(borrowItem.getId()).orElseThrow().getStatus()).isEqualTo("Available");

        // Sell item request works without returnDate, and return endpoint rejects Sell -> 400
        MvcResult sellReqRes = mockMvc.perform(
                post("/api/requests")
                    .header("Authorization", "Bearer " + reqBToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(Map.of("itemId", sellItem.getId())))
            )
            .andExpect(status().isCreated())
            .andReturn();
        long sellReqId = objectMapper.readTree(sellReqRes.getResponse().getContentAsString())
            .get("request").get("_id").asLong();

        mockMvc.perform(
                patch("/api/requests/" + sellReqId + "/respond")
                    .header("Authorization", "Bearer " + ownerToken)
                    .contentType(MediaType.APPLICATION_JSON)
                    .content(objectMapper.writeValueAsString(Map.of("action", "Approved")))
            )
            .andExpect(status().isOk());

        mockMvc.perform(
                patch("/api/requests/" + sellReqId + "/return")
                    .header("Authorization", "Bearer " + ownerToken)
            )
            .andExpect(status().isBadRequest());

        // Marketplace shows rentItem (Returned) + borrowItem (Rejected) = 2 Available items
        mockMvc.perform(get("/api/items"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.items", hasSize(2)));
    }

    @Test
    void concurrentRequestsAllowExactlyOneReservation() throws Exception {
        Item raceItem = createListing("Concurrent Meter", "Borrow", 0.0);
        String futureDate = LocalDate.now().plusDays(2).toString();

        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);
        AtomicInteger successes = new AtomicInteger(0);
        AtomicInteger conflicts = new AtomicInteger(0);

        Callable<Void> taskA = () -> {
            CreateExchangeRequest dto = new CreateExchangeRequest();
            dto.setItemId(raceItem.getId());
            dto.setReturnDate(futureDate);
            dto.setMessage("Student A concurrent");
            ready.countDown();
            start.await();
            try {
                requestService.createRequest(dto, studentA.getId());
                successes.incrementAndGet();
            } catch (ConflictException ex) {
                conflicts.incrementAndGet();
            }
            return null;
        };

        Callable<Void> taskB = () -> {
            CreateExchangeRequest dto = new CreateExchangeRequest();
            dto.setItemId(raceItem.getId());
            dto.setReturnDate(futureDate);
            dto.setMessage("Student B concurrent");
            ready.countDown();
            start.await();
            try {
                requestService.createRequest(dto, studentB.getId());
                successes.incrementAndGet();
            } catch (ConflictException ex) {
                conflicts.incrementAndGet();
            }
            return null;
        };

        Future<Void> fA = pool.submit(taskA);
        Future<Void> fB = pool.submit(taskB);
        ready.await(5, TimeUnit.SECONDS);
        start.countDown();
        fA.get(10, TimeUnit.SECONDS);
        fB.get(10, TimeUnit.SECONDS);
        pool.shutdown();

        assertThat(successes.get()).isEqualTo(1);
        assertThat(conflicts.get()).isEqualTo(1);
        assertThat(requestRepository.count()).isEqualTo(1);
        assertThat(itemRepository.findById(raceItem.getId()).orElseThrow().getStatus()).isEqualTo("Requested");
    }
}
