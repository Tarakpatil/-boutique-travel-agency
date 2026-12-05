package com.boutiquetravel.cart;

import com.boutiquetravel.support.AbstractIntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;

import java.util.Map;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class CartFlowIT extends AbstractIntegrationTest {

    @Test
    void pricesIntraStateCartAndFlagsPriceChanges() throws Exception {
        String token = registerCustomer("32");
        long departureId = createPublishedDeparture(uniqueCode("kerala"), "42500.00", 4, "TOUR_OP_5");

        mockMvc.perform(get("/api/cart").header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items").isEmpty())
                .andExpect(jsonPath("$.warnings[0]").value("Your cart is empty"));

        mockMvc.perform(post("/api/cart/items")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("departureId", departureId, "seats", 2))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.seatCount").value(2))
                .andExpect(jsonPath("$.subtotal").value("85000.00"))
                .andExpect(jsonPath("$.cgstTotal").value("2125.00"))
                .andExpect(jsonPath("$.sgstTotal").value("2125.00"))
                .andExpect(jsonPath("$.igstTotal").value("0.00"))
                .andExpect(jsonPath("$.grandTotal").value("89250.00"))
                .andExpect(jsonPath("$.items[0].priceSnapshot").value("42500.00"))
                .andExpect(jsonPath("$.items[0].priceChanged").value(false))
                .andExpect(jsonPath("$.warnings").isEmpty());

        // Adding the same departure merges into one line.
        mockMvc.perform(post("/api/cart/items")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("departureId", departureId, "seats", 1))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.seatCount").value(3))
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.subtotal").value("127500.00"))
                .andExpect(jsonPath("$.grandTotal").value("133875.00"));

        // Admin repricing is surfaced, not silently applied to the snapshot.
        updateDeparturePrice(departureId, "45000.00");
        mockMvc.perform(get("/api/cart").header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].priceSnapshot").value("42500.00"))
                .andExpect(jsonPath("$.items[0].currentPrice").value("45000.00"))
                .andExpect(jsonPath("$.items[0].priceChanged").value(true))
                .andExpect(jsonPath("$.subtotal").value("135000.00"))
                .andExpect(jsonPath("$.cgstTotal").value("3375.00"))
                .andExpect(jsonPath("$.grandTotal").value("141750.00"))
                .andExpect(jsonPath("$.warnings[0]", containsString("changed")));

        // Capacity is 4; the cart already holds 3.
        mockMvc.perform(post("/api/cart/items")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("departureId", departureId, "seats", 2))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("SOLD_OUT"));

        long itemId = currentItemId(token);
        mockMvc.perform(patch("/api/cart/items/{id}", itemId)
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("seats", 4))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.seatCount").value(4))
                .andExpect(jsonPath("$.grandTotal").value("189000.00"));

        mockMvc.perform(delete("/api/cart/items/{id}", itemId)
                        .header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items").isEmpty())
                .andExpect(jsonPath("$.seatCount").value(0));
    }

    @Test
    void chargesIgstForInterStateCustomers() throws Exception {
        String token = registerCustomer("27");
        long departureId = createPublishedDeparture(uniqueCode("ladakh"), "20000.00", 5, "TOUR_OP_5");

        mockMvc.perform(post("/api/cart/items")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("departureId", departureId, "seats", 2))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.placeOfSupplyStateCode").value("27"))
                .andExpect(jsonPath("$.cgstTotal").value("0.00"))
                .andExpect(jsonPath("$.sgstTotal").value("0.00"))
                .andExpect(jsonPath("$.igstTotal").value("2000.00"))
                .andExpect(jsonPath("$.grandTotal").value("42000.00"));
    }

    @Test
    void appliesTheEighteenPercentWithItcRate() throws Exception {
        String token = registerCustomer("32");
        long departureId = createPublishedDeparture(uniqueCode("meghalaya"), "10000.00", 2, "TOUR_OP_18");

        mockMvc.perform(post("/api/cart/items")
                        .header(HttpHeaders.AUTHORIZATION, bearer(token))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("departureId", departureId, "seats", 1))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.cgstTotal").value("900.00"))
                .andExpect(jsonPath("$.sgstTotal").value("900.00"))
                .andExpect(jsonPath("$.grandTotal").value("11800.00"));
    }

    @Test
    void cartRequiresACustomerToken() throws Exception {
        mockMvc.perform(get("/api/cart"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/cart").header(HttpHeaders.AUTHORIZATION, bearer(adminToken)))
                .andExpect(status().isForbidden());
    }

    private long currentItemId(String token) throws Exception {
        String response = mockMvc.perform(get("/api/cart").header(HttpHeaders.AUTHORIZATION, bearer(token)))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return json.readTree(response).path("items").get(0).path("id").asLong();
    }
}
