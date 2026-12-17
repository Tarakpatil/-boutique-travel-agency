package com.boutiquetravel.payment;

import com.boutiquetravel.common.ApiException;
import com.boutiquetravel.order.*;
import com.boutiquetravel.security.CurrentUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.Instant;

@Tag(name = "Payments")
@RestController
@RequestMapping({"/api/v1/payments", "/api/payments"})
public class PaymentController {

    private final PaymentRepository payments;
    private final OrderRepository orders;
    private final OrderService orderService;
    private final CurrentUser currentUser;
    private final com.boutiquetravel.invoice.InvoiceService invoiceService;

    public PaymentController(PaymentRepository payments, OrderRepository orders, OrderService orderService,
                             CurrentUser currentUser, com.boutiquetravel.invoice.InvoiceService invoiceService) {
        this.payments = payments;
        this.orders = orders;
        this.orderService = orderService;
        this.currentUser = currentUser;
        this.invoiceService = invoiceService;
    }

    @Operation(summary = "Complete a mock payment for a pending order")
    @PostMapping("/mock")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public PaymentResponse mockPay(@RequestHeader(value = "Idempotency-Key", required = false) String idemKey,
                                   @Valid @RequestBody MockPaymentRequest request) {
        if (idemKey == null || idemKey.isBlank()) {
            throw ApiException.badRequest("IDEMPOTENCY_KEY_REQUIRED", "Idempotency-Key header is required");
        }
        var existing = payments.findByIdempotencyKey(idemKey.trim());
        if (existing.isPresent()) {
            Payment p = existing.get();
            if (!p.getOrder().getUser().getId().equals(currentUser.id())) {
                throw ApiException.forbidden("You do not have access to this payment");
            }
            return toResponse(p);
        }

        CustomerOrder order = orders.findDetailedById(request.orderId())
                .orElseThrow(() -> ApiException.notFound("ORDER_NOT_FOUND", "Order not found"));
        if (!order.getUser().getId().equals(currentUser.id())) {
            throw ApiException.forbidden("You do not have access to this order");
        }
        if (order.getStatus() == OrderStatus.CONFIRMED || order.getStatus() == OrderStatus.COMPLETED) {
            // already paid - treat as idempotent success if a payment exists
            return payments.findFirstByOrderIdOrderByIdDesc(order.getId()).map(this::toResponse)
                    .orElseThrow(() -> ApiException.conflict("ORDER_ALREADY_PAID", "Order is already paid"));
        }
        if (order.getStatus() != OrderStatus.PENDING_PAYMENT) {
            throw ApiException.conflict("INVALID_ORDER_STATE", "Order cannot be paid in status " + order.getStatus());
        }

        Payment payment = new Payment();
        payment.setOrder(order);
        payment.setProvider("MOCK");
        payment.setProviderPaymentId("MOCK-" + System.nanoTime());
        payment.setIdempotencyKey(idemKey.trim());
        payment.setAmount(order.getGrandTotal());
        payment.setCurrency(order.getCurrency());
        payment.setStatus(PaymentStatus.CAPTURED);
        payment.setMethod(request.method() == null ? "CARD" : request.method());
        payment.setPaidAt(Instant.now());
        Payment saved = payments.save(payment);

        OrderStatus from = order.getStatus();
        order.setStatus(OrderStatus.CONFIRMED);
        OrderStatusHistory h = new OrderStatusHistory();
        h.setFromStatus(from);
        h.setToStatus(OrderStatus.CONFIRMED);
        h.setNote("Mock payment captured");
        h.setChangedBy(order.getUser());
        order.addHistory(h);
        orders.save(order);

        // issue invoice (idempotent by order)
        invoiceService.issueForOrder(order.getId());

        return toResponse(saved);
    }

    private PaymentResponse toResponse(Payment p) {
        return new PaymentResponse(p.getId(), p.getOrder().getId(), p.getStatus().name(), p.getAmount(),
                p.getCurrency(), p.getMethod(), p.getProviderPaymentId(), p.getPaidAt());
    }

    public record MockPaymentRequest(@NotNull Long orderId, String method) {}
    public record PaymentResponse(Long id, Long orderId, String status, BigDecimal amount, String currency,
                                  String method, String providerPaymentId, Instant paidAt) {}
}
