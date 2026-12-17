package com.boutiquetravel.support;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;

public final class SupportDtos {
    private SupportDtos() {}

    public record CreateTicketRequest(
            @NotBlank @Size(max = 160) String subject,
            @NotNull SupportCategory category,
            Long orderId,
            @NotBlank @Size(max = 4000) String message
    ) {}

    public record MessageRequest(@NotBlank @Size(max = 4000) String body) {}

    public record StatusRequest(@NotNull SupportStatus status) {}

    public record MessageResponse(Long id, Long authorId, String authorRole, String body, Instant createdAt) {}

    public record TicketSummary(Long id, String subject, SupportCategory category, SupportStatus status,
                                Long orderId, Instant createdAt, Instant updatedAt) {}

    public record TicketDetail(Long id, String subject, SupportCategory category, SupportStatus status,
                               Long orderId, Instant createdAt, Instant updatedAt, Instant closedAt,
                               List<MessageResponse> messages) {}
}
