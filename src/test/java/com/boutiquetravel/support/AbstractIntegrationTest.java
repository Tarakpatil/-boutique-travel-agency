package com.boutiquetravel.support;

import com.boutiquetravel.user.AppUser;
import com.boutiquetravel.user.AppUserRepository;
import com.boutiquetravel.user.Role;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.LocalDate;
import java.time.ZoneId;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Import(FlywayTestConfig.class)
public abstract class AbstractIntegrationTest {

    protected static final String PASSWORD = "Str0ng!Passw0rd";
    protected static final ZoneId INDIA = ZoneId.of("Asia/Kolkata");

    @Autowired
    protected MockMvc mockMvc;

    @Autowired
    protected ObjectMapper json;

    @Autowired
    protected AppUserRepository users;

    @Autowired
    protected PasswordEncoder passwordEncoder;

    protected String adminToken;

    @BeforeEach
    void createAdminSession() throws Exception {
        String email = uniqueEmail("admin");
        users.save(new AppUser(email, passwordEncoder.encode(PASSWORD), Role.ADMIN));
        adminToken = login(email);
    }

    protected String login(String email) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("email", email, "password", PASSWORD))))
                .andExpect(status().isOk())
                .andReturn();
        return tokenOf(result);
    }

    protected String registerCustomer(String stateCode) throws Exception {
        return registerCustomer(uniqueEmail("buyer"), stateCode);
    }

    protected String registerCustomer(String email, String stateCode) throws Exception {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("email", email);
        body.put("password", PASSWORD);
        body.put("fullName", "Test Customer");
        body.put("phone", "+91 90000 00000");
        body.put("gstin", "");
        body.put("addressLine1", "12 Test Lane");
        body.put("addressLine2", "Near the lake");
        body.put("city", "Testville");
        body.put("stateCode", stateCode);
        body.put("postalCode", "682001");

        MvcResult result = mockMvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(body)))
                .andExpect(status().isCreated())
                .andReturn();
        return tokenOf(result);
    }

    /**
     * Creates a tour, adds one departure and publishes the tour.
     * Returns the departure id.
     */
    protected long createPublishedDeparture(String code, String pricePerSeat, int capacity,
                                            String taxRateCode) throws Exception {
        Map<String, Object> tourBody = Map.of(
                "title", "Tour " + code,
                "destination", "Kerala",
                "code", code,
                "summary", "Integration test tour",
                "durationDays", 5);
        MvcResult tourResult = mockMvc.perform(post("/api/admin/tours")
                        .header(HttpHeaders.AUTHORIZATION, bearer(adminToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(tourBody)))
                .andExpect(status().isCreated())
                .andReturn();
        long tourId = body(tourResult).get("id").asLong();

        LocalDate departureDate = LocalDate.now(INDIA).plusMonths(3);
        Map<String, Object> departureBody = Map.of(
                "departureDate", departureDate.toString(),
                "returnDate", departureDate.plusDays(5).toString(),
                "capacity", capacity,
                "pricePerSeat", pricePerSeat,
                "taxRateCode", taxRateCode);
        MvcResult departureResult = mockMvc.perform(post("/api/admin/tours/{id}/departures", tourId)
                        .header(HttpHeaders.AUTHORIZATION, bearer(adminToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(departureBody)))
                .andExpect(status().isCreated())
                .andReturn();
        long departureId = body(departureResult).get("id").asLong();

        mockMvc.perform(post("/api/admin/tours/{id}/publish", tourId)
                        .header(HttpHeaders.AUTHORIZATION, bearer(adminToken)))
                .andExpect(status().isOk());
        return departureId;
    }

    protected void updateDeparturePrice(long departureId, String pricePerSeat) throws Exception {
        mockMvc.perform(patch("/api/admin/departures/{id}", departureId)
                        .header(HttpHeaders.AUTHORIZATION, bearer(adminToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("pricePerSeat", pricePerSeat))))
                .andExpect(status().isOk());
    }

    protected JsonNode body(MvcResult result) throws Exception {
        return json.readTree(result.getResponse().getContentAsString());
    }

    protected static String bearer(String token) {
        return "Bearer " + token;
    }

    protected static String uniqueEmail(String prefix) {
        return prefix + "-" + UUID.randomUUID() + "@test.local";
    }

    protected static String uniqueCode(String prefix) {
        return prefix + "-" + UUID.randomUUID().toString().substring(0, 8);
    }

    private static String tokenOf(MvcResult result) throws Exception {
        return new ObjectMapper().readTree(result.getResponse().getContentAsString())
                .path("accessToken").asText();
    }
}
