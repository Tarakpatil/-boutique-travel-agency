package com.boutiquetravel.cart;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public final class CartDtos {

    private CartDtos() {
    }

    public record AddCartItemRequest(
            @NotNull Long departureId,
            @Min(1) int seats
    ) {
    }

    public record UpdateCartItemRequest(
            @Min(1) int seats
    ) {
    }

    public record CartItemResponse(
            Long id,
            Long departureId,
            String tourCode,
            String tourTitle,
            String destination,
            LocalDate departureDate,
            LocalDate returnDate,
            int seats,
            BigDecimal priceSnapshot,
            BigDecimal currentPrice,
            boolean priceChanged,
            int seatsAvailable,
            BigDecimal taxableValue,
            BigDecimal gstRate,
            BigDecimal cgst,
            BigDecimal sgst,
            BigDecimal igst,
            BigDecimal lineTotal
    ) {
    }

    public record CartResponse(
            Long cartId,
            String status,
            String currency,
            int seatCount,
            List<CartItemResponse> items,
            BigDecimal subtotal,
            BigDecimal cgstTotal,
            BigDecimal sgstTotal,
            BigDecimal igstTotal,
            BigDecimal grandTotal,
            String placeOfSupplyStateCode,
            List<String> warnings
    ) {
    }
}
