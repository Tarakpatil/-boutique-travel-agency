package com.boutiquetravel.payment;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.Instant;

public final class RefundDtos {
    private RefundDtos() {}

    public record CreateRefundRequest(
            @NotNull Long orderId,
            @NotNull @DecimalMin(value = "0.01") BigDecimal amount,
            @Size(max = 500) String reason
    ) {}

    public record AdminDecisionRequest(@NotNull Boolean approve, @Size(max = 500) String note) {}

    public record RefundResponse(Long id, Long orderId, Long paymentId, BigDecimal amount, String status,
                                 String reason, Instant createdAt, Instant processedAt, Long creditNoteId) {}
}
