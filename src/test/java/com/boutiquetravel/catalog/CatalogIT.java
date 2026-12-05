package com.boutiquetravel.catalog;

import com.boutiquetravel.support.AbstractIntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MvcResult;

import java.time.LocalDate;
import java.util.Map;

import static org.hamcrest.Matchers.hasItem;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class CatalogIT extends AbstractIntegrationTest {

    @Autowired
    private TourDepartureRepository departures;

    @Test
    void draftIsHiddenUntilPublishedAndNeedsADeparture() throws Exception {
        MvcResult created = mockMvc.perform(post("/api/admin/tours")
                        .header(HttpHeaders.AUTHORIZATION, bearer(adminToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of(
                                "title", "Golden Triangle",
                                "destination", "Delhi",
                                "durationDays", 4))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.code").value("golden-triangle"))
                .andReturn();
        long tourId = body(created).get("id").asLong();
        String code = body(created).get("code").asText();

        mockMvc.perform(get("/api/tours/{code}", code))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("TOUR_NOT_FOUND"));

        mockMvc.perform(post("/api/admin/tours/{id}/publish", tourId)
                        .header(HttpHeaders.AUTHORIZATION, bearer(adminToken)))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("NO_UPCOMING_DEPARTURE"));

        LocalDate departureDate = LocalDate.now(INDIA).plusMonths(2);
        mockMvc.perform(post("/api/admin/tours/{id}/departures", tourId)
                        .header(HttpHeaders.AUTHORIZATION, bearer(adminToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of(
                                "departureDate", departureDate.toString(),
                                "returnDate", departureDate.plusDays(3).toString(),
                                "capacity", 8,
                                "pricePerSeat", "15999.00",
                                "taxRateCode", "TOUR_OP_5"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.seatsAvailable").value(8));

        mockMvc.perform(post("/api/admin/tours/{id}/publish", tourId)
                        .header(HttpHeaders.AUTHORIZATION, bearer(adminToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PUBLISHED"));

        mockMvc.perform(get("/api/tours/{code}", "golden-triangle"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.departures.length()").value(1))
                .andExpect(jsonPath("$.departures[0].gstRate").value("5.00"))
                .andExpect(jsonPath("$.departures[0].pricePerSeat").value("15999.00"));
    }

    @Test
    void adminListIncludesDraftsAndValidationIsEnforced() throws Exception {
        String code = uniqueCode("draft");
        mockMvc.perform(post("/api/admin/tours")
                        .header(HttpHeaders.AUTHORIZATION, bearer(adminToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of(
                                "title", "Draft " + code,
                                "destination", "Sikkim",
                                "durationDays", 6))))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/admin/tours")
                        .header(HttpHeaders.AUTHORIZATION, bearer(adminToken)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].status", hasItem("DRAFT")));

        mockMvc.perform(post("/api/admin/tours")
                        .header(HttpHeaders.AUTHORIZATION, bearer(adminToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of(
                                "title", "",
                                "destination", "Sikkim",
                                "durationDays", 0))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.title").exists())
                .andExpect(jsonPath("$.fieldErrors.durationDays").exists());
    }

    @Test
    void departureCapacityCannotDropBelowSeatsAlreadySold() throws Exception {
        String code = uniqueCode("capacity");
        long departureId = createPublishedDeparture(code, "25000.00", 6, "TOUR_OP_5");

        TourDeparture departure = departures.findById(departureId).orElseThrow();
        departure.setSeatsAvailable(4); // simulate two seats already sold
        departures.saveAndFlush(departure);

        mockMvc.perform(patch("/api/admin/departures/{id}", departureId)
                        .header(HttpHeaders.AUTHORIZATION, bearer(adminToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("capacity", 3))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.capacity").value(3))
                .andExpect(jsonPath("$.seatsAvailable").value(1));

        mockMvc.perform(patch("/api/admin/departures/{id}", departureId)
                        .header(HttpHeaders.AUTHORIZATION, bearer(adminToken))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("capacity", 1))))
                .andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("CAPACITY_BELOW_SOLD"));
    }
}
