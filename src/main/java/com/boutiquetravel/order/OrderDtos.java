package com.boutiquetravel.order;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public final class OrderDtos {
    private OrderDtos() {}

    public record CheckoutRequest(
            @NotBlank @Size(max = 150) String fullName,
            @Size(max = 30) String phone,
            @Pattern(regexp = "^$|^[0-9]{2}[A-Za-z]{5}[0-9]{4}[A-Za-z][1-9A-Za-z]Z[0-9A-Za-z]$", message = "GSTIN format is invalid") String gstin,
            @NotBlank @Size(max = 200) String addressLine1,
            @Size(max = 200) String addressLine2,
            @NotBlank @Size(max = 100) String city,
            @NotBlank @Pattern(regexp = "^[0-9]{2}$", message = "State code must be two digits") String stateCode,
            @NotBlank @Pattern(regexp = "^[0-9]{6}$", message = "Postal code must be six digits") String postalCode
    ) {}

    public record OrderItemResponse(Long id, Long departureId, String tourTitle, String departureDate, int seats,
                                    BigDecimal unitPrice, BigDecimal taxableValue, BigDecimal gstRate,
                                    BigDecimal cgstAmount, BigDecimal sgstAmount, BigDecimal igstAmount,
                                    BigDecimal lineTotal) {}

    public record StatusHistoryResponse(String fromStatus, String toStatus, String note, Instant createdAt) {}

    public record OrderSummary(Long id, String orderNumber, String status, String currency,
                               BigDecimal grandTotal, Instant createdAt, int itemCount) {}

    public record OrderDetail(Long id, String orderNumber, String status, String currency,
                              String placeOfSupplyStateCode, BigDecimal subtotal, BigDecimal cgstTotal,
                              BigDecimal sgstTotal, BigDecimal igstTotal, BigDecimal roundOff,
                              BigDecimal grandTotal, Instant createdAt, Instant expiresAt,
                              List<OrderItemResponse> items, List<StatusHistoryResponse> history,
                              Long invoiceId) {}
}
