package com.campusswap;

import com.campusswap.entity.Listing;
import com.campusswap.repository.ListingRepository;
import com.campusswap.service.CleanupScheduler;
import com.campusswap.service.OtpService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import tools.jackson.databind.ObjectMapper;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("h2")
class CampusSwapApiApplicationTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private ListingRepository listingRepository;

    @Autowired
    private CleanupScheduler cleanupScheduler;

    @Autowired
    private OtpService otpService;

    @Test
    void smartSynonymSearchFindsCalculatorForCalci() throws Exception {
        mockMvc.perform(get("/api/listings").param("q", "calci"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].title").value("Casio fx-991EX Scientific Calculator"));
    }

    @Test
    void fullRegistrationAndPasswordLoginWorkAndProtectAdmin() throws Exception {
        // Reject non-college email
        mockMvc.perform(post("/api/auth/send-otp")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"stranger@gmail.com\"}"))
                .andExpect(status().isBadRequest());

        String email = "ankush@oist.ac.in";
        String otp = otpService.generateAndSendOtp(email);

        // Register student with college email + password + OTP
        mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Ankush Dhakad\",\"email\":\"" + email + "\",\"password\":\"Secret@123\",\"department\":\"CSE\",\"gradYear\":2027,\"otp\":\"" + otp + "\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.user.role").value("STUDENT"));

        // Sign in with email + password
        MvcResult loginRes = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"Secret@123\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andReturn();

        String studentToken = objectMapper.readTree(loginRes.getResponse().getContentAsString())
                .get("token").asString();

        // Student cannot access admin routes
        mockMvc.perform(get("/api/admin/pending-users")
                        .header("Authorization", "Bearer " + studentToken))
                .andExpect(status().isForbidden());
    }

    @Test
    void schedulerReleasesReservationsOlderThan48Hours() {
        Listing l = listingRepository.findAll().stream()
                .filter(item -> item.getStatus() == Listing.Status.RESERVED)
                .findFirst()
                .orElseThrow();

        l.setReservedAt(Instant.now().minus(49, ChronoUnit.HOURS));
        listingRepository.save(l);

        int released = cleanupScheduler.releaseExpiredReservations();
        assertThat(released).isGreaterThanOrEqualTo(1);

        Listing updated = listingRepository.findById(l.getId()).orElseThrow();
        assertThat(updated.getStatus()).isEqualTo(Listing.Status.AVAILABLE);
        assertThat(updated.getReservedAt()).isNull();
    }
}
